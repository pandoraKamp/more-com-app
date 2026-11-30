/**
 * Native ticketing API calls against the More.com backend.
 *
 * These endpoints are the same ones the Teller/web booking flow uses under
 * the hood, now called directly from the native app.
 */

import Config from 'react-native-config';
import CookieManager from '@react-native-cookies/cookies';
import httpClient from './httpClient';
import { useAuthStore } from '@store';
import type {
  EventAvailability,
  ReserveSeatsRequest,
  ReserveBestSeatsRequest,
  ReservationResult,
} from '../types/ticketing';

/**
 * Sets the auth session cookie in the native cookie store then returns all
 * cookies for BASE_URL_HOME_API as a Cookie header string.
 */
async function buildSessionCookieHeader(): Promise<string> {
  const url = Config.BASE_URL_HOME_API as string;
  const { authCookie } = useAuthStore.getState();
  if (authCookie) {
    await CookieManager.set(url, {
      name: Config.AUTH_COOKIE as string,
      value: authCookie,
      domain: Config.COOKIE_DOMAIN as string,
      path: '/',
      secure: true,
      httpOnly: true,
    });
  }
  const cookies = await CookieManager.get(url);
  return Object.entries(cookies).map(([name, cookie]) => `${name}=${cookie.value}`).join('; ');
}

/** Convert a 2-letter language code to a culture string the backend accepts (e.g. "el" → "el-GR"). */
function toCulture(lang: string): string {
  // more.com is Greece-only; country is always GR
  return `${lang.toLowerCase()}-GR`;
}

// The ticketing API lives on www.more.com, same host as the reservation API.
// MINI_SITE_URL points to moreapp.more.com (the web app shell), not the API host.
const BASE = Config.BASE_URL_HOME_API; // https://www.more.com

// ─── Event Availability ───────────────────────────────────────────────────────

interface RawDiscount {
  id: string;
  discountId?: number;
  name?: string;
  price?: number;
  minQuantity?: number;
  maxQuantity?: number;
  step?: number;
  soldout?: boolean;
  couponCampaign?: boolean;
}

interface RawZoneSection {
  id: number;
  name?: string;
  hasNumberedSeats?: boolean;
  availableSeats?: number;
  discounts?: RawDiscount[];
}

interface RawPriceZone {
  id: number;
  name?: string;
  priceRange?: string;
  color?: string;
  sections?: RawZoneSection[];
}

interface RawCurrency {
  symbolNative?: string;
  symbol?: string;
}

interface RawSeatingChart {
  seatSize?: number;
  unnumberedSections?: number[];
}

interface RawVenue {
  id?: number;
  seatingChart?: RawSeatingChart;
}

interface RawCampaign {
  id?: number;
  promptMessage?: string;
  needsEmailValidation?: boolean;
}

interface RawEventAvailability {
  name?: string;
  hasNumberedSeats?: boolean;
  floorplanImagePath?: string;
  maxTicketsPerOrder?: number;
  campaigns?: RawCampaign[];
  pricelist?: RawPriceZone[];
  currency?: RawCurrency;
  venue?: RawVenue;
}

