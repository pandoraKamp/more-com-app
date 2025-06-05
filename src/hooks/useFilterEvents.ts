import { useMemo } from 'react';
import { Dayjs } from 'dayjs';
import { Entity, EventEntity, VenueEntity } from '../types/events';

type UseFilteredEventsParams = {
  events: Entity<EventEntity>;
  venues: Entity<VenueEntity>;
  categoryId: number;
  isAllEvents: boolean;
  selectedSubCategoryIds: number[];
  selectedAreas: string[];
  range: { startDate: Dayjs; endDate: Dayjs };
  userCoords: { longitude: null; latitude: null };
  hasSelectedNearMe: boolean;
  nearbyVenues: number[];
};

export function useFilteredEvents({
  events,
  venues,
  categoryId,
  isAllEvents,
  selectedSubCategoryIds,
  selectedAreas,
  range,
  userCoords,
  hasSelectedNearMe,
  nearbyVenues,
}: UseFilteredEventsParams): string[] {
  return useMemo(() => {
    return events.ids.filter((id) => {
      const event = events.byId[id];
      if (!event) return false;

      // 1. Filter by date range
      if (range.startDate || range.endDate) {
        const dates = event.dates || [];
        const start = range.startDate;
        const end = range.endDate ? range.endDate : start;

        const matches = dates.some(
          (date: Dayjs) =>
            date.isSame(start, 'day') ||
            date.isSame(end, 'day') ||
            (date.isAfter(start, 'day') && date.isBefore(end, 'day')),
        );

        if (!matches) return false;
      }

      //2. Filter by areas
      if (selectedAreas.length > 0) {
        const selectedVenues = event.venueIds;
        const matchLocation = selectedVenues.some((venueId) => {
          const venue = venues.byId[venueId];
          if (!venue) return false;
          // Check if the venue's area or city matches any of the selected areas
          return selectedAreas.some((area) => {
            return venue.area === area || venue.city === area || venue.id === area;
          });
        });
        if (!matchLocation) return false;
      }

      // 3. Filter by category
      if (!isAllEvents && event.categoryId !== categoryId) return false;

      // 4. Filter by subcategories
      if (selectedSubCategoryIds.length > 0) {
        const eventSubIds = event.subCategoryIds || [];
        const hasMatch = selectedSubCategoryIds.some((sid) => eventSubIds.includes(sid));
        if (!hasMatch) return false;
      }

      // 5. Filter by nearest distance (200km radius)
      if (hasSelectedNearMe) {
        const isNearby = event.venueIds.some((id) => nearbyVenues.includes(id));
        if (!isNearby) return false;
      }

      return true;
    });
  }, [events, venues, selectedAreas, categoryId, isAllEvents, selectedSubCategoryIds, range]);
}
