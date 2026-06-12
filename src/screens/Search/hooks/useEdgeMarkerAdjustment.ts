import { useCallback, useEffect, useRef } from 'react';
import MapView from 'react-native-map-clustering';

type EdgeMarkerRefs = {
  currentRegionRef: React.MutableRefObject<any>;
  isMountedRef: React.MutableRefObject<boolean>;
  isAdjustingRef: React.MutableRefObject<boolean>;
  isAnimatingRef: React.MutableRefObject<boolean>;
  adjustmentTimerRef: React.MutableRefObject<NodeJS.Timeout | null>;
  lastAdjustedEventIdRef: React.MutableRefObject<number | null>;
  swipeCheckIntervalRef: React.MutableRefObject<NodeJS.Timeout | null>;
  swipeCheckCleanupTimerRef: React.MutableRefObject<NodeJS.Timeout | null>;
  miscTimersRef: React.MutableRefObject<NodeJS.Timeout[]>;
  justAdjustedMapRef: React.MutableRefObject<boolean>;
  initialAnimationCompleteRef: React.MutableRefObject<boolean>;
  visibleEventsRef: React.MutableRefObject<number[]>;
};

type UseEdgeMarkerAdjustmentParams = {
  mapRef: React.RefObject<MapView>;
  events: any;
  venues: any;
  userLocation: { latitude: number; longitude: number } | null;
  selectedEventId: number | null;
  CAROUSEL_ZONE_HEIGHT: number;
  HEADER_ZONE_HEIGHT: number;
  SCREEN_HEIGHT: number;
  EDGE_THRESHOLD: number;
  isUserSwipingRef?: React.MutableRefObject<boolean>;
  handleRegionChangeGeneric: (
    latitude: number,
    longitude: number,
    latitudeDelta: number,
    longitudeDelta: number,
    overrideSelectedEventId?: number | null,
  ) => void;
  refs: EdgeMarkerRefs;
};

