import { useCallback, useRef } from 'react';
import MapView from 'react-native-map-clustering';

type MarkerPressRefs = {
  currentRegionRef: React.MutableRefObject<any>;
  isMountedRef: React.MutableRefObject<boolean>;
  isAdjustingRef: React.MutableRefObject<boolean>;
  isAnimatingRef: React.MutableRefObject<boolean>;
  isMarkerPressRef: React.MutableRefObject<boolean>;
  justPressedMarkerRef: React.MutableRefObject<boolean>;
  justOpenedCarouselRef: React.MutableRefObject<boolean>;
  clusterEventIdsRef: React.MutableRefObject<number[]>;
  lastTappedClusterCoordRef: React.MutableRefObject<{ latitude: number; longitude: number } | null>;
  miscTimersRef: React.MutableRefObject<NodeJS.Timeout[]>;
  lastMarkerPressTimeRef: React.MutableRefObject<number>;
  initialAnimationCompleteRef: React.MutableRefObject<boolean>;
};

// previousRegionRef is declared in CustomMap and lives inside useVisibleEvents too,
// but onMarkerPress also needs to reset it — pass it separately for clarity.
type UseMarkerPressParams = {
  mapRef: React.RefObject<MapView>;
  events: any;
  venues: any;
  selectedEventId: number | null;
  setSelectedEventId: (id: number | null) => void;
  setSelectedVenueId: (id: number | null) => void;
  setShowEvents: (show: boolean) => void;
  CAROUSEL_ZONE_HEIGHT: number;
  SCREEN_HEIGHT: number;
  handleRegionChangeGeneric: (
    latitude: number,
    longitude: number,
    latitudeDelta: number,
    longitudeDelta: number,
    overrideSelectedEventId?: number | null,
  ) => void;
  isUserSwipingRef?: React.MutableRefObject<boolean>;
  refs: MarkerPressRefs & { previousRegionRef: React.MutableRefObject<any> };
};

