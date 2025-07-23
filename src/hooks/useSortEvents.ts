import { useMemo } from 'react';

import { SORTING_VALUES } from '../constants/search';
import { Entity, EventEntity } from '../types/events';

type useSortEventsProps = {
  sorting: string;
  filteredEvents: number[];
  events: Entity<EventEntity>;
};

export const useSortEvents = ({ sorting, filteredEvents, events }: useSortEventsProps) => {
  return useMemo(() => {
    if (sorting === SORTING_VALUES.DEFAULT) return filteredEvents;

    // Precompute earliest date timestamp for each event
    const itemsWithEarliestDate = filteredEvents.map(id => {
      const event = events.byId[id];
      let earliestTs = Infinity;
      if (event.dates && event.dates.length > 0) {
        for (const dateStr of event.dates) {
          const ts = Date.parse(dateStr);
          if (ts < earliestTs) earliestTs = ts;
        }
      }
      return { event, earliestTs };
    });

    itemsWithEarliestDate.sort((a, b) => {
      switch (sorting) {
        case SORTING_VALUES.POPULARITY:
          return a.event.popularity - b.event.popularity;

        case SORTING_VALUES.NEW:
          return b.event.dateCreated.valueOf() - a.event.dateCreated.valueOf();

        case SORTING_VALUES.DATE:
          return a.earliestTs - b.earliestTs;

        default:
          return 0;
      }
    });

    return itemsWithEarliestDate.map(({ event }) => event.id);
  }, [sorting, filteredEvents, events]);
};

