import { useRef } from 'react';
import { MapPoint } from './useMapPoints';

type VisibleEventsRefs = {
  filteredEventIdsRef: React.MutableRefObject<number[] | undefined>;
  clusterEventIdsRef: React.MutableRefObject<number[]>;
  superClusterRef: React.MutableRefObject<any>;
  isAdjustingRef: React.MutableRefObject<boolean>;
  isMarkerPressRef: React.MutableRefObject<boolean>;
  isAnimatingRef: React.MutableRefObject<boolean>;
  isClusterExpandingRef: React.MutableRefObject<boolean>;
  swipeCheckIntervalRef: React.MutableRefObject<NodeJS.Timeout | null>;
  swipeCheckCleanupTimerRef: React.MutableRefObject<NodeJS.Timeout | null>;
  isMountedRef: React.MutableRefObject<boolean>;
  regionChangeTimerRef: React.MutableRefObject<NodeJS.Timeout | null>;
  justOpenedCarouselRef: React.MutableRefObject<boolean>;
  justAdjustedMapRef: React.MutableRefObject<boolean>;
  initialAnimationCompleteRef: React.MutableRefObject<boolean>;
  lastAdjustedEventIdRef: React.MutableRefObject<number | null>;
  currentRegionRef: React.MutableRefObject<any>;
  previousRegionRef: React.MutableRefObject<any>;
  miscTimersRef: React.MutableRefObject<NodeJS.Timeout[]>;
};

type UseVisibleEventsParams = {
  events: any;
  venues: any;
  points: MapPoint[];
  visibleEvents: number[];
  selectedEventId: number | null;
  userLocation: { latitude: number; longitude: number } | null;
  CAROUSEL_ZONE_HEIGHT: number;
  HEADER_ZONE_HEIGHT: number;
  SCREEN_HEIGHT: number;
  setVisibleEvents: (events: number[]) => void;
  setSelectedEventId: (id: number | null) => void;
  setSelectedVenueId: (id: number | null) => void;
  setShowEvents: (show: boolean) => void;
  refs: VisibleEventsRefs;
  // DEBUG ref kept here since it's read in handleRegionChange
  clusterRenderCountRef: React.MutableRefObject<number>;
  lastRegionChangeTimeRef: React.MutableRefObject<number>;
};

