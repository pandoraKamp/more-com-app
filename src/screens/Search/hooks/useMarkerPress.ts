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
  visibleEventsRef: React.MutableRefObject<number[]>;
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
  visibleEvents: number[];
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
  visibleEvents,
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
    visibleEventsRef,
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
      // If a marker was pressed very recently, ignore this press
      const now = Date.now();
      const timeSinceLastPress = now - lastMarkerPressTimeRef.current;
      const MARKER_PRESS_DEBOUNCE = 800; // Minimum time between marker presses

      if (timeSinceLastPress < MARKER_PRESS_DEBOUNCE) {
        return;
      }

      lastMarkerPressTimeRef.current = now;

      // Mark initial animation as complete when user interacts with the map
      // This ensures edge marker adjustments work when swiping carousel
      initialAnimationCompleteRef.current = true;

      // Set flag to prevent clearing visible events during recalculation
      isMarkerPressRef.current = true;

      // Set flag to prevent onMapPress from clearing selection
      // Extended to 500ms to cover the full animation (300ms) plus buffer
      justPressedMarkerRef.current = true;
      const justPressedTimer = setTimeout(() => {
        if (isMountedRef.current) {
          justPressedMarkerRef.current = false;
        }
      }, 500);
      miscTimersRef.current.push(justPressedTimer);

      // Clear the swipe flag immediately - user has stopped swiping and tapped a marker
      if (isUserSwipingRef?.current) {
        isUserSwipingRef.current = false;
      }

      // Always center the map on the tapped marker (or cluster center if provided)
      const event = events.byId[eventId];
      // Use the passed venueId parameter first (for multi-venue events), fallback to event.venueId
      const targetVenueId = venueId ?? event?.venueId;
      const venue = targetVenueId ? venues.byId[targetVenueId] : null;

      // Use cluster coordinate if provided (for cluster taps), otherwise use event's venue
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

        // Calculate the center point accounting for carousel at bottom
        // The visible area is reduced by the carousel height, so we offset the center upward
        const carouselScreenPercentage = CAROUSEL_ZONE_HEIGHT / SCREEN_HEIGHT;
        const carouselLatOffset = (latitudeDelta * carouselScreenPercentage) / 2;

        // Center the marker in the visible area (above the carousel)
        const newLatitude = markerLat - carouselLatOffset;
        const newLongitude = markerLng;
        const newLatitudeDelta = latitudeDelta;
        const newLongitudeDelta = currentRegionRef.current.longitudeDelta;

        // Re-enabled: Animate to center marker
        if (isMountedRef.current && !isAnimatingRef.current) {
          isAnimatingRef.current = true;
          (mapRef.current as any).animateToRegion(
            {
              latitude: newLatitude,
              longitude: newLongitude,
              latitudeDelta: newLatitudeDelta,
              longitudeDelta: newLongitudeDelta,
            },
            300, // Quick 300ms animation
          );
        }

        // Wait for animation to complete, then open carousel
        const openCarouselTimer = setTimeout(() => {
          if (isMountedRef.current) {
            // Preserve all events that were visible before this press so nearby markers don't
            // disappear when the carousel zone exclusion shrinks the effective visible area.
            // visibleEventsRef always holds the latest value even inside this stale closure.
            clusterEventIdsRef.current = [...new Set([...visibleEventsRef.current, ...clusterEventIdsRef.current])];

            // Always recalculate visible events when opening carousel to apply carousel zone exclusion
            // Use the NEW animated region coordinates, not currentRegionRef which may not be updated yet
            // This ensures we calculate visible events based on the post-animation position
            handleRegionChangeGenericRef.current(newLatitude, newLongitude, newLatitudeDelta, newLongitudeDelta, eventId);

            // Open carousel - React 18 batches these updates with the handleRegionChangeGeneric call above
            // Set ref first so useEffect knows this is an internal selection (not carousel swipe)
            setSelectedEventId(eventId);
            setSelectedVenueId(venueId ?? null);
            setShowEvents(true);

            // Reset previous region to current to prevent stale comparison after animation
            previousRegionRef.current = currentRegionRef.current;

            // Block recalculations to prevent carousel flickering when switching markers
            justOpenedCarouselRef.current = true;
            const justOpenedTimer = setTimeout(() => {
              if (isMountedRef.current) {
                justOpenedCarouselRef.current = false;
              }
            }, 1200); // Extended to 1200ms to keep carousel stable when switching markers
            miscTimersRef.current.push(justOpenedTimer);

            // Clear animation and marker press flags
            isAnimatingRef.current = false;
            isMarkerPressRef.current = false;
          }
        }, 350); // Wait for animation to complete
        miscTimersRef.current.push(openCarouselTimer);

        return; // Exit early - carousel will open after animation
      }

      // Preserve all currently visible events before the carousel zone exclusion shrinks the set
      clusterEventIdsRef.current = [...new Set([...visibleEventsRef.current, ...clusterEventIdsRef.current])];

      // Always recalculate visible events when opening carousel to apply carousel zone exclusion
      if (currentRegionRef.current) {
        const { latitude, longitude, latitudeDelta, longitudeDelta } = currentRegionRef.current;
        // Recalculate - React 18 will batch this with the setState calls below
        handleRegionChangeGenericRef.current(latitude, longitude, latitudeDelta, longitudeDelta, eventId);
      }

      // Open carousel - React 18 batches these updates
      setSelectedEventId(eventId);
      setSelectedVenueId(venueId ?? null);
      setShowEvents(true);

      // Reset previous region to prevent stale comparison
      previousRegionRef.current = currentRegionRef.current;

      // Block recalculations to prevent carousel flickering when switching markers
      justOpenedCarouselRef.current = true;
      const justOpenedTimerImmediate = setTimeout(() => {
        if (isMountedRef.current) {
          justOpenedCarouselRef.current = false;
        }
      }, 1200); // Extended to 1200ms to keep carousel stable when switching markers
      miscTimersRef.current.push(justOpenedTimerImmediate);

      // Clear marker press flag
      isMarkerPressRef.current = false;
    },
    [
      setSelectedEventId,
      setShowEvents,
      visibleEvents,
      events.byId,
      venues.byId,
      mapRef,
      CAROUSEL_ZONE_HEIGHT,
      SCREEN_HEIGHT,
    ],
  );

  const onMapPress = useCallback(
    (event: any) => {
      // Don't clear selection if a marker was just pressed
      if (justPressedMarkerRef.current) {
        return;
      }

      setSelectedEventId(null);
      setSelectedVenueId(null);
      setShowEvents(false);

      // Clear the carousel opened flag to allow recalculations
      justOpenedCarouselRef.current = false;
      // Clear cluster events since carousel is closing
      clusterEventIdsRef.current = [];
    },
    [setSelectedEventId, setShowEvents],
  );

  return { onMarkerPress, onMapPress };
}