function mapAvailability(raw: RawEventAvailability): EventAvailability {
  return {
    name: (raw.name ?? '').trim(),
    maxTicketsPerOrder: raw.maxTicketsPerOrder ?? 0,
    hasNumberedSeats: raw.hasNumberedSeats ?? false,
    zones: (raw.pricelist ?? []).map((zone) => ({
      id: zone.id,
      name: (zone.name ?? '').trim(),
      priceRange: (zone.priceRange ?? '').trim(),
      colorHex: (zone.color ?? '').toUpperCase(),
      sections: (zone.sections ?? []).map((sec) => ({
        seatTypeId: sec.id,
        name: (sec.name ?? '').trim(),
        hasNumberedSeats: sec.hasNumberedSeats ?? true,
        availableSeats: sec.availableSeats ?? 0,
        discounts: (sec.discounts ?? []).map((d) => ({
          id: d.id,
          discountId: d.discountId ?? 0,
          name: (d.name ?? '').replace(/\s*[\d.,]+\s*[€$£₹¥₩]?\s*$/, '').trim(),
          price: typeof d.price === 'number' ? d.price : 0,
          minQuantity: d.minQuantity ?? 1,
          maxQuantity: d.maxQuantity ?? 0,
          step: d.step ?? 1,
          isSoldOut: d.soldout ?? false,
          isCouponCampaign: d.couponCampaign ?? false,
        })),
      })),
    })),
    venueId: raw.venue?.id ?? 0,
    seatSize: raw.venue?.seatingChart?.seatSize ?? 10,
    unnumberedSectionCodes: new Set(raw.venue?.seatingChart?.unnumberedSections ?? []),
    currencySymbol: raw.currency?.symbolNative ?? raw.currency?.symbol ?? '€',
    floorplanImagePath: raw.floorplanImagePath || null,
    campaigns: (raw.campaigns ?? []).map((c) => ({
      id: c.id ?? 0,
      promptMessage: (c.promptMessage ?? '').trim(),
      needsEmailValidation: c.needsEmailValidation ?? false,
    })),
  };
}

/**
 * Fetch live inventory for an event.
 * `eventId` is the event GUID from `EventDate.eventId`.
 */
export async function getEventAvailability(
  eventId: string,
  lang: string,
  coupon?: string,
): Promise<EventAvailability> {
  const url = coupon
    ? `${BASE}/_api/events/${eventId}/${encodeURIComponent(coupon)}`
    : `${BASE}/_api/events/${eventId}`;

  const response = await httpClient.get<RawEventAvailability>(
    url,
    { params: { withAvailability: true, lang } },
  );
  return mapAvailability(response.data);
}

export async function validateCoupon(
  eventId: string,
  coupon: string,
  lang: string,
  memberEmail?: string,
): Promise<{ succeeded: boolean; message: string }> {
  const body = new URLSearchParams();
  body.append('coupon', coupon);
  body.append('eventId', eventId);
  body.append('culture', toCulture(lang));
  if (memberEmail) body.append('memberEmail', memberEmail);

  const cookieHeader = await buildSessionCookieHeader();
  const response = await httpClient.post<{ succeeded?: boolean; message?: string }>(
    `${BASE}/site/data/common/coupon.ashx?action=validate`,
    body.toString(),
    {
      skipAuth: true,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookieHeader },
    } as any,
  );

  return {
    succeeded: response.data.succeeded ?? false,
    message: response.data.message ?? '',
  };
}

// ─── Seat Validation ─────────────────────────────────────────────────────────

interface SeatValidationResponse {
  isValid?: boolean;
  seatsAvailable?: boolean;
}

/**
 * Validate chosen seats before reservation.
 * `seatDiscounts`: map of seatId → integer discountId.
 *
 * Uses the web's `seats-validator.ashx` form endpoint (form-encoded).
 */
export async function validateSeats(
  eventGuid: string,
  seatDiscounts: Record<number, number>,
): Promise<boolean> {
  const seatsJson = JSON.stringify(
    Object.fromEntries(
      Object.entries(seatDiscounts).map(([k, v]) => [k, v]),
    ),
  );

  const params = new URLSearchParams();
  params.append('eventId', eventGuid);
  params.append('seats', seatsJson);

  const response = await httpClient.post<string>(
    `${BASE}/site/data/common/seats-validator.ashx`,
    params.toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
  );

  // Axios may auto-parse JSON; handle both string and object
  let parsed: SeatValidationResponse;
  try {
    parsed = typeof response.data === 'string'
      ? JSON.parse(response.data)
      : response.data;
  } catch {
    return typeof response.data === 'string' && response.data.length > 0;
  }
  // API returns seatsAvailable or isValid depending on endpoint version
  if (parsed.seatsAvailable !== undefined) return parsed.seatsAvailable === true;
  if (parsed.isValid !== undefined) return parsed.isValid === true;
  return false;
}