export function useMarkerPress({
  mapRef,
  events,
  venues,
  selectedEventId,
  setSelectedEventId,
  setSelectedVenueId,
  setShowEvents,
  CAROUSEL_ZONE_HEIGHT,
  SCREEN_HEIGHT,
  handleRegionChangeGeneric,
  isUserSwipingRef,
  refs,
}: UseMarkerPressParams) {
  const {
    currentRegionRef,
    isMountedRef,
    isAdjustingRef,
    isAnimatingRef,
    isMarkerPressRef,
    justPressedMarkerRef,
    justOpenedCarouselRef,
    clusterEventIdsRef,
    lastTappedClusterCoordRef,
    miscTimersRef,
    lastMarkerPressTimeRef,
    initialAnimationCompleteRef,
    previousRegionRef,
  } = refs;

  // Store handleRegionChangeGeneric in a ref to avoid stale closures across useCallback boundaries
  const handleRegionChangeGenericRef = useRef(handleRegionChangeGeneric);
  handleRegionChangeGenericRef.current = handleRegionChangeGeneric;

  const onMarkerPress = useCallback(
    (eventId: number, venueId?: number, clusterCoordinate?: { latitude: number; longitude: number }) => {
      // Debounce marker presses to prevent carousel flickering from rapid taps
      const now = Date.now();
      const timeSinceLastPress = now - lastMarkerPressTimeRef.current;
      const MARKER_PRESS_DEBOUNCE = 800;

      if (timeSinceLastPress < MARKER_PRESS_DEBOUNCE) {
        console.log(`[onMarkerPress] DEBOUNCED eventId=${eventId} venueId=${venueId} timeSinceLast=${timeSinceLastPress}ms`);
        return;
      }

      console.log(`[onMarkerPress] eventId=${eventId} venueId=${venueId} clusterCoord=${JSON.stringify(clusterCoordinate)} currentSelectedEventId=${selectedEventId}`);
      lastMarkerPressTimeRef.current = now;

      // Track the tapped cluster's centroid so edge marker adjustment can use it
      // for all carousel events that came from this cluster expansion, rather than
      // chasing individual venue positions and oscillating the map left/right.
      lastTappedClusterCoordRef.current = clusterCoordinate ?? null;

      initialAnimationCompleteRef.current = true;
      isMarkerPressRef.current = true;

      justPressedMarkerRef.current = true;
      const justPressedTimer = setTimeout(() => {
        if (isMountedRef.current) {
          justPressedMarkerRef.current = false;
        }
      }, 500);
      miscTimersRef.current.push(justPressedTimer);

      if (isUserSwipingRef?.current) {
        isUserSwipingRef.current = false;
      }

      const event = events.byId[eventId];
      const targetVenueId = venueId ?? event?.venueId;
      const venue = targetVenueId ? venues.byId[targetVenueId] : null;

      const targetLat = clusterCoordinate?.latitude ?? (venue?.latitude != null ? Number(venue.latitude) : null);
      const targetLng = clusterCoordinate?.longitude ?? (venue?.longitude != null ? Number(venue.longitude) : null);

      if (
        targetLat != null &&
        targetLng != null &&
        currentRegionRef.current &&
        mapRef &&
        typeof mapRef !== 'function' &&
        mapRef.current
      ) {
        const { latitudeDelta } = currentRegionRef.current;
        const markerLat = targetLat;
        const markerLng = targetLng;

        const carouselScreenPercentage = CAROUSEL_ZONE_HEIGHT / SCREEN_HEIGHT;
        const carouselLatOffset = (latitudeDelta * carouselScreenPercentage) / 2;

        const newLatitude = markerLat - carouselLatOffset;
        const newLongitude = markerLng;
        const newLatitudeDelta = latitudeDelta;
        const newLongitudeDelta = currentRegionRef.current.longitudeDelta;

        // Immediately compute visible events for the target region and open the carousel —
        // no need to wait for the animation since we pass the destination coords directly.
        // For cluster taps (clusterCoordinate present), the renderer just populated
        // clusterEventIdsRef with the cluster's leaf event IDs — preserve them so
        // handleRegionChangeGeneric can restrict the carousel to only this cluster's events.
        // For individual marker taps, clear stale cluster events (EVP-12448).
        if (!clusterCoordinate) {
          clusterEventIdsRef.current = [];
        }
        handleRegionChangeGenericRef.current(newLatitude, newLongitude, newLatitudeDelta, newLongitudeDelta, eventId);

        setSelectedEventId(eventId);
        setSelectedVenueId(venueId ?? null);
        setShowEvents(true);

        previousRegionRef.current = currentRegionRef.current;

        justOpenedCarouselRef.current = true;
        const justOpenedTimer = setTimeout(() => {
          if (isMountedRef.current) {
            justOpenedCarouselRef.current = false;
          }
        }, 1200);
        miscTimersRef.current.push(justOpenedTimer);

        isMarkerPressRef.current = false;

        // Start map animation after state updates. Reset isAnimatingRef after the
        // animation finishes so edge-adjustment can run on subsequent selectedEventId changes.
        if (isMountedRef.current && !isAnimatingRef.current) {
          isAnimatingRef.current = true;
          (mapRef.current as any).animateToRegion(
            {
              latitude: newLatitude,
              longitude: newLongitude,
              latitudeDelta: newLatitudeDelta,
              longitudeDelta: newLongitudeDelta,
            },
            300,
          );
          const animEndTimer = setTimeout(() => {
            if (isMountedRef.current) {
              isAnimatingRef.current = false;
            }
          }, 400); // 300ms animation + 100ms buffer
          miscTimersRef.current.push(animEndTimer);
        }

        return;
      }

      // Non-animation path (marker has no valid coordinates)
      clusterEventIdsRef.current = [];
      if (currentRegionRef.current) {
        const { latitude, longitude, latitudeDelta, longitudeDelta } = currentRegionRef.current;
        handleRegionChangeGenericRef.current(latitude, longitude, latitudeDelta, longitudeDelta, eventId);
      }

      setSelectedEventId(eventId);
      setSelectedVenueId(venueId ?? null);
      setShowEvents(true);

      previousRegionRef.current = currentRegionRef.current;

      justOpenedCarouselRef.current = true;
      const justOpenedTimerImmediate = setTimeout(() => {
        if (isMountedRef.current) {
          justOpenedCarouselRef.current = false;
        }
      }, 1200);
      miscTimersRef.current.push(justOpenedTimerImmediate);

      isMarkerPressRef.current = false;
    },
    [
      setSelectedEventId,
      setShowEvents,
      events.byId,
      venues.byId,
      mapRef,
      CAROUSEL_ZONE_HEIGHT,
      SCREEN_HEIGHT,
    ],
  );

  const onMapPress = useCallback(
    (event: any) => {
      if (justPressedMarkerRef.current) {
        return;
      }

      setSelectedEventId(null);
      setSelectedVenueId(null);
      setShowEvents(false);

      justOpenedCarouselRef.current = false;
      clusterEventIdsRef.current = [];
    },
    [setSelectedEventId, setShowEvents],
  );

  return { onMarkerPress, onMapPress };
}
