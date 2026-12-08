import { useEventDetailsStore } from '@store';

const NUMERIC_ID = /^\d+$/;

/**
 * Whether "Near me" can filter these dates: EventDatesPanel matches nearby events by numeric venue
 * id. Venue-page dates use stage names as ids, so nothing could ever match: hide the option there.
 */
export const useNearMeAvailable = (): boolean =>
  useEventDetailsStore((s) => s.dates.some((d) => NUMERIC_ID.test(d.venue.id)));