export function useVisibleEvents({
  events,
  venues,
  points,
  visibleEvents,
  selectedEventId,
  userLocation,
  CAROUSEL_ZONE_HEIGHT,
  HEADER_ZONE_HEIGHT,
  SCREEN_HEIGHT,
  setVisibleEvents,
  setSelectedEventId,
  setSelectedVenueId,
  setShowEvents,
  refs,
  clusterRenderCountRef,
  lastRegionChangeTimeRef,
}: UseVisibleEventsParams) {
  const {
    filteredEventIdsRef,
    clusterEventIdsRef,
    superClusterRef,
    isAdjustingRef,
    isMarkerPressRef,
    isAnimatingRef,
    isClusterExpandingRef,
    swipeCheckIntervalRef,
    swipeCheckCleanupTimerRef,
    isMountedRef,
    regionChangeTimerRef,
    justOpenedCarouselRef,
    justAdjustedMapRef,
    initialAnimationCompleteRef,
    lastAdjustedEventIdRef,
    currentRegionRef,
    previousRegionRef,
    miscTimersRef,
  } = refs;

  const handleRegionChangeGeneric = (
    latitude,
    longitude,
    latitudeDelta,
    longitudeDelta,
    overrideSelectedEventId?: number | null,
  ) => {
    // Calculate visible area
    // Only exclude markers behind the carousel if carousel is actually visible

    // Full screen bounds
    const latMin = latitude - latitudeDelta / 2; // Bottom of visible screen
    const latMax = latitude + latitudeDelta / 2; // Top of visible screen
    const lngMin = longitude - longitudeDelta / 2;
    const lngMax = longitude + longitudeDelta / 2;

    // Calculate effective min latitude based on carousel visibility
    let effectiveLatMin = latMin;

    // Use override if provided (for cases where state hasn't updated yet), otherwise use current selectedEventId
    const effectiveSelectedEventId = overrideSelectedEventId !== undefined ? overrideSelectedEventId : selectedEventId;

    // Exclude bottom area (carousel zone) if:
    // 1. Carousel is visible (selectedEventId exists), OR
    // 2. A marker press is in progress (carousel is about to open)
    // This prevents markers behind the carousel from being included in visible events
    // Use explicit null/undefined check to handle eventId = 0
    const shouldExcludeCarouselZone =
      (effectiveSelectedEventId !== null && effectiveSelectedEventId !== undefined) || isMarkerPressRef.current;

    if (shouldExcludeCarouselZone) {
      const carouselScreenPercentage = CAROUSEL_ZONE_HEIGHT / SCREEN_HEIGHT;
      const carouselLatRange = latitudeDelta * carouselScreenPercentage;
      effectiveLatMin = latMin + carouselLatRange;
    }

    // Always exclude the top area (header zone) — the header is always present and overlays
    // the top portion of the map. Markers behind it are not visible to the user and should
    // not enter the carousel.
    const headerScreenPercentage = HEADER_ZONE_HEIGHT / SCREEN_HEIGHT;
    const headerLatRange = latitudeDelta * headerScreenPercentage;
    const effectiveLatMax = latMax - headerLatRange;

    // Always use the category-filtered event pool so that:
    // 1. Visible-event calculation only considers category-matching events
    // 2. Distance-sorting picks from the right set (no cross-category noise)
    // filteredEventIdsRef is kept in sync on every render so it's always current.
    const eventPool =
      filteredEventIdsRef.current != null && filteredEventIdsRef.current.length > 0
        ? filteredEventIdsRef.current
        : events.ids;

    // Determine which events have a visible marker (cluster or individual) on screen.
    // Using superClusterRef.getClusters() is the correct approach: a venue's raw coordinate
    // can be inside the viewport bbox while its rendered cluster centroid is off-screen,
    // causing carousel items whose marker the user cannot see (EVP-12453 follow-up).
    // Fallback to raw bbox check when supercluster isn't ready yet.

    // Helper: extract eventId from a supercluster GeoJSON feature (leaf or point)
    const extractEventIdFromFeature = (feature: any): number | null => {
      const ident = feature.properties?.identifier;
      if (ident && typeof ident === 'string') {
        const m = ident.match(/event-(\d+)/);
        if (m) return Number(m[1]);
      }
      if (feature.properties?.eventId) return Number(feature.properties.eventId);
      if (feature.geometry?.coordinates) {
        const [lng, lat] = feature.geometry.coordinates;
        const match = points.find(
          (p) =>
            Math.abs(p.coordinates.latitude - lat) < 0.0001 &&
            Math.abs(p.coordinates.longitude - lng) < 0.0001,
        );
        if (match) return match.eventId;
      }
      return null;
    };

    // Bbox fallback (used when supercluster isn't populated yet)
    const bboxVisibleIds = (): number[] => {
      const coordsByEventId = new Map<number, { latitude: number; longitude: number }[]>();
      for (const point of (points ?? [])) {
        const list = coordsByEventId.get(point.eventId) ?? [];
        list.push(point.coordinates);
        coordsByEventId.set(point.eventId, list);
      }
      return eventPool.filter((eventId: number) => {
        const coords = coordsByEventId.get(eventId);
        if (!coords || coords.length === 0) return false;
        return coords.some((c) =>
          c.latitude >= effectiveLatMin &&
          c.latitude <= effectiveLatMax &&
          c.longitude >= lngMin &&
          c.longitude <= lngMax,
        );
      });
    };

    let visibleEventIds: number[];
    const sc = superClusterRef?.current;
    if (sc && isFinite(latitudeDelta) && latitudeDelta > 0) {
      try {
        const zoom = Math.round(Math.log2(360 / latitudeDelta));
        const bbox: [number, number, number, number] = [lngMin, effectiveLatMin, lngMax, effectiveLatMax];
        const features: any[] = sc.getClusters(bbox, zoom) || [];
        const onScreenIds = new Set<number>();
        for (const feature of features) {
          if (feature.properties?.cluster) {
            const leaves: any[] = sc.getLeaves(feature.properties.cluster_id, Infinity) || [];
            for (const leaf of leaves) {
              const eid = extractEventIdFromFeature(leaf);
              if (eid != null) onScreenIds.add(eid);
            }
          } else {
            const eid = extractEventIdFromFeature(feature);
            if (eid != null) onScreenIds.add(eid);
          }
        }
        visibleEventIds = eventPool.filter((id: number) => onScreenIds.has(id));
      } catch (_e) {
        visibleEventIds = bboxVisibleIds();
      }
    } else {
      visibleEventIds = bboxVisibleIds();
    }

    console.log(
      '[handleRegionChangeGeneric]',
      'pool:', eventPool.length,
      'viewport:', visibleEventIds.length,
      'clusterIds:', clusterEventIdsRef.current.length,
      'effectiveLatMin:', effectiveLatMin.toFixed(4),
      'latMin:', latMin.toFixed(4),
      'latMax:', latMax.toFixed(4),
      'lngMin:', lngMin.toFixed(4),
      'lngMax:', lngMax.toFixed(4),
    );

    if (clusterEventIdsRef.current.length > 0) {
      const paddedFactor = 1.5;
      for (const eventId of clusterEventIdsRef.current) {
        if (visibleEventIds.includes(eventId)) continue;
        const ev = events.byId[eventId];
        const vId = ev?.venueIds?.[0] ?? ev?.venueId;
        const v = vId ? venues.byId[vId] : null;
        if (!v || v.latitude == null || v.longitude == null) continue;
        const vLat = Number(v.latitude);
        const vLng = Number(v.longitude);
        if (
          vLat >= effectiveLatMin &&
          vLat <= latitude + latitudeDelta * paddedFactor &&
          vLng >= longitude - longitudeDelta * paddedFactor &&
          vLng <= longitude + longitudeDelta * paddedFactor
        ) {
          visibleEventIds.push(eventId);
        }
      }
      if (overrideSelectedEventId === undefined && !isAdjustingRef.current && !isMarkerPressRef.current) {
        clusterEventIdsRef.current = [];
      }
    }

    const visibleSet = new Set(visibleEventIds);
    const stillVisible = visibleEvents.filter((id) => visibleSet.has(id));
    const newVisible = [...visibleSet].filter((id) => !stillVisible.includes(id));

    // If the carousel shifted to a completely different area (no overlap with previous events),
    // cancel any queued swipe-check adjustment — it was for the old area and is now stale.
    if (stillVisible.length === 0 && visibleEvents.length > 0 && swipeCheckIntervalRef.current) {
      clearInterval(swipeCheckIntervalRef.current);
      swipeCheckIntervalRef.current = null;
      if (swipeCheckCleanupTimerRef.current) {
        clearTimeout(swipeCheckCleanupTimerRef.current);
        swipeCheckCleanupTimerRef.current = null;
      }
    }


    // If no visible events found, clear them (unless we're in the middle of a map adjustment, marker press, or animation)
    if (visibleEventIds.length === 0) {
      // Keep previous events during adjustments, marker presses, and map animations.
      // Supercluster can transiently return 0 results mid-animation — clearing here causes a flash.
      if (isAdjustingRef.current || isMarkerPressRef.current || isAnimatingRef.current) {
        return;
      }
      setVisibleEvents([]);
      clusterEventIdsRef.current = [];
      if (effectiveSelectedEventId) {
        setSelectedEventId(null);
        setSelectedVenueId(null);
        setShowEvents(false);
      }
      return;
    }

    // IMPORTANT: Maintain stable order to prevent carousel desync
    // Strategy:
    // 1. Keep existing events in their current order (stillVisible)
    // 2. Only sort new events and append them
    // 3. This ensures carousel index stays consistent with selectedEventId

    let finalVisible: number[];

    if (newVisible.length === 0) {
      // No new events, just keep existing order
      finalVisible = stillVisible;
    } else {
      // Sort only the new events by location (use first venue for sorting)
      const sortedNewEvents = newVisible.sort((a, b) => {
        const eventA = events.byId[a];
        const eventB = events.byId[b];

        // Get first venue for each event
        const venueIdA = eventA?.venueIds?.[0] ?? eventA?.venueId;
        const venueIdB = eventB?.venueIds?.[0] ?? eventB?.venueId;
        const venueA = venueIdA ? venues.byId[venueIdA] : null;
        const venueB = venueIdB ? venues.byId[venueIdB] : null;

        const latA = venueA ? Number(venueA.latitude) : 0;
        const lngA = venueA ? Number(venueA.longitude) : 0;
        const latB = venueB ? Number(venueB.latitude) : 0;
        const lngB = venueB ? Number(venueB.longitude) : 0;

        // Sort by latitude first
        if (Math.abs(latA - latB) > 0.0001) {
          return latA - latB;
        }

        // Then by longitude
        if (Math.abs(lngA - lngB) > 0.0001) {
          return lngA - lngB;
        }

        // If same coordinates, maintain order by event ID
        return a - b;
      });

      // Keep existing events in their order, append new ones
      finalVisible = [...stillVisible, ...sortedNewEvents];
    }

    // Only clear selection if the selected event is truly not visible
    // Don't clear during:
    // 1. Map adjustments (edge marker centering)
    // 2. Marker press (user just tapped a marker)
    // 3. Animation in progress (map is moving)
    const shouldClearSelection =
      !isAdjustingRef.current &&
      !isMarkerPressRef.current &&
      !isAnimatingRef.current &&
      !isClusterExpandingRef.current &&
      finalVisible.length > 0 &&
      effectiveSelectedEventId &&
      !finalVisible.includes(effectiveSelectedEventId);

    // Limit the number of events in crowded areas to prevent carousel flickering
    // When there are too many events (large clusters), show only the closest ones to the selected event
    // Reduced to 40 for smoother carousel performance and less flickering
    const MAX_CAROUSEL_EVENTS = 40;
    let limitedVisible = finalVisible;

    if (finalVisible.length > MAX_CAROUSEL_EVENTS && effectiveSelectedEventId) {
      // Find the selected event's venue to calculate distances (use first venue)
      const selectedEvent = events.byId[effectiveSelectedEventId];
      const selectedVenueId = selectedEvent?.venueIds?.[0] ?? selectedEvent?.venueId;
      const selectedVenue = selectedVenueId ? venues.byId[selectedVenueId] : null;

      if (selectedVenue && selectedVenue.latitude != null && selectedVenue.longitude != null) {
        const selectedLat = Number(selectedVenue.latitude);
        const selectedLng = Number(selectedVenue.longitude);

        // Sort events by distance to selected event (find minimum distance across all venues)
        const eventsWithDistance = finalVisible.map((eventId) => {
          const event = events.byId[eventId];
          const eventVenueIds = event?.venueIds?.length > 0 ? event.venueIds : event?.venueId ? [event.venueId] : [];

          if (eventVenueIds.length === 0) {
            return { eventId, distance: Infinity };
          }

          // Find the minimum distance across all venues for this event
          let minDistance = Infinity;
          for (const venueId of eventVenueIds) {
            const venue = venues.byId[venueId];
            if (!venue || venue.latitude == null || venue.longitude == null) continue;

            const lat = Number(venue.latitude);
            const lng = Number(venue.longitude);
            const distance = Math.sqrt(Math.pow(lat - selectedLat, 2) + Math.pow(lng - selectedLng, 2));
            if (distance < minDistance) {
              minDistance = distance;
            }
          }

          return { eventId, distance: minDistance };
        });

        // Sort by distance and take the closest MAX_CAROUSEL_EVENTS
        eventsWithDistance.sort((a, b) => a.distance - b.distance);
        limitedVisible = eventsWithDistance.slice(0, MAX_CAROUSEL_EVENTS).map((item) => item.eventId);
      }
    }

    if (shouldClearSelection) {
      setSelectedEventId(null);
      setSelectedVenueId(null);
      setShowEvents(false);
      // Clear cluster events since selection is being cleared
      clusterEventIdsRef.current = [];
      setVisibleEvents(limitedVisible);
      return;
    }

    // Only update visible events if the array has actually changed OR if we have an override (marker press/carousel open)
    // This prevents unnecessary re-renders when moving the map, but allows updates when selection changes
    const hasChanged =
      limitedVisible.length !== visibleEvents.length ||
      limitedVisible.some((id, index) => id !== visibleEvents[index]);

    // Always update if we have an overrideSelectedEventId (marker just pressed/carousel just opened)
    const forceUpdate = overrideSelectedEventId !== undefined;

    if (hasChanged || forceUpdate) {
      setVisibleEvents(limitedVisible);
    }
  };

  const handleRegionChange = (region) => {
    const { latitude, longitude, latitudeDelta, longitudeDelta } = region;
    const previousRegion = previousRegionRef.current;
    currentRegionRef.current = region;
    previousRegionRef.current = region;

    clusterRenderCountRef.current = 0;
    lastRegionChangeTimeRef.current = Date.now();

    // Don't calculate visible events until user location is available
    // This prevents carousel from appearing before zooming to user location
    if (!userLocation) {
      return;
    }

    // Mark initial animation as complete after first region change with user location
    // This prevents edge marker adjustments from interfering with the initial zoom animation
    if (!initialAnimationCompleteRef.current) {
      // Wait a bit longer on first load to ensure animation completes
      const timer = setTimeout(() => {
        if (isMountedRef.current) {
          initialAnimationCompleteRef.current = true;
        }
      }, 1500); // Wait 1.5s to ensure initial 1s animation from MapScreen completes
      miscTimersRef.current.push(timer);
    }

    // Reset the last adjusted event when map region changes (but not during adjustment)
    // This allows re-adjustment if the user pans and the same event becomes an edge marker again
    if (!isAdjustingRef.current) {
      lastAdjustedEventIdRef.current = null;
    }

    // Skip debounced visible-events update during marker press:
    // The openCarouselTimer in onMarkerPress calls handleRegionChangeGeneric at the right moment
    // (after the animation) with the correct selectedEventId override.
    // Allowing a concurrent debounce here causes a race where visible events update with the
    // stale selectedEventId, creating an intermediate mis-matched render that flickers the carousel.
    if (isMarkerPressRef.current) {
      return;
    }

    if (justOpenedCarouselRef.current) {
      return;
    }

    if (justAdjustedMapRef.current) {
      return;
    }

    // Skip recalculation only when zoom change is negligible.
    // Edge-marker micro-adjustments are already covered by justAdjustedMapRef above.
    // Skipping on position changes (the old positionChangePercent guard) was too aggressive:
    // it prevented the carousel from updating when the user panned to reveal new events.
    if (visibleEvents && visibleEvents.length > 0 && previousRegion) {
      const deltaChange = Math.abs(latitudeDelta - previousRegion.latitudeDelta);
      const deltaChangePercent = deltaChange / previousRegion.latitudeDelta;

      if (deltaChangePercent < 0.05) {
        const latChange = Math.abs(latitude - previousRegion.latitude);
        const lngChange = Math.abs(longitude - previousRegion.longitude);
        const positionChangePercent = Math.max(latChange / latitudeDelta, lngChange / longitudeDelta);
        if (positionChangePercent < 0.01) {
          return;
        }
      }
    }

    // Clear any pending region change
    if (regionChangeTimerRef.current) {
      clearTimeout(regionChangeTimerRef.current);
    }

    // Debounce to avoid too many updates - reduced to 50ms for faster response.
    // Guard inside the callback too: a debounce queued just before a marker press
    // can fire during the justOpened / justAdjusted window with stale coordinates.
    regionChangeTimerRef.current = setTimeout(() => {
      if (
        isMountedRef.current &&
        !justOpenedCarouselRef.current &&
        !justAdjustedMapRef.current &&
        !isMarkerPressRef.current
      ) {
        handleRegionChangeGeneric(latitude, longitude, latitudeDelta, longitudeDelta);
      }
    }, 50);
  };

  return { handleRegionChangeGeneric, handleRegionChange };
}
