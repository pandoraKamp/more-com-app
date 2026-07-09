import { MutableRefObject, RefObject, useCallback, useEffect, useRef } from 'react';
import { InteractionManager, Platform } from 'react-native';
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
  suppressUserLocationAnimationRef?: MutableRefObject<boolean>;
};

export function useFilterByRegion({ mapRef, isMountedRef, isMapReady, areaFilter, venues, suppressUserLocationAnimationRef }: Params) {
  const pendingAreaRegionRef = useRef<{ latitude: number; longitude: number }[] | null>(null);
  // Persists the last computed fit coordinates so we can re-queue them on every blur
  // when an area filter is active. This ensures fitToCoordinates fires on every return
  // from FiltersScreen (EVP-12422) — not just the first one after the filter changed.
  const lastFitCoordinatesRef = useRef<{ latitude: number; longitude: number }[] | null>(null);
  const isScreenFocusedRef = useRef(true);
  const prevAreaFilterRef = useRef<(string | number)[]>([]);
  const areaFilterInitializedRef = useRef(false);
  const fitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track screen focus and fire any deferred animation on re-focus.
  useFocusEffect(
    useCallback(() => {
      isScreenFocusedRef.current = true;
      // Note: mapRef.current is intentionally NOT checked here. freezeOnBlur causes
      // CustomMap to remount briefly, leaving mapRef.current null at the moment
      // useFocusEffect fires. doFit() already guards mapRef.current internally, and
      // the 100ms/300ms delay gives CustomMap time to finish remounting before doFit runs.
      if (pendingAreaRegionRef.current && isMapReady) {
        const coordinates = pendingAreaRegionRef.current;
        pendingAreaRegionRef.current = null;
        // Suppress user-location animation so it doesn't override region navigation
        if (suppressUserLocationAnimationRef) {
          suppressUserLocationAnimationRef.current = true;
        }
        const task = InteractionManager.runAfterInteractions(() => {
          // On Android a single rAF (~16ms) is not enough: the native marker
          // remount triggered by setMapKey++ in useEventMarkers.useFocusEffect
          // can take 100-300ms for larger datasets. Until all markers commit,
          // any fitToCoordinates call gets silently cancelled. Use a setTimeout
          // so we fire after native rendering has settled.
          const doFit = () => {
            if (isMountedRef.current && mapRef.current) {
              (mapRef.current as any).fitToCoordinates(coordinates, {
                edgePadding: { top: 120, right: 50, bottom: 80, left: 50 },
                animated: true,
              });
            }
          };
          requestAnimationFrame(() => {
            // On Android, a 300ms delay waits for native marker commits after mapKey++.
            // On iOS, even a 1ms animateToRegion (fired by the mapKey nudge effect) takes
            // at least one native frame (~16ms) to settle. fitToCoordinates called while
            // that animation is in progress is silently dropped by MKMapView. A 100ms delay
            // ensures the nudge animation has fully completed before we call fitToCoordinates.
            fitTimerRef.current = setTimeout(() => {
              fitTimerRef.current = null;
              doFit();
            }, Platform.OS === 'android' ? 300 : 100);
          });
        });
        return () => {
          task.cancel();
          if (fitTimerRef.current !== null) {
            clearTimeout(fitTimerRef.current);
            fitTimerRef.current = null;
          }
          isScreenFocusedRef.current = false;
          // Re-queue so the NEXT focus also calls fitToCoordinates (EVP-12422).
          if (lastFitCoordinatesRef.current) {
            pendingAreaRegionRef.current = lastFitCoordinatesRef.current;
          }
        };
      }
      return () => {
        isScreenFocusedRef.current = false;
        // Re-queue so the next focus calls fitToCoordinates even when the filter
        // didn't change (e.g. user opens FiltersScreen then immediately goes back).
        if (lastFitCoordinatesRef.current) {
          pendingAreaRegionRef.current = lastFitCoordinatesRef.current;
        }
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

    if (!changed) return;

    if (areaFilter.length === 0) {
      // Region was cleared — cancel any deferred fit so it doesn't fire on next focus
      pendingAreaRegionRef.current = null;
      lastFitCoordinatesRef.current = null;
      return;
    }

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

    // Always persist so the blur cleanup can re-queue on every future focus (EVP-12422).
    lastFitCoordinatesRef.current = coordinates;

    if (isScreenFocusedRef.current && mapRef.current) {
      // Suppress user-location animation so it doesn't override region navigation
      if (suppressUserLocationAnimationRef) {
        suppressUserLocationAnimationRef.current = true;
      }
      InteractionManager.runAfterInteractions(() => {
        requestAnimationFrame(() => {
          if (isMountedRef.current && mapRef.current) {
            (mapRef.current as any).fitToCoordinates(coordinates, {
              edgePadding: { top: 120, right: 50, bottom: 80, left: 50 },
              animated: true,
            });
          }
        });
      });
    } else {
      pendingAreaRegionRef.current = coordinates;
    }
  }, [areaFilter, isMapReady]);

  return { pendingAreaRegionRef, isScreenFocusedRef };
}
