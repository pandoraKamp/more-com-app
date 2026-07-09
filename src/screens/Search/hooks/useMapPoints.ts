import { useMemo } from 'react';
import { TAG_TITLES } from '../../../constants/search';

export type MapPoint = {
  eventId: number;
  venueId: number;
  coordinates: {
    longitude: number;
    latitude: number;
  };
};

export function useMapPoints(
  filteredEventIds: number[] | undefined,
  events: any,
  venues: any,
  areaFilter: (string | number)[] | undefined,
): MapPoint[] {
  return useMemo(() => {
    const eventIdsToShow = filteredEventIds ?? events.ids;
    const areaFilterSet = areaFilter && areaFilter.length > 0 ? new Set(areaFilter) : null;
    const venueMatchesAreaFilter = (venue: any) =>
      areaFilterSet!.has(venue.area) ||
      areaFilterSet!.has(venue.city) ||
      areaFilterSet!.has(venue.id) ||
      areaFilterSet!.has(venue.areaId);

    // Use filtered event IDs if provided, otherwise use all events
    const points = eventIdsToShow.flatMap((eventId) => {
      const event = events.byId?.[eventId];
      if (!event) return [];
      if (event.tags?.includes(TAG_TITLES.streaming)) return [];

      if (event?.venueIds && event.venueIds.length > 1) {
        const uniqueVenueIds = [...new Set(event.venueIds as number[])];

        return uniqueVenueIds
          .map((venueId) => {
            if (!venues.byId[venueId]) return null;
            const venue = venues.byId[venueId];
            // Skip events with undefined coordinates
            if (venue.latitude == null || venue.longitude == null) return null;
            // When area filter is active, only show venues matching the filter
            if (areaFilterSet && !venueMatchesAreaFilter(venue)) return null;
            return {
              eventId,
              venueId,
              coordinates: {
                longitude: Number(venue.longitude),
                latitude: Number(venue.latitude),
              },
            };
          })
          .filter(Boolean);
      } else if (event?.venueId) {
        const venueId = event.venueId;
        if (!venues.byId[venueId]) return [];
        const venue = venues.byId[venueId];
        // Skip events with undefined coordinates
        if (venue.latitude == null || venue.longitude == null) return [];
        return {
          eventId,
          venueId,
          coordinates: {
            longitude: Number(venue.longitude),
            latitude: Number(venue.latitude),
          },
        };
      }
      return [];
    });
    return points;
  }, [filteredEventIds, events.ids, events.byId, venues.byId, areaFilter]);
}
