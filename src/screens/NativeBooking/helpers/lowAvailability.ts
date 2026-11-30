import type { EventAvailability } from '../../../types/ticketing';

/**
 * Ticketing.Web's PlayEvent.HasLimitedAvailability: fewer than this percentage of
 * tickets left (its Availability.Threshold setting, 5 in every environment).
 */
export const LOW_AVAILABILITY_PERCENT = 5;

/** Below the same threshold for one zone, from free / total seats. */
export function isLowAvailabilityRatio(free: number, total: number): boolean {
  return total > 0 && (free / total) * 100 < LOW_AVAILABILITY_PERCENT;
}

/**
 * When a section's capacity isn't known (the availability API only sends seats left),
 * it counts as nearly sold out at this many seats or fewer.
 */
export const FEW_SEATS_LEFT = 10;

/** Seats left in a section across every price zone it belongs to. */
export function sectionSeatsLeft(availability: EventAvailability, seatTypeId: number): number {
  let left = 0;
  for (const zone of availability.zones) {
    for (const zs of zone.sections) if (zs.seatTypeId === seatTypeId) left += Math.max(0, zs.availableSeats);
  }
  return left;
}

/** Nearly sold out by seat count (0 = sold out or not reported, never "few"). */
export function hasFewSeatsLeft(seatsLeft: number): boolean {
  return seatsLeft > 0 && seatsLeft <= FEW_SEATS_LEFT;
}
