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

    // Skip sorting if no events to sort
    if (filteredEvents.length === 0) return filteredEvents;

    // Create a shallow copy to avoid mutating original array
    const sortedIds = [...filteredEvents];

    // Sort based on criteria without mapping first
    sortedIds.sort((idA, idB) => {
      const eventA = events.byId[idA];
      const eventB = events.byId[idB];

      switch (sorting) {
        case SORTING_VALUES.POPULARITY:
          return eventA.popularity - eventB.popularity;

        case SORTING_VALUES.NEW:
          return eventB.dateCreated.valueOf() - eventA.dateCreated.valueOf();

        case SORTING_VALUES.DATE: {
          // Only compute earliest date when needed for comparison
          let earliestA = Infinity;
          if (eventA.dates && eventA.dates.length > 0) {
            for (const dateStr of eventA.dates) {
              const ts = Date.parse(dateStr);
              if (ts < earliestA) earliestA = ts;
            }
          }

          let earliestB = Infinity;
          if (eventB.dates && eventB.dates.length > 0) {
            for (const dateStr of eventB.dates) {
              const ts = Date.parse(dateStr);
              if (ts < earliestB) earliestB = ts;
            }
          }

          return earliestA - earliestB;
        }

        default:
          return 0;
      }
    });

    return sortedIds;
  }, [sorting, filteredEvents, events.byId]);
};