// ─── Reserve Seats (numbered) ─────────────────────────────────────────────────

interface SeatToReserve {
  seatId: number;
  pricelistItemId: number;
  seatTypeId: number;
  discountId: number;
}

interface ReservationResponseDto {
  reservationId?: string;
  id?: string;
}

export async function reserveSeats(
  request: ReserveSeatsRequest,
  lang: string,
): Promise<ReservationResult> {
  const seats: SeatToReserve[] = Object.entries(request.seatDiscounts).map(([seatId, discountId]) => ({
    seatId: Number(seatId),
    pricelistItemId: request.zoneId,
    seatTypeId: request.seatTypeId,
    discountId,
  }));

  const response = await httpClient.post<ReservationResponseDto>(
    `${BASE}/_api/events/${request.eventGuid}/reserve`,
    { seats, culture: lang },
  );

  const id = response.data.reservationId ?? response.data.id;
  if (!id) throw new Error('No reservationId in reserve response');
  return { reservationId: id };
}

/** One seat to reserve, with its own zone / seat type (seats can come from different sections). */
export type SeatReservation = { seatId: number; zoneId: number; seatTypeId: number; discountId: number };

/** Reserves seats from any number of sections in one reservation. */
export async function reserveSeatList(
  eventGuid: string,
  seatList: SeatReservation[],
  lang: string,
): Promise<ReservationResult> {
  const seats: SeatToReserve[] = seatList.map((s) => ({
    seatId: s.seatId,
    pricelistItemId: s.zoneId,
    seatTypeId: s.seatTypeId,
    discountId: s.discountId,
  }));

  const response = await httpClient.post<ReservationResponseDto>(`${BASE}/_api/events/${eventGuid}/reserve`, {
    seats,
    culture: lang,
  });

  const id = response.data.reservationId ?? response.data.id;
  if (!id) throw new Error('No reservationId in reserve response');
  return { reservationId: id };
}

// ─── Reserve Best Seats (unnumbered) ─────────────────────────────────────────

/** One zone x section of a non-numbered reservation, with how many tickets of each discount. */
export type BestSeatsGroup = {
  zoneId: number;
  seatTypeId: number;
  discounts: { discountId: string; quantity: number }[];
};

/**
 * Reserves tickets of several zones / discounts in ONE reservation (best-seats takes a
 * list of groups, as the web seat selector sends it).
 */
export async function reserveBestSeatsGroups(
  eventGuid: string,
  groups: BestSeatsGroup[],
  lang: string,
): Promise<ReservationResult> {
  const body = {
    seats: groups.map((g) => ({ zoneId: g.zoneId, sectionId: g.seatTypeId, discounts: g.discounts })),
    culture: lang,
  };
  const response = await httpClient.post<ReservationResponseDto>(`${BASE}/_api/events/${eventGuid}/reserve/best-seats`, body);
  const id = response.data.reservationId ?? response.data.id;
  if (!id) throw new Error('No reservationId in best-seats response');
  return { reservationId: id };
}

export async function reserveBestSeats(
  request: ReserveBestSeatsRequest,
  lang: string,
): Promise<ReservationResult> {
  const body = {
    seats: [
      {
        zoneId: request.zoneId,
        sectionId: request.seatTypeId,
        discounts: request.discounts ?? [{ discountId: request.discountId, quantity: request.quantity }],
      },
    ],
    culture: lang,
  };

  const response = await httpClient.post<ReservationResponseDto>(
    `${BASE}/_api/events/${request.eventGuid}/reserve/best-seats`,
    body,
  );

  const id = response.data.reservationId ?? response.data.id;
  if (!id) throw new Error('No reservationId in best-seats response');
  return { reservationId: id };
}
