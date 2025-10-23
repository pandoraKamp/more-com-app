import { useMemo } from 'react';
import dayjs, { Dayjs } from 'dayjs';
import { Entity, EventEntity, VenueEntity } from '../types/events';

type AccessibilityFilters = {
  hasWheelchair: boolean;
  hasRestroom: boolean;
  hasRamps: boolean;
  hasEmergencyExits: boolean;
  hasElevator: boolean;
  hasParking: boolean;
  hasHearingAid: boolean;
  hasVisualAid: boolean;
  hasCompanion: boolean;
  hasServiceDogsAllowed: boolean;
  hasSubtitles: boolean;
};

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
  selectedAccessibility: AccessibilityFilters;
  hasSelectedParking: boolean;
  hasSelectedSeats: boolean;
  tags: string[];
  eventSettings: Entity<any>;
  isOptional?: boolean;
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
  isOptional = false,
  eventSettings,
}: UseFilteredEventsParams): number[] {
  // Memoize expensive Set creations
  const nearbyVenueSet = useMemo(() => new Set(nearbyVenues), [nearbyVenues]);
  const selectedAreaSet = useMemo(() => new Set(selectedAreas), [selectedAreas]);
  const selectedSubCategorySet = useMemo(() => new Set(selectedSubCategoryIds), [selectedSubCategoryIds]);
  const tagsSet = useMemo(() => new Set(tags), [tags]);

  return useMemo(() => {
    if (!shouldFilter) return events.ids;

    // Compute filter flags inside useMemo so they update correctly
    const hasDateFilter = !!range.startDate || !!range.endDate;
    const hasAreaFilter = selectedAreas.length > 0;
    const hasSubCategoryFilter = selectedSubCategoryIds.length > 0;
    const hasAccessibilityFilter = Object.values(selectedAccessibility).some((val) => val === true);
    const hasCategoryFilter = !isAllEvents && categoryId != null;
    const hasTagsFilter = tags.length > 0;

    return events.ids.filter((id) => {
      const event = events.byId[id];
      if (!event) return false;

      // 1. Filter by date range
      if (hasDateFilter) {
        const start = range.startDate;
        const end = range.endDate || start;

        if (start && end) {
          const startTs = dayjs(start).startOf('day').valueOf();
          const endTs = dayjs(end).endOf('day').valueOf();

          const dates = event.dates ?? [];
          const matches = dates.some((d: string) => {
            const ts = Date.parse(d);
            return ts >= startTs && ts <= endTs;
          });

          if (!matches) return false;
        }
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

      // 3 + 4. Filter by category OR subcategories
      if (hasCategoryFilter || hasSubCategoryFilter) {
        const categoryMatches = hasCategoryFilter && event.categoryId === categoryId;

        let subcategoryMatches = false;
        if (hasSubCategoryFilter) {
          const eventSubIds = event.subCategoryIds || [];
          subcategoryMatches = eventSubIds.some((sid) => selectedSubCategorySet.has(sid));
        }

        if (!isOptional && hasCategoryFilter && !categoryMatches) return false;
        if (!isOptional && hasSubCategoryFilter && !subcategoryMatches) return false;
        // require at least one match: either category OR any selected subcategory
        if (!categoryMatches && !subcategoryMatches) return false;
      }

      // 5. Filter by nearby venues
      if (hasSelectedNearMe) {
        const isNearby = nearbyVenueSet.has(event.venueId);
        if (!isNearby) return false;
      }

      // 6. Filter by accessibility
      if (hasAccessibilityFilter) {
        // Check if event matches ALL selected accessibility requirements
        const matchesAllRequirements = Object.keys(selectedAccessibility).every((key) => {
          const accessKey = key as keyof AccessibilityFilters;
          // If the filter is enabled (true), check if event has that feature
          if (selectedAccessibility[accessKey] === true) {
            return eventSettings.byId?.[id] && eventSettings.byId?.[id]?.accessibilityOptions?.[accessKey] === true;
          }
          // If filter is not enabled, it doesn't matter what the event has
          return true;
        });

        if (!matchesAllRequirements) return false;
      }

      // 7. Filter by parking
      if (hasSelectedParking && eventSettings.byId?.[id] && eventSettings.byId?.[id]?.hasParking) return false;

      // 8. Filter by seat availability
      if (hasSelectedSeats && !event.hasAvailableSeats) return false;

      // 10. Filter by selected tags (optimized with Set lookup)
      if (hasTagsFilter) {
        const eventTags = event.tags || [];
        const hasMatch = eventTags.some((tag: string) => tagsSet.has(tag));
        if (!hasMatch) return false;
      }

      return true;
    });
  }, [
    shouldFilter,
    events.ids,
    events.byId,
    venues.byId,
    categoryId,
    isAllEvents,
    selectedSubCategorySet,
    selectedAreaSet,
    selectedAreas,
    selectedSubCategoryIds,
    range.startDate,
    range.endDate,
    hasSelectedNearMe,
    nearbyVenueSet,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    tags,
    tagsSet,
  ]);
}
