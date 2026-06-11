import { MutableRefObject, RefObject, useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { VenueEntity } from '../types/events';

type VenuesStore = {
  byId: Record<number, VenueEntity>;
  ids: number[];
};

type Params = {
  mapRef: RefObject<any>;
  isMountedRef: MutableRefObject<boolean>;
  isMapReady: boolean;
  areaFilter: (string | number)[];
  venues: VenuesStore;
};

export function useFilterByRegion({ mapRef, isMountedRef, isMapReady, areaFilter, venues }: Params) {
  const pendingAreaRegionRef = useRef<{ latitude: number; longitude: number }[] | null>(null);
  const isScreenFocusedRef = useRef(true);
  const prevAreaFilterRef = useRef<(string | number)[]>([]);
  const areaFilterInitializedRef = useRef(false);

  // Track screen focus and fire any deferred animation on re-focus.
  useFocusEffect(
    useCallback(() => {
      isScreenFocusedRef.current = true;
      if (pendingAreaRegionRef.current && mapRef.current && isMapReady) {
        const coordinates = pendingAreaRegionRef.current;
        pendingAreaRegionRef.current = null;
        const t = setTimeout(() => {
          if (isMountedRef.current && mapRef.current) {
            (mapRef.current as any).fitToCoordinates(coordinates, {
              edgePadding: { top: 120, right: 50, bottom: 80, left: 50 },
              animated: true,
            });
          }
        }, 300);
        return () => {
          clearTimeout(t);
          isScreenFocusedRef.current = false;
        };
      }
      return () => {
        isScreenFocusedRef.current = false;
      };
    }, [isMapReady]),
  );

  // When areaFilter changes, fit the map to the matching venue coordinates.
  // If the screen is off-screen, defer the animation to the next focus event.
  useEffect(() => {
    if (!isMapReady) return;

    // Skip on first render — user-location animation handles the initial position.
    if (!areaFilterInitializedRef.current) {
      areaFilterInitializedRef.current = true;
      prevAreaFilterRef.current = areaFilter;
      return;
    }

    const prev = prevAreaFilterRef.current;
    const changed = areaFilter.length !== prev.length || areaFilter.some((id, i) => id !== prev[i]);
    prevAreaFilterRef.current = areaFilter;

    if (!changed || areaFilter.length === 0) return;

    const areaFilterSet = new Set(areaFilter);
    const matchingVenues = venues.ids
      .map((id) => venues.byId[id])
      .filter(
        (venue) =>
          venue?.latitude != null &&
          venue?.longitude != null &&
          (areaFilterSet.has(venue.area) ||
            areaFilterSet.has(venue.city) ||
            areaFilterSet.has(venue.id) ||
            areaFilterSet.has(venue.areaId)),
      );

    if (matchingVenues.length === 0) return;

    const coordinates = matchingVenues
      .map((v) => ({ latitude: Number(v.latitude), longitude: Number(v.longitude) }))
      .filter((c) => c.latitude >= 34.8 && c.latitude <= 42.0 && c.longitude >= 19.6 && c.longitude <= 29.7);

    if (coordinates.length === 0) return;

    if (isScreenFocusedRef.current && mapRef.current) {
      setTimeout(() => {
        if (isMountedRef.current && mapRef.current) {
          (mapRef.current as any).fitToCoordinates(coordinates, {
            edgePadding: { top: 120, right: 50, bottom: 80, left: 50 },
            animated: true,
          });
        }
      }, 300);
    } else {
      pendingAreaRegionRef.current = coordinates;
    }
  }, [areaFilter, isMapReady]);

  return { pendingAreaRegionRef, isScreenFocusedRef };
}
