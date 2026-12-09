import { useMemo } from 'react';
import dayjs, { Dayjs } from 'dayjs';
import { EventEntity, VenueEntity } from '../types/events';

type EventsStore = {
  byId: Record<number, EventEntity>;
  ids: number[];
};

type VenuesStore = {
  byId: Record<number, VenueEntity>;
  ids: number[];
};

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
  events: EventsStore;
  venues: VenuesStore;
  categoryId: string | number;
  isAllEvents: boolean;
  categoryIds?: (string | number)[]; // Multi-select categories (MapScreen only)
  selectedSubCategoryIds: (string | number)[];
  selectedAreas: (string | number)[];
  range: { startDate: Dayjs; endDate: Dayjs };
  hasSelectedNearMe: boolean;
  nearbyVenues: number[];
  selectedAccessibility: AccessibilityFilters;
  hasSelectedParking: boolean | null;
  hasSelectedSeats: boolean;
  tags: string[]; // Tags selected manually in FiltersScreen. Events must have ALL of them
  scopeTags?: string[]; // Tags applied from route/deeplink (e.g. selectedTag). Events must have ALL of them too
  eventSettings: { byId: Record<number, any>; ids: number[] };
  eventIds?: number[]; // Optional subset of IDs to filter (e.g., visible map events)
};

const EMPTY_TAGS: string[] = [];

export function useFilteredEvents({
  shouldFilter,
  events,
  venues,
  categoryId,
  isAllEvents,
  categoryIds,
  selectedSubCategoryIds,
  selectedAreas,
  range,
  hasSelectedNearMe,
  nearbyVenues,
  selectedAccessibility,
  hasSelectedParking,
  hasSelectedSeats,
  tags,
  scopeTags = EMPTY_TAGS,
  eventSettings,
  eventIds,
}: UseFilteredEventsParams): number[] {
  const categoryIdSet = useMemo(
    () => (categoryIds && categoryIds.length > 0 ? new Set(categoryIds.map(String)) : null),
    [categoryIds],
  );
  // Memoize expensive Set creations
  const nearbyVenueSet = useMemo(() => new Set(nearbyVenues), [nearbyVenues]);
  const selectedAreaSet = useMemo(() => new Set(selectedAreas), [selectedAreas]);
  const selectedSubCategorySet = useMemo(() => new Set(selectedSubCategoryIds), [selectedSubCategoryIds]);
  const tagsSet = useMemo(() => new Set(tags), [tags]);
  const scopeTagsSet = useMemo(() => new Set(scopeTags), [scopeTags]);

  return useMemo(() => {
    // Use eventIds if provided (e.g., for MapScreen), otherwise use all events
    const idsToFilter = eventIds ?? events.ids;

    if (!shouldFilter) {
      return idsToFilter;
    }

    // Compute filter flags inside useMemo so they update correctly
    const hasDateFilter = !!range?.startDate || !!range?.endDate;
    const hasAreaFilter = selectedAreas.length > 0;
    const hasSubCategoryFilter = selectedSubCategoryIds.length > 0;
    const hasAccessibilityFilter = Object.values(selectedAccessibility).some((val) => val === true);
    const hasTagsFilter = tags.length > 0;
    const hasScopeTagsFilter = scopeTags.length > 0;

    const filteredIds = idsToFilter.filter((id) => {
      const event = events.byId[id];
      if (!event) return false;

      // 1. Filter by date range
      if (hasDateFilter) {
        const start = range.startDate;
        const end = range.endDate || start;

        if (start && end) {
          // Convert to Dayjs objects in case they aren't already
          const startTs = dayjs(start).startOf('day').valueOf();
          const endTs = dayjs(end).endOf('day').valueOf();

          const dates = event.dates ?? [];
          const matches = dates.some((d: string) => {
            const eventDate = dayjs(d).startOf('day');
            const eventTs = eventDate.valueOf();
            const match = !isNaN(eventTs) && eventTs >= startTs && eventTs <= endTs;
            return match;
          });

          if (!matches) {
            return false;
          }
        }
      }

      // 2. Filter by location: area OR near me (union when both active).
      // When only one is active it behaves as a strict filter; when both are active
      // an event passes if it satisfies either condition.
      if (hasAreaFilter || hasSelectedNearMe) {
        const venueIdsToCheck: number[] =
          (event as any).venueIds?.length > 0
            ? (event as any).venueIds
            : event.venueId
              ? [event.venueId]
              : [];

        const matchesArea =
          hasAreaFilter &&
          venueIdsToCheck.some((venueId) => {
            const venue = venues.byId[venueId];
            if (!venue) return false;
            return (
              selectedAreaSet.has(venue.area) ||
              selectedAreaSet.has(venue.city) ||
              selectedAreaSet.has(venue.id) ||
              selectedAreaSet.has(venue.areaId)
            );
          });

        const matchesNearMe =
          hasSelectedNearMe && venueIdsToCheck.some((vId) => nearbyVenueSet.has(vId));

        if (!matchesArea && !matchesNearMe) return false;
      }

      // 3. Filter by category
      if (categoryIdSet) {
        if (!categoryIdSet.has(String(event.categoryId))) return false;
      } else if (!isAllEvents && event.categoryId !== categoryId) return false;

      // 4. Filter by subcategories (optimized with Set lookup)
      if (hasSubCategoryFilter) {
        const eventSubIds = event.subCategoryIds || [];
        const hasMatch = eventSubIds.some((sid) => selectedSubCategorySet.has(sid));
        if (!hasMatch) return false;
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
      if (hasSelectedParking !== null) {
        const eventHasParking = eventSettings.byId?.[id]?.hasParking === true;
        // If user selected true (wants parking), exclude events without parking
        // If user selected false (doesn't want parking), exclude events with parking
        if (hasSelectedParking === true && !eventHasParking) return false;
        if (hasSelectedParking === false && eventHasParking) return false;
      }

      // 8. Filter by seat availability
      if (hasSelectedSeats && !event.hasAvailableSeats) return false;

      // 10. Filter by tags: event must have ALL selected tags (deeplink/route tags + manually selected tags)
      if (hasScopeTagsFilter || hasTagsFilter) {
        const eventTagSet = new Set<string>(event.tags || []);
        for (const tag of scopeTagsSet) if (!eventTagSet.has(tag)) return false;
        for (const tag of tagsSet) if (!eventTagSet.has(tag)) return false;
      }

      return true;
    });

    return filteredIds;
  }, [
    shouldFilter,
    eventIds,
    events.ids,
    events.byId,
    venues.byId,
    categoryId,
    isAllEvents,
    categoryIdSet,
    selectedSubCategorySet,
    selectedAreaSet,
    selectedAreas,
    selectedSubCategoryIds,
    range?.startDate,
    range?.endDate,
    hasSelectedNearMe,
    nearbyVenueSet,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    tags,
    tagsSet,
    scopeTags,
    scopeTagsSet,
    eventSettings,
  ]);
}
