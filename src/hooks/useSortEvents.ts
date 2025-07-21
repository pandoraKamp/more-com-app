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
    const items = [...filteredEvents].map((id: number) => events.byId[id]);

    items.sort((a, b) => {
      switch (sorting) {
        case SORTING_VALUES.POPULARITY:
          return a.popularity  - b.popularity;
        case SORTING_VALUES.NEW:
          return b.dateCreated.valueOf() - a.dateCreated.valueOf(); 
        case SORTING_VALUES.DATE:
          return a.dates[0].valueOf() - b.dates[0].valueOf(); 
        default:
          return 0; // leave order unchanged
      }
    });
    const itemsById = [...items].map((event) => event.id);

    return itemsById;
  }, [sorting, filteredEvents, events]);
};
