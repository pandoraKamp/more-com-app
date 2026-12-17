import Config from 'react-native-config';

import type { VenueEventResponse, VenueResponse } from '../api/venue';
import type { MappedEventDate } from '../types/eventDetails';
import { Theme } from '@theme';
import { parseCoordinate } from './getEventDetails';

export interface MappedVenue {
  id: number;
  code: string;
  name: string;
  city: string | null;
  area: string | null;
  address: string | null;
  latitude: string | null;
  longitude: string | null;
  supportsSeatSelection: boolean;
  /** HTML, cleaned of Word markup (see cleanCmsHtml) */
  description: string | null;
  /** HTML */
  info: string | null;
  bannerUrl: string | null;
  logoUrl: string | null;
}

const orNull = (value?: string | null) => (value && value.trim() ? value.trim() : null);

// Word paste leftovers: conditional comments (<!--[if gte mso 9]><xml>…), and font declarations that
// would override the app fonts (Tahoma, keyword sizes like "medium" the renderer can't parse).
const DROPPED_STYLE = /^\s*(font-family|mso-[\w-]+|font-size\s*:\s*(xx?-)?(small|medium|large))\b/i;

const cleanStyleAttr = (_match: string, quote: string, style: string) => {
  const kept = style
    .split(';')
    .filter((declaration) => declaration.trim() && !DROPPED_STYLE.test(declaration))
    .join(';');
  return kept ? ` style=${quote}${kept}${quote}` : '';
};

/** Strips Word/CMS markup that only bloats the HTML or fights the app's typography. */
const cleanCmsHtml = (html?: string | null) =>
  html
    ?.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s(class|lang)=("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\sstyle=(["'])([\s\S]*?)\1/gi, cleanStyleAttr);

/** HTML with visible text, or null (e.g. "<br />" or only &nbsp;). */
const htmlOrNull = (html?: string | null) => {
  const text = html
    ?.replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&#160;/gi, ' ')
    .trim();
  return text ? html!.trim() : null;
};

const absoluteUrl = (url?: string | null) => {
  const value = orNull(url);
  if (!value) return null;
  return /^https?:\/\//.test(value) ? value : `${Config.BASE_URL_HOME}/${value.replace(/^\/+/, '')}`;
};

export function mapVenue(raw: VenueResponse): MappedVenue {
  return {
    id: raw.id,
    code: raw.code,
    name: raw.name ?? '',
    city: orNull(raw.city),
    area: orNull(raw.area),
    address: orNull(raw.address),
    // Some venues use a decimal comma ("37,979…"): normalised like the event coordinates
    latitude: parseCoordinate(raw.latitude),
    longitude: parseCoordinate(raw.longitude),
    supportsSeatSelection: raw.supportsSeatSelection ?? false,
    description: htmlOrNull(cleanCmsHtml(raw.description)),
    info: htmlOrNull(raw.info),
    bannerUrl: absoluteUrl(raw.bannerUrl),
    logoUrl: absoluteUrl(raw.logoUrl),
  };
}

// ─── Dates (venues/{code}/events) ─────────────────────────────────────────────────

/**
 * This endpoint sends an availability class instead of the event dates' percentage, with its own
 * colours. The percentage is only a stand-in for EventDateRow's "Limited Tickets" badge (< 50).
 * Unknown classes (e.g. plain availability) count as available.
 */
const AVAILABILITY_BY_CLASS: Record<string, { color: string; percentage: number }> = {
  'almost-soldout': { color: Theme.colors.orange[500], percentage: 15 },
  limited: { color: Theme.colors.orange[500], percentage: 40 },
};
const AVAILABLE = { color: Theme.colors.green[500], percentage: 100 };
const SOLD_OUT = { color: Theme.colors.red[500], percentage: 0 };

/**
 * A venue date in the shape the native booking flow (EventDatesScreen → SectionPicker) uses.
 * The venue API is leaner than the event dates API: booking only needs the event GUID; the rest
 * gets neutral defaults (numbering is detected from the ticketing data anyway).
 */
export function mapVenueEventDate(raw: VenueEventResponse, venue: MappedVenue): MappedEventDate {
  const [datePart = '', timePart = ''] = (raw.eventDate ?? '').split('T');
  const soldOut = !!raw.isSoldout;
  const availability = soldOut ? SOLD_OUT : AVAILABILITY_BY_CLASS[raw.availabilityClass ?? ''] ?? AVAILABLE;
  return {
    playTitle: raw.playTitle ?? '',
    eventId: raw.id,
    eventGuid: raw.id,
    eventCode: '',
    date: datePart,
    // No end date from this API: the start stands in, so EventDetailsButton's "completed" check
    // (endDate < now) only fires once every date has started, not always ('' < any date)
    endDate: raw.eventDate ?? '',
    time: timePart.slice(0, 5),
    duration: null,
    intermission: 0,
    accessibility: 0,
    accessInfo: '',
    venueMapUrl: '',
    isStreaming: false,
    streamingPageUrl: null,
    isRenewEnabled: false,
    forbidNewBookingsWhileRenewEnabled: false,
    // Stages of the same venue (e.g. "origin stage" / "roof stage") are told apart by name
    venue: { id: raw.venueName || venue.code, name: raw.venueName || venue.name, city: venue.city ?? '' },
    soldOut,
    hasParking: false,
    hasSeats: true,
    allowCancel: false,
    allowUpdate: false,
    producerName: '',
    hasNumberedSeats: raw.hasNumberedSeats,
    hasTwoLevelFloorplan: false,
    isBookingInactive: !raw.isBookingActive,
    showAvailability: !!raw.showAvailability,
    availabilityPercentage: availability.percentage,
    lowestPrice: raw.lowestPrice ?? 0,
    availabilityColor: availability.color,
    customDate: raw.customEventDate?.trim() || null,
    customTime: raw.customEventTime?.trim() || null,
  };
}

export const mapVenueEventDates = (raw: VenueEventResponse[], venue: MappedVenue): MappedEventDate[] =>
  raw.map((item) => mapVenueEventDate(item, venue)).filter((date) => !!date.eventGuid && !!date.date);
