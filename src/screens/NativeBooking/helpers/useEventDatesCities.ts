import { useMemo } from 'react';

import { useEventDetailsStore, useEventStore } from '@store';

/**
 * Cities of the dates being booked, looked up from the events store's venues by numeric venue id
 * (the same lookup EventDatesPanel filters by). Empty when the dates' venue ids aren't in that list,
 * e.g. venue-page dates, whose ids are stage names: the Regions filter is hidden then.
 */
export const useEventDatesCities = (): string[] => {
  const allDates = useEventDetailsStore((s) => s.dates);
  const venues = useEventStore((s) => s.venues);

  return useMemo(() => {
    const seen = new Set<string>();
    return allDates.reduce<string[]>((acc, d) => {
      const city = venues.byId[parseInt(d.venue.id, 10)]?.city;
      if (city && !seen.has(city)) {
        seen.add(city);
        acc.push(city);
      }
      return acc;
    }, []);
  }, [allDates, venues]);
};