export function useEdgeMarkerAdjustment({
  mapRef,
  events,
  venues,
  userLocation,
  selectedEventId,
  CAROUSEL_ZONE_HEIGHT,
  HEADER_ZONE_HEIGHT,
  SCREEN_HEIGHT,
  EDGE_THRESHOLD,
  isUserSwipingRef,
  handleRegionChangeGeneric,
  refs,
}: UseEdgeMarkerAdjustmentParams) {
  const {
    currentRegionRef,
    isMountedRef,
    isAdjustingRef,
    isAnimatingRef,
    adjustmentTimerRef,
    lastAdjustedEventIdRef,
    swipeCheckIntervalRef,
    swipeCheckCleanupTimerRef,
    miscTimersRef,
    justAdjustedMapRef,
    initialAnimationCompleteRef,
    visibleEventsRef,
  } = refs;

  // Store handleRegionChangeGeneric in a ref to avoid stale closures across useCallback boundaries
  const handleRegionChangeGenericRef = useRef(handleRegionChangeGeneric);
  handleRegionChangeGenericRef.current = handleRegionChangeGeneric;

  // Check if marker is at the edge of visible screen and adjust slightly
  const adjustMapForEdgeMarker = useCallback(
    (eventId: number) => {
      if (!mapRef || typeof mapRef === 'function') return;

      const event = events.byId[eventId];
      const fallbackVenueId = event?.venueIds?.[0] ?? event?.venueId;
      if (!fallbackVenueId) {
        return;
      }

      // If currentRegionRef is not set yet (first load), use userLocation with default deltas
      const currentRegion = currentRegionRef.current || {
        latitude: userLocation?.latitude || 0,
        longitude: userLocation?.longitude || 0,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      };

      const { latitude, longitude, latitudeDelta, longitudeDelta } = currentRegion;

      // Guard against invalid region data (can occur during programmatic animations
      // when onRegionChange emits intermediate frames with zero or undefined deltas).
      if (!latitudeDelta || !longitudeDelta || !isFinite(latitudeDelta) || !isFinite(longitudeDelta)) return;

      const MAX_CHASE_DISTANCE = 1.1;
      const hFrac = HEADER_ZONE_HEIGHT / SCREEN_HEIGHT;
      const cFrac = CAROUSEL_ZONE_HEIGHT / SCREEN_HEIGHT;

      // If ANY venue of the event is already accessible (visible, not behind carousel/header/edge),
      // skip the animation — the user can already see the event on the map.
      const allVenueIds: number[] =
        event?.venueIds?.length > 0 ? event.venueIds : fallbackVenueId ? [fallbackVenueId] : [];
      const hasAccessibleVenue = allVenueIds.some((vId) => {
        const v = venues.byId[vId];
        if (!v || v.latitude == null || v.longitude == null) return false;
        const vLatOff = Number(v.latitude) - latitude;
        const vLngOff = Number(v.longitude) - longitude;
        const vLatPct = Math.abs(vLatOff) / (latitudeDelta / 2);
        const vLngPct = Math.abs(vLngOff) / (longitudeDelta / 2);
        if (vLatOff > 0 && vLatPct > 1 - EDGE_THRESHOLD - hFrac) return false; // near/behind header
        if (vLatOff < 0 && vLatPct > 1 - 2 * cFrac) return false; // near/behind carousel
        if (vLngPct > 1 - EDGE_THRESHOLD) return false; // near/beyond horizontal edge
        return true;
      });
      if (hasAccessibleVenue) return;

      // No accessible venue — pick the most outside one within MAX_CHASE_DISTANCE.
      // Venues beyond that distance are geographically unrelated (e.g. Thessaloniki venue
      // on an Athens event) and would only cause disorienting animations.
      let resolvedVenueId = fallbackVenueId;
      if (event?.venueIds && event.venueIds.length > 1) {
        let maxEdgeScore = 0;
        for (const vId of event.venueIds) {
          const v = venues.byId[vId];
          if (!v || v.latitude == null || v.longitude == null) continue;
          const vLatPct = Math.abs(Number(v.latitude) - latitude) / (latitudeDelta / 2);
          const vLngPct = Math.abs(Number(v.longitude) - longitude) / (longitudeDelta / 2);
          const edgeScore = Math.max(vLatPct, vLngPct);
          if (edgeScore <= MAX_CHASE_DISTANCE && edgeScore > maxEdgeScore) {
            maxEdgeScore = edgeScore;
            resolvedVenueId = vId;
          }
        }
      }

      const venue = venues.byId[resolvedVenueId];
      if (!venue || venue.latitude == null || venue.longitude == null) return;

      const markerLat = Number(venue.latitude);
      const markerLng = Number(venue.longitude);

      // Calculate marker's position relative to map center
      const latOffset = markerLat - latitude;
      const lngOffset = markerLng - longitude;

      // Calculate what percentage of the visible region the marker is at (0 = center, 1 = edge)
      const latPercentage = Math.abs(latOffset) / (latitudeDelta / 2);
      const lngPercentage = Math.abs(lngOffset) / (longitudeDelta / 2);

      // The header is transparent and overlays the top of the map, so the effective visible
      // area starts below it. Shrink the top-edge threshold by the header's screen fraction
      // so markers hidden behind the header are correctly detected as "at edge".
      const headerFraction = hFrac; // HEADER_ZONE_HEIGHT / SCREEN_HEIGHT — already computed above
      const topEdgeThreshold = 1 - EDGE_THRESHOLD - headerFraction;
      const isAtTopEdge = latOffset > 0 && latPercentage > topEdgeThreshold;
      // Carousel covers the bottom cFrac of the screen.
      // The carousel top (effective visible bottom) is at 1 - 2*cFrac of the half-viewport.
      // A marker is hidden behind the carousel when latPercentage exceeds this threshold.
      const carouselFraction = cFrac; // CAROUSEL_ZONE_HEIGHT / SCREEN_HEIGHT — already computed above
      const isAtBottomEdge = latOffset < 0 && latPercentage > 1 - 2 * carouselFraction;
      const isAtEdge = isAtTopEdge || isAtBottomEdge || latPercentage > 1 - EDGE_THRESHOLD || lngPercentage > 1 - EDGE_THRESHOLD;

      console.log('[adjustMapForEdgeMarker] eventId:', eventId,
        'venueId:', resolvedVenueId,
        'latPct:', latPercentage.toFixed(3),
        'lngPct:', lngPercentage.toFixed(3),
        'latOffset:', latOffset.toFixed(4),
        'isAtTopEdge:', isAtTopEdge,
        'isAtBottomEdge:', isAtBottomEdge,
        'isAtEdge:', isAtEdge,
        'topEdgeThreshold:', topEdgeThreshold.toFixed(3),
        'carouselThreshold:', (1 - 2 * carouselFraction).toFixed(3),
      );

      if (!isAtEdge) {
        return;
      }

      // Only nudge markers that are at or just beyond the viewport edge — not ones that are
      // completely off-screen. latPct > 1.0 means the marker is outside the visible map area;
      // animating to it would be a disorienting teleport, not an edge-nudge.
      if (latPercentage > 1.0 && lngPercentage > 1.0) {
        console.log('[adjustMapForEdgeMarker] skipped — fully outside viewport (latPct:', latPercentage.toFixed(3), 'lngPct:', lngPercentage.toFixed(3), ')');
        return;
      }

      // Don't chase events that are far outside the viewport — they're likely stale
      // cluster leaf events that span a wide geographic area. Animating to them would
      // be disorienting and would not make the marker visible at the current zoom level.
      if (latPercentage > MAX_CHASE_DISTANCE || lngPercentage > MAX_CHASE_DISTANCE) {
        console.log('[adjustMapForEdgeMarker] skipped — too far (latPct:', latPercentage.toFixed(3), 'lngPct:', lngPercentage.toFixed(3), ')');
        return;
      }

      // Apply a shift to bring edge markers more into view
      let newLat = latitude;
      let newLng = longitude;

      if (isAtTopEdge) {
        // Shift map up so the marker lands at 75% of the usable (non-header) area above center.
        // Computed precisely from markerLat so it works at any zoom level, including cases
        // where the marker is multiple viewport-lengths outside the visible area.
        const targetLatOffset = (latitudeDelta / 2) * (1 - 2 * headerFraction) * 0.75;
        newLat = markerLat - targetLatOffset;
      } else if (isAtBottomEdge) {
        // Marker is behind the carousel — shift map down so the marker lands at 75% of
        // the usable (non-carousel) area below center. Computed precisely from markerLat
        // rather than a fixed percentage of latitudeDelta, so it works at any zoom level.
        newLat = markerLat + (latitudeDelta / 2) * (1 - 2 * carouselFraction) * 0.75;
      } else if (latPercentage > 1 - EDGE_THRESHOLD) {
        newLat = latitude - latitudeDelta * 0.1;
      }

      if (lngPercentage > 1 - EDGE_THRESHOLD) {
        // Shift map horizontally so the marker lands at 75% of the usable width from center.
        const targetLngOffset = (longitudeDelta / 2) * (1 - EDGE_THRESHOLD) * 0.75;
        newLng = markerLng - Math.sign(lngOffset) * targetLngOffset;
      }

      // Apply the subtle adjustment
      // Skip if another animation is in progress to prevent IllegalStateException
      if (
        mapRef.current &&
        isMountedRef.current &&
        !isAnimatingRef.current &&
        (newLat !== latitude || newLng !== longitude)
      ) {
        isAdjustingRef.current = true;
        isAnimatingRef.current = true;

        const newRegion = {
          latitude: newLat,
          longitude: newLng,
          latitudeDelta,
          longitudeDelta,
        };

        // Recalculate visible events IMMEDIATELY with the new region to prevent carousel flicker
        // This ensures the carousel only shows events that will be visible after the adjustment
        // Pass eventId to ensure carousel zone exclusion is applied
        handleRegionChangeGenericRef.current(newLat, newLng, latitudeDelta, longitudeDelta, eventId);

        (mapRef.current as any).animateToRegion(newRegion, 200); // Quick 200ms animation

        // Reset flags after animation completes
        const timer = setTimeout(() => {
          if (isMountedRef.current) {
            isAdjustingRef.current = false;
            isAnimatingRef.current = false;

            // Block recalculations after adjustment to keep carousel stable
            justAdjustedMapRef.current = true;
            const adjustedTimer = setTimeout(() => {
              if (isMountedRef.current) {
                justAdjustedMapRef.current = false;
              }
            }, 1200); // Block for 1200ms to prevent flickering when map settles
            miscTimersRef.current.push(adjustedTimer);
          }
        }, 400); // 200ms animation + 200ms buffer
        miscTimersRef.current.push(timer);
      }
    },
    [events.byId, venues.byId, EDGE_THRESHOLD, CAROUSEL_ZONE_HEIGHT, userLocation],
  );

  // Watch for selected event changes and adjust if at edge
  useEffect(() => {
    if (!selectedEventId) return;

    console.log('[selectedEventId useEffect] changed to:', selectedEventId,
      'initialAnimComplete:', initialAnimationCompleteRef.current,
      'isAdjusting:', isAdjustingRef.current,
      'lastAdjusted:', lastAdjustedEventIdRef.current,
      'isUserSwiping:', isUserSwipingRef?.current,
    );

    // Don't adjust during initial animation to user location
    // This prevents conflicts with the initial 1s animation from MapScreen
    if (!initialAnimationCompleteRef.current) {
      return;
    }

    // Skip if we're currently adjusting the map
    if (isAdjustingRef.current) {
      return;
    }

    // Only skip adjustment if this is the same event we just adjusted
    if (lastAdjustedEventIdRef.current === selectedEventId) {
      return;
    }

    // Clear any pending adjustment
    if (adjustmentTimerRef.current) {
      clearTimeout(adjustmentTimerRef.current);
    }

    // If user is actively swiping, queue the adjustment for later
    if (isUserSwipingRef?.current) {
      // Clear any existing swipe check interval AND its cleanup timer
      if (swipeCheckIntervalRef.current) {
        clearInterval(swipeCheckIntervalRef.current);
      }
      if (swipeCheckCleanupTimerRef.current) {
        clearTimeout(swipeCheckCleanupTimerRef.current);
      }

      // Poll until swiping stops, then adjust
      swipeCheckIntervalRef.current = setInterval(() => {
        if (!isMountedRef.current) {
          if (swipeCheckIntervalRef.current) {
            clearInterval(swipeCheckIntervalRef.current);
            swipeCheckIntervalRef.current = null;
          }
          if (swipeCheckCleanupTimerRef.current) {
            clearTimeout(swipeCheckCleanupTimerRef.current);
            swipeCheckCleanupTimerRef.current = null;
          }
          return;
        }
        if (!isUserSwipingRef?.current) {
          if (swipeCheckIntervalRef.current) {
            clearInterval(swipeCheckIntervalRef.current);
            swipeCheckIntervalRef.current = null;
          }
          if (swipeCheckCleanupTimerRef.current) {
            clearTimeout(swipeCheckCleanupTimerRef.current);
            swipeCheckCleanupTimerRef.current = null;
          }
          // Only adjust if the event is still in the current carousel — if the user
          // panned to a different area, the carousel has changed and this is stale.
          if (!visibleEventsRef.current.includes(selectedEventId)) {
            return;
          }
          lastAdjustedEventIdRef.current = selectedEventId;
          adjustMapForEdgeMarker(selectedEventId);
        }
      }, 100);

      // Cleanup: clear interval after 2 seconds max
      swipeCheckCleanupTimerRef.current = setTimeout(() => {
        if (swipeCheckIntervalRef.current) {
          clearInterval(swipeCheckIntervalRef.current);
          swipeCheckIntervalRef.current = null;
        }
        swipeCheckCleanupTimerRef.current = null;
      }, 2000);
      return;
    }

    // Debounce to wait for carousel to settle (300ms)
    adjustmentTimerRef.current = setTimeout(() => {
      if (!isMountedRef.current) return;

      // Double-check user isn't swiping before adjusting
      if (isUserSwipingRef?.current) {
        return;
      }

      lastAdjustedEventIdRef.current = selectedEventId;
      adjustMapForEdgeMarker(selectedEventId);
    }, 300);
  }, [selectedEventId, adjustMapForEdgeMarker, isUserSwipingRef]);

  return adjustMapForEdgeMarker;
}
