import type { SectionOffer } from '../../../types/ticketing';
import type { SeatOverview } from '../../../utils/tellerParser';
import { autoSelectSeatsFiltered } from './floorplanHelper';
import type { SeatFilters } from '../../../store/useSectionPickerStore';

export type PriceHistogram = {
  min: number;
  max: number;
  /** Available seats per price, ascending by price. */
  points: { price: number; count: number }[];
};

/**
 * Available seats per price across the event, for the "Find my seats" curve.
 * One entry per zone x seat type: several floorplan sections can share a seat
 * type, and counting each of them would count the same seats more than once.
 */
export function buildPriceHistogram(offers: SectionOffer[]): PriceHistogram | null {
  const seen = new Set<string>();
  const byPrice = new Map<number, number>();
  for (const o of offers) {
    const key = `${o.zone.id}:${o.zoneSection.seatTypeId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    byPrice.set(o.price, (byPrice.get(o.price) ?? 0) + Math.max(0, o.zoneSection.availableSeats));
  }
  if (byPrice.size === 0) return null;
  const points = [...byPrice.entries()].map(([price, count]) => ({ price, count })).sort((a, b) => a.price - b.price);
  return { min: points[0].price, max: points[points.length - 1].price, points };
}

/** Ids of the zones priced inside [min, max]. A null bound is open. */
export function zonesInRange(offers: SectionOffer[], min: number | null, max: number | null): Set<number> {
  const ids = new Set<number>();
  for (const o of offers) {
    if ((min == null || o.price >= min) && (max == null || o.price <= max)) ids.add(o.zone.id);
  }
  return ids;
}

export const hasPriceRange = (f: SeatFilters | null): f is SeatFilters & { priceMin: number; priceMax: number } =>
  f != null && f.priceMin != null && f.priceMax != null;

/** Filters that change the pill: a price range or "seats together". The ticket count alone doesn't. */
export const isFilterActive = (f: SeatFilters | null): f is SeatFilters => hasPriceRange(f) || !!f?.together;

type Translate = (key: string, params?: Record<string, unknown>) => string;

/**
 * Pill label for active filters: the seat count ("5 seats", or "2 together" with
 * "Seats together" on), then the price range if one is set — e.g. "5 seats · 75–90€".
 * Null when no filter is active.
 */
export function filtersSummary(f: SeatFilters | null, t: Translate, currency: string): string | null {
  if (!isFilterActive(f)) return null;
  const parts = [
    f.together ? t('{count} together', { count: f.quantity }) : t('{count} seats', { count: f.quantity }),
  ];
  if (hasPriceRange(f)) {
    parts.push(f.priceMin === f.priceMax ? `${f.priceMin}${currency}` : `${f.priceMin}–${f.priceMax}${currency}`);
  }
  return parts.join(' · ');
}

/**
 * The list narrowed to the filters: rows with a zone in the price range and at
 * least `quantity` free seats there. `allOffers` is every zone x section pair.
 *
 * A row that doesn't match itself is replaced by the cheapest matching offer it
 * stands for, so a section whose cheapest zone is outside the range still shows
 * up with the zone that is inside it. What a row stands for depends on the list:
 * - one row per section (floorplan): any zone of that section;
 * - one row per zone (flat venue, where zones share seat types): that zone.
 * Order follows `offers`; keys stay unique.
 */
export function filterSectionOffers(
  offers: SectionOffer[],
  allOffers: SectionOffer[],
  f: SeatFilters,
): SectionOffer[] {
  const matches = (o: SectionOffer) =>
    (f.priceMin == null || o.price >= f.priceMin) &&
    (f.priceMax == null || o.price <= f.priceMax) &&
    o.zoneSection.availableSeats >= f.quantity;

  const rowsPerSection = new Map<number, number>();
  for (const o of offers) rowsPerSection.set(o.section.sectionCode, (rowsPerSection.get(o.section.sectionCode) ?? 0) + 1);
  const isPerSection = [...rowsPerSection.values()].every((n) => n === 1);
  const standsFor = (row: SectionOffer, o: SectionOffer) =>
    isPerSection ? o.section.sectionCode === row.section.sectionCode : o.zone.id === row.zone.id;

  const result: SectionOffer[] = [];
  const seen = new Set<string>();
  for (const row of offers) {
    let pick: SectionOffer | null = matches(row) ? row : null;
    if (!pick) {
      for (const o of allOffers) {
        if (standsFor(row, o) && matches(o) && (!pick || o.price < pick.price)) pick = o;
      }
    }
    if (pick && !seen.has(pick.key)) {
      seen.add(pick.key);
      result.push(pick);
    }
  }
  return result;
}

/**
 * The seats "Find my seats" picks on a seat grid, or [] when none match.
 * Pure: the sheet runs it to warn about no results before anything is applied.
 *
 * With a section open (`selectedOffer`), zones are tried one at a time — the open
 * zone first, then cheapest first — since seats of a zone other than the selected
 * one are drawn greyed out. Only without "together" may the seats then span zones.
 */
export function pickSeatsForFilters(
  seatOverview: SeatOverview,
  allOffers: SectionOffer[],
  filters: SeatFilters,
  selectedOffer: SectionOffer | null,
): number[] {
  const inRange = zonesInRange(allOffers, filters.priceMin, filters.priceMax);
  const zoneIds = [...new Set(seatOverview.seats.map((s) => s.zoneId))].filter((id) => inRange.has(id));
  const pick = (ids: number[]) =>
    autoSelectSeatsFiltered(seatOverview, {
      zoneIds: new Set(ids),
      quantity: filters.quantity,
      together: filters.together,
    });

  if (!selectedOffer) return pick(zoneIds);

  const priceOf = (zoneId: number) => allOffers.find((o) => o.zone.id === zoneId)?.price ?? Infinity;
  const isOpen = (zoneId: number) => Number(zoneId === selectedOffer.zone.id);
  const ordered = [...zoneIds].sort((a, b) => isOpen(b) - isOpen(a) || priceOf(a) - priceOf(b));
  for (const zoneId of ordered) {
    const seats = pick([zoneId]);
    if (seats.length === filters.quantity) return seats;
  }
  return filters.together ? [] : pick(zoneIds);
}
