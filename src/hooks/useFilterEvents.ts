import { useMemo } from 'react';
import dayjs, { Dayjs } from 'dayjs';
import { Entity, EventEntity, VenueEntity } from '../types/events';

type UseFilteredEventsParams = {
  shouldFilter: boolean;
  events: Entity<EventEntity>;
  venues: Entity<VenueEntity>;
  categoryId: number;
  isAllEvents: boolean;
  selectedSubCategoryIds: number[];
  selectedAreas: string[];
  range: { startDate: Dayjs; endDate: Dayjs };
  hasSelectedNearMe: boolean;
  nearbyVenues: number[];
  selectedAccessibility: number[];
  hasSelectedParking: boolean;
  hasSelectedSeats: boolean;
  tags: string[];
};

export function useFilteredEvents({
  shouldFilter,
  events,
  venues,
  categoryId,
  isAllEvents,
  selectedSubCategoryIds,
  selectedAreas,
  range,
  hasSelectedNearMe,
  nearbyVenues,
  selectedAccessibility,
  hasSelectedParking,
  hasSelectedSeats,
  tags,
}: UseFilteredEventsParams): number[] {
  return useMemo(() => {
    if (!shouldFilter) return events.ids;
    console.log('filterrrrr');
    const hasDateFilter = !!range.startDate || !!range.endDate;
    const start = range.startDate;
    const end = range.endDate || start;
    const hasAreaFilter = selectedAreas.length > 0;
    const hasSubCategoryFilter = selectedSubCategoryIds.length > 0;
    const hasAccessibilityFilter = selectedAccessibility.length > 0;
    const nearbyVenueSet = new Set(nearbyVenues);
    const selectedAreaSet = new Set(selectedAreas);
    const startTs = dayjs(start).startOf('day').valueOf();
    const endTs = dayjs(end).endOf('day').valueOf();

    return events.ids.filter((id) => {
      const event = events.byId[id];
      if (!event) return false;

      // 1. Filter by date range
      if (hasDateFilter && start && end) {
        const dates = event.dates ?? [];
        const matches = dates.some((d: string) => {
          const ts = Date.parse(d);
          return ts >= startTs && ts <= endTs;
        });

        if (!matches) return false;
      }

      // 2. Filter by selected areas
      if (hasAreaFilter) {
        const venueId = event.venueId;
        const venue = venues.byId[venueId];
        if (!venue) return false;
        const matchLocation =
          selectedAreaSet.has(venue.area) ||
          selectedAreaSet.has(venue.city) ||
          selectedAreaSet.has(venue.id) ||
          selectedAreaSet.has(venue.areaId);
        if (!matchLocation) return false;
      }

      // 3. Filter by category
      if (!isAllEvents && event.categoryId !== categoryId) return false;

      // 4. Filter by subcategories
      if (hasSubCategoryFilter) {
        const eventSubIds = event.subCategoryIds || [];
        const hasMatch = selectedSubCategoryIds.some((sid) => eventSubIds.includes(sid));
        if (!hasMatch) return false;
      }

      // 5. Filter by nearby venues
      if (hasSelectedNearMe) {
        const isNearby = nearbyVenueSet.has(event.venueId);
        if (!isNearby) return false;
      }

      // 6. Filter by accessibility
      if (hasAccessibilityFilter) {
        const isAccessible = selectedAccessibility.some((acc: number) => event.accessibility.includes(acc));
        if (!isAccessible) return false;
      }

      // 7. Filter by parking
      if (hasSelectedParking && !event.hasParking) return false;

      // 8. Filter by seat availability
      if (hasSelectedSeats && !event.hasAvailableSeats) return false;

      // 10. Filter by selected tags
      if (tags.length > 0) {
        const eventTags = event.tags || [];
        const hasMatch = eventTags.some((tag: string) => tags.includes(tag));
        if (!hasMatch) return false;
      }

      return true;
    });
  }, [
    events.ids,
    events.byId,
    venues.byId,
    categoryId,
    isAllEvents,
    selectedSubCategoryIds,
    selectedAreas,
    range.startDate,
    range.endDate,
    hasSelectedNearMe,
    nearbyVenues,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    tags,
  ]);
}
