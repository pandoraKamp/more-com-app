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
  superClusterRef?: React.RefObject<any>;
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
  superClusterRef,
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
  } = refs;

  // Store handleRegionChangeGeneric in a ref to avoid stale closures across useCallback boundaries
  const handleRegionChangeGenericRef = useRef(handleRegionChangeGeneric);
  handleRegionChangeGenericRef.current = handleRegionChangeGeneric;

  // Check if marker is at the edge of visible screen and adjust slightly
  const adjustMapForEdgeMarker = useCallback(
    (eventId: number) => {
      if (!mapRef || typeof mapRef === 'function') return;

      // Prevent cascading adjustments: if we just adjusted the map, wait for the cooldown
      // to expire before firing again. justAdjustedMapRef resets after 1200ms.
      if (justAdjustedMapRef.current) {
        return;
      }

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

      // Must match paddedFactor in handleRegionChangeGeneric (1.5) so cluster-leaf events
      // added to the carousel can always be chased by the adjustment (EVP-12418).
      const MAX_CHASE_DISTANCE = 1.5;
      const hFrac = HEADER_ZONE_HEIGHT / SCREEN_HEIGHT;
      const cFrac = CAROUSEL_ZONE_HEIGHT / SCREEN_HEIGHT;

      // Returns true if a lat/lng position is comfortably accessible (visible, not behind or
      // near any overlay). Uses >= for the carousel boundary so a cluster centroid sitting
      // exactly at effectiveLatMin (carousel top) is treated as inaccessible — a small upward
      // pan makes it fully visible above the carousel card.
      const isPositionAccessible = (lat: number, lng: number): boolean => {
        const latOff = lat - latitude;
        const lngOff = lng - longitude;
        const latPct = Math.abs(latOff) / (latitudeDelta / 2);
        const lngPct = Math.abs(lngOff) / (longitudeDelta / 2);
        if (latOff > 0 && latPct > 1 - EDGE_THRESHOLD - hFrac) return false; // near/behind header
        if (latOff < 0 && latPct >= 1 - 2 * cFrac) return false;             // at/behind carousel
        if (lngPct > 1 - EDGE_THRESHOLD) return false;                        // near/beyond horizontal edge
        return true;
      };

      // --- Step 1: resolve the rendered marker position via supercluster ---
      // For events inside a cluster the visible marker is the cluster centroid, not the raw
      // venue coordinate. Checking raw venue coords causes false-positive adjustments when
      // all venues of a multi-venue event are clustered together and the cluster IS on screen.
      let markerLat: number | null = null;
      let markerLng: number | null = null;

      const sc = superClusterRef?.current;
      if (sc && isFinite(latitudeDelta) && latitudeDelta > 0) {
        try {
          const zoom = Math.round(Math.log2(360 / latitudeDelta));
          // Expand bbox by MAX_CHASE_DISTANCE so markers just outside the viewport are found.
          const expandedBbox: [number, number, number, number] = [
            longitude - (longitudeDelta / 2) * MAX_CHASE_DISTANCE,
            latitude - (latitudeDelta / 2) * MAX_CHASE_DISTANCE,
            longitude + (longitudeDelta / 2) * MAX_CHASE_DISTANCE,
            latitude + (latitudeDelta / 2) * MAX_CHASE_DISTANCE,
          ];
          const features: any[] = sc.getClusters(expandedBbox, zoom) || [];

          const extractEid = (f: any): number | null => {
            const ident = f.properties?.identifier || f.identifier;
            if (typeof ident === 'string') {
              const m = ident.match(/event-(\d+)/);
              if (m) return Number(m[1]);
            }
            return f.properties?.eventId ? Number(f.properties.eventId) : null;
          };

          // Collect all rendered cluster/point positions that contain this event.
          const matchingPositions: Array<{ lat: number; lng: number }> = [];
          for (const feature of features) {
            let contains = false;
            if (feature.properties?.cluster) {
              const leaves: any[] = sc.getLeaves(feature.properties.cluster_id, Infinity) || [];
              contains = leaves.some((leaf: any) => extractEid(leaf) === eventId);
            } else {
              contains = extractEid(feature) === eventId;
            }
            if (contains) {
              matchingPositions.push({
                lat: feature.geometry.coordinates[1],
                lng: feature.geometry.coordinates[0],
              });
            }
          }

          if (matchingPositions.length > 0) {
            // If ANY rendered marker for this event is already accessible, skip adjustment.
            if (matchingPositions.some((p) => isPositionAccessible(p.lat, p.lng))) {
              return;
            }

            // Otherwise pick the marker with the highest edge score within MAX_CHASE_DISTANCE.
            let bestScore = 0;
            for (const p of matchingPositions) {
              const latPct = Math.abs(p.lat - latitude) / (latitudeDelta / 2);
              const lngPct = Math.abs(p.lng - longitude) / (longitudeDelta / 2);
              const score = Math.max(latPct, lngPct);
              if (score <= MAX_CHASE_DISTANCE && score > bestScore) {
                bestScore = score;
                markerLat = p.lat;
                markerLng = p.lng;
              }
            }
            // All matching markers are beyond MAX_CHASE_DISTANCE — don't chase.
            if (markerLat === null) return;
          }
          // matchingPositions empty → fall through to venue-coordinate fallback below.
        } catch (_) {}
      }

      // --- Step 2: venue-coordinate fallback (no supercluster or event not in getClusters) ---
      if (markerLat === null || markerLng === null) {
        // For multi-venue events, resolve to the venue that is most "outside" the visible area
        // (highest edge score within MAX_CHASE_DISTANCE).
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

        // If the resolved venue is accessible, skip adjustment.
        if (isPositionAccessible(Number(venue.latitude), Number(venue.longitude))) return;

        markerLat = Number(venue.latitude);
        markerLng = Number(venue.longitude);
      }

      // --- Step 3: compute adjustment ---
      const latOffset = markerLat - latitude;
      const lngOffset = markerLng - longitude;
      const latPercentage = Math.abs(latOffset) / (latitudeDelta / 2);
      const lngPercentage = Math.abs(lngOffset) / (longitudeDelta / 2);

      const headerFraction = hFrac;
      const topEdgeThreshold = 1 - EDGE_THRESHOLD - headerFraction;
      const isAtTopEdge = latOffset > 0 && latPercentage > topEdgeThreshold;
      const carouselFraction = cFrac;
      const isAtBottomEdge = latOffset < 0 && latPercentage > 1 - 2 * carouselFraction;
      const isAtEdge =
        isAtTopEdge || isAtBottomEdge || latPercentage > 1 - EDGE_THRESHOLD || lngPercentage > 1 - EDGE_THRESHOLD;

      console.log(
        '[adjustMapForEdgeMarker] eventId:', eventId,
        'markerLat:', markerLat.toFixed(4),
        'markerLng:', markerLng.toFixed(4),
        'latPct:', latPercentage.toFixed(3),
        'lngPct:', lngPercentage.toFixed(3),
        'latOffset:', latOffset.toFixed(4),
        'isAtTopEdge:', isAtTopEdge,
        'isAtBottomEdge:', isAtBottomEdge,
        'isAtEdge:', isAtEdge,
        'topEdgeThreshold:', topEdgeThreshold.toFixed(3),
        'carouselThreshold:', (1 - 2 * carouselFraction).toFixed(3),
      );

      if (!isAtEdge) return;

      if (latPercentage > MAX_CHASE_DISTANCE || lngPercentage > MAX_CHASE_DISTANCE) {
        return;
      }

      let newLat = latitude;
      let newLng = longitude;

      if (isAtTopEdge) {
        const targetLatOffset = (latitudeDelta / 2) * (1 - 2 * headerFraction) * 0.75;
        newLat = markerLat - targetLatOffset;
      } else if (isAtBottomEdge) {
        newLat = markerLat + (latitudeDelta / 2) * (1 - 2 * carouselFraction) * 0.75;
      } else if (latPercentage > 1 - EDGE_THRESHOLD) {
        newLat = latitude - latitudeDelta * 0.1;
      }

      if (lngPercentage > 1 - EDGE_THRESHOLD) {
        const targetLngOffset = (longitudeDelta / 2) * (1 - EDGE_THRESHOLD) * 0.75;
        newLng = markerLng - Math.sign(lngOffset) * targetLngOffset;
      }

      if (
        mapRef.current &&
        isMountedRef.current &&
        !isAnimatingRef.current &&
        // Skip if the required pan is negligible (< 1% of the half-delta in each axis).
        // This prevents near-zero animations that still trigger region-change callbacks
        // and reset carousel state without any visible benefit.
        (Math.abs(newLat - latitude) > latitudeDelta * 0.01 || Math.abs(newLng - longitude) > longitudeDelta * 0.01)
      ) {
        isAdjustingRef.current = true;
        isAnimatingRef.current = true;

        const newRegion = { latitude: newLat, longitude: newLng, latitudeDelta, longitudeDelta };

        handleRegionChangeGenericRef.current(newLat, newLng, latitudeDelta, longitudeDelta, eventId);

        (mapRef.current as any).animateToRegion(newRegion, 200);

        const timer = setTimeout(() => {
          if (isMountedRef.current) {
            isAdjustingRef.current = false;
            isAnimatingRef.current = false;

            justAdjustedMapRef.current = true;
            const adjustedTimer = setTimeout(() => {
              if (isMountedRef.current) {
                justAdjustedMapRef.current = false;
              }
            }, 1200);
            miscTimersRef.current.push(adjustedTimer);
          }
        }, 400);
        miscTimersRef.current.push(timer);
      }
    },
    [events.byId, venues.byId, EDGE_THRESHOLD, CAROUSEL_ZONE_HEIGHT, userLocation],
  );

  // Watch for selected event changes and adjust if at edge
  useEffect(() => {
    if (!selectedEventId) return;

    // Don't adjust during initial animation to user location
    if (!initialAnimationCompleteRef.current) {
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
      if (swipeCheckIntervalRef.current) {
        clearInterval(swipeCheckIntervalRef.current);
      }
      if (swipeCheckCleanupTimerRef.current) {
        clearTimeout(swipeCheckCleanupTimerRef.current);
      }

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
          // Note: we intentionally do NOT check visibleEventsRef here.
          // Events near the top of the screen are excluded from visibleEvents by the
          // header-zone filter, so checking inclusion would incorrectly skip adjustment
          // for exactly the case we need to fix (EVP-12418).
          // adjustMapForEdgeMarker has its own MAX_CHASE_DISTANCE guard to skip stale events.
          lastAdjustedEventIdRef.current = selectedEventId;
          adjustMapForEdgeMarker(selectedEventId);
        }
      }, 100);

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
      if (isAdjustingRef.current) return;
      if (isUserSwipingRef?.current) return;

      lastAdjustedEventIdRef.current = selectedEventId;
      adjustMapForEdgeMarker(selectedEventId);
    }, 300);
  }, [selectedEventId, adjustMapForEdgeMarker, isUserSwipingRef]);

  return adjustMapForEdgeMarker;
}
