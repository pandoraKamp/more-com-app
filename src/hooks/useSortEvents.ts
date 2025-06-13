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
    const items = [...filteredEvents].map((id: number) => events.byId[id]);

    items.sort((a, b) => {
      switch (sorting) {
        case SORTING_VALUES.POPULARITY:
          return (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0);
        case SORTING_VALUES.NEW:
          return (b.isRecentlyAdded ? 1 : 0) - (a.isRecentlyAdded ? 1 : 0); 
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
