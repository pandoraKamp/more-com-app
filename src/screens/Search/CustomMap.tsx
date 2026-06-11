import React, { forwardRef, useCallback, useMemo, useRef, useEffect, useState } from 'react';
import { Platform, StyleSheet, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import MapView from 'react-native-map-clustering';
import { Marker } from 'react-native-maps';
import { useEventStore } from '@store';

import CustomUserMarker from '@screens/Search/CustomUserMarker';
import EventMarker from './EventMarker';
import ClusterMarker from './ClusterMarker';

import { GREECE_COORDS, TAG_TITLES } from '../../constants/search';
import { appleMapType, customMapStyle } from '../../constants/mapStyles';

type CustomMapProps = {
  userLocation: { latitude: number; longitude: number } | null;
  visibleEvents: number[];
  filteredEventIds?: number[];
  areaFilter?: (string | number)[];
  isHuaweiDevice: boolean;
  carouselRef?: React.RefObject<<T>(props: React.PropsWithChildren<T>) => JSX.Element>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  isUserSwipingRef?: React.MutableRefObject<boolean>;
  selectedEventId: number | null;
  setSelectedEventId: (id: number | null) => void;
  setVisibleEvents: (events: number[]) => void;
  setShowEvents: (show: boolean) => void;
  onMapReady?: () => void;
};

const CustomMap = forwardRef<MapView, CustomMapProps>((props, ref) => {
  const { bottom: bottomInset } = useSafeAreaInsets();
  const { venues, events } = useEventStore();
  const {
    userLocation,
    setVisibleEvents,
    setShowEvents,
    isHuaweiDevice,
    selectedEventId,
    setSelectedEventId,
    onMapReady,
    filteredEventIds,
    areaFilter,
  } = props;
  const superClusterRef = useRef(null);
  const currentRegionRef = useRef<any>(null);
  const regionChangeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const adjustmentTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastAdjustedEventIdRef = useRef<number | null>(null);
  const isAdjustingRef = useRef(false);
  const initialAnimationCompleteRef = useRef(false);
  const isMarkerPressRef = useRef(false);
  // Always-current snapshot of visibleEvents — used inside timer callbacks where the closure may be stale
  const visibleEventsRef = useRef<number[]>(props.visibleEvents);
  // Always-current snapshot of filteredEventIds — used in handleRegionChangeGeneric to limit
  // the event pool to category-filtered events when a marker press triggered the call.
  const filteredEventIdsRef = useRef<number[] | undefined>(filteredEventIds);
  const justPressedMarkerRef = useRef(false);
  const isMountedRef = useRef(true);
  const swipeCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const swipeCheckCleanupTimerRef = useRef<NodeJS.Timeout | null>(null);
  const miscTimersRef = useRef<NodeJS.Timeout[]>([]);
  const isAnimatingRef = useRef(false); // Prevents concurrent animateToRegion calls
  const isClusterExpandingRef = useRef(false); // Prevents selection clear during cluster expansion
  const clusterRenderCountRef = useRef(0); // DEBUG: Track cluster renders per region change
  const lastRegionChangeTimeRef = useRef(0); // DEBUG: Track when region last changed
  const justOpenedCarouselRef = useRef(false); // Prevents recalculation right after opening carousel
  const justAdjustedMapRef = useRef(false); // Prevents recalculation right after map adjustment
  const lastMarkerPressTimeRef = useRef(0); // Track last marker press time for debouncing
  const clusterEventIdsRef = useRef<number[]>([]); // Track events from pressed cluster to preserve them

  const SCREEN_HEIGHT = Dimensions.get('window').height;
  const [mapIsReallyReady, setMapIsReallyReady] = React.useState(false);
  const [mapKey, setMapKey] = useState(0);
  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);
  // Bumped after an area-filter animation settles so memoizedMarkers re-evaluates
  // with the updated currentRegionRef zoom, giving markers fresh keys that force
  // the native MapView to remount and redraw them.
  const [markerRefreshKey, setMarkerRefreshKey] = useState(0);

  // Force map re-render when screen regains focus after being in different stack
  // This fixes markers not appearing when returning from HomeScreen
  useFocusEffect(
    useCallback(() => {
      // Increment mapKey to force MapView remount
      setMapKey((prev) => prev + 1);
    }, []),
  );

  const handleMapReady = () => {
    // Wait one frame so the GL surface is actually mounted
    requestAnimationFrame(() => {
      if (isMountedRef.current) {
        setMapIsReallyReady(true);
      }
    });

    onMapReady?.();
  };

  // Carousel: height (110-120px) + bottom offset (40px) + actual safe area inset + small buffer (10px)
  const CAROUSEL_ZONE_HEIGHT = (Platform.OS === 'android' ? 120 : 110) + 40 + bottomInset + 10;
  // Header occupies top area:
  // - Safe area top (notch/dynamic island): varies by device
  // - Search header height: ~50-60px
  // Total: ~100-120px to be safe
  const HEADER_ZONE_HEIGHT = 120;
  // Consider a marker at edge if it's in the outer 20% of visible screen
  const EDGE_THRESHOLD = 0.2;

  const points = useMemo(() => {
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
    });
    return points;
  }, [filteredEventIds, events.ids, events.byId, venues.byId, areaFilter]);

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

    // Always use the category-filtered event pool so that:
    // 1. Visible-event calculation only considers category-matching events
    // 2. Distance-sorting picks from the right set (no cross-category noise)
    // filteredEventIdsRef is kept in sync on every render so it's always current.
    const eventPool =
      filteredEventIdsRef.current != null && filteredEventIdsRef.current.length > 0
        ? filteredEventIdsRef.current
        : events.ids;

    const visibleEventIds = eventPool.filter((eventId) => {
      const event = events.byId[eventId];
      // Ensure event exists and has venue data
      if (!event) return false;

      // Get all venue IDs for this event
      const eventVenueIds = event.venueIds?.length > 0 ? event.venueIds : event.venueId ? [event.venueId] : [];
      if (eventVenueIds.length === 0) return false;

      // Check if ANY of the event's venues are visible
      return eventVenueIds.some((venueId: number) => {
        const venue = venues.byId[venueId];
        if (!venue || venue.latitude == null || venue.longitude == null) return false;

        // Use effectiveLatMin (includes full screen if carousel hidden, excludes bottom if visible)
        return (
          venue.latitude >= effectiveLatMin &&
          venue.latitude <= latMax &&
          venue.longitude >= lngMin &&
          venue.longitude <= lngMax
        );
      });
    });

    // Include cluster events that are within 3× the current viewport.
    // The 3× padding preserves events slightly outside the viewport (e.g. hidden by the carousel
    // zone) while excluding events that are geographically far away from the cluster tap location.
    if (clusterEventIdsRef.current.length > 0) {
      const paddedFactor = 1.5; // 1.5× each direction = 3× total viewport span
      for (const eventId of clusterEventIdsRef.current) {
        if (visibleEventIds.includes(eventId)) continue;
        const ev = events.byId[eventId];
        const vId = ev?.venueIds?.[0] ?? ev?.venueId;
        const v = vId ? venues.byId[vId] : null;
        if (!v || v.latitude == null || v.longitude == null) continue;
        const vLat = Number(v.latitude);
        const vLng = Number(v.longitude);
        if (
          vLat >= latitude - latitudeDelta * paddedFactor &&
          vLat <= latitude + latitudeDelta * paddedFactor &&
          vLng >= longitude - longitudeDelta * paddedFactor &&
          vLng <= longitude + longitudeDelta * paddedFactor
        ) {
          visibleEventIds.push(eventId);
        }
      }
      // Clear after use in a settled state so stale cluster events don't leak into
      // future carousel updates when the user pans to a completely different region.
      if (overrideSelectedEventId === undefined && !isAdjustingRef.current && !isMarkerPressRef.current) {
        clusterEventIdsRef.current = [];
      }
    }

    const visibleSet = new Set(visibleEventIds);
    const stillVisible = props.visibleEvents.filter((id) => visibleSet.has(id));
    const newVisible = [...visibleSet].filter((id) => !stillVisible.includes(id));


    // If no visible events found, clear them (unless we're in the middle of a map adjustment or marker press)
    if (visibleEventIds.length === 0) {
      // Only keep previous events during brief map adjustments or marker presses to prevent flickering
      if (isAdjustingRef.current || isMarkerPressRef.current) {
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
      limitedVisible.length !== props.visibleEvents.length ||
      limitedVisible.some((id, index) => id !== props.visibleEvents[index]);

    // Always update if we have an overrideSelectedEventId (marker just pressed/carousel just opened)
    const forceUpdate = overrideSelectedEventId !== undefined;

    if (hasChanged || forceUpdate) {
      setVisibleEvents(limitedVisible);
    }
  };

  const previousRegionRef = useRef<any>(null);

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
    if (props.visibleEvents && props.visibleEvents.length > 0 && previousRegion) {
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

    // Debounce to avoid too many updates - reduced to 50ms for faster response
    regionChangeTimerRef.current = setTimeout(() => {
      if (isMountedRef.current) {
        handleRegionChangeGeneric(latitude, longitude, latitudeDelta, longitudeDelta);
      }
    }, 50);
  };

  // Check if marker is at the edge of visible screen and adjust slightly
  const adjustMapForEdgeMarker = useCallback(
    (eventId: number) => {
      if (!ref || typeof ref === 'function') return;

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

      // For multi-venue events, pick the venue closest to the current map center.
      // venueIds[0] may be a far-away venue while a nearer venue is the one actually
      // visible in the viewport — using the wrong one causes huge latPct values and
      // either a disorienting animation or a skipped adjustment.
      let resolvedVenueId = fallbackVenueId;
      if (event?.venueIds && event.venueIds.length > 1) {
        let minDist = Infinity;
        for (const vId of event.venueIds) {
          const v = venues.byId[vId];
          if (!v || v.latitude == null || v.longitude == null) continue;
          const dist = Math.abs(Number(v.latitude) - latitude) + Math.abs(Number(v.longitude) - longitude);
          if (dist < minDist) {
            minDist = dist;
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
      const headerFraction = HEADER_ZONE_HEIGHT / SCREEN_HEIGHT;
      const topEdgeThreshold = 1 - EDGE_THRESHOLD - headerFraction;
      const isAtTopEdge = latOffset > 0 && latPercentage > topEdgeThreshold;
      const isAtEdge = isAtTopEdge || latPercentage > 1 - EDGE_THRESHOLD || lngPercentage > 1 - EDGE_THRESHOLD;

      if (!isAtEdge) {
        // Marker is comfortably visible, no adjustment needed
        return;
      }

      // Don't chase events that are far outside the viewport — they're likely stale
      // cluster leaf events that span a wide geographic area. Animating to them would
      // be disorienting and would not make the marker visible at the current zoom level.
      const MAX_CHASE_DISTANCE = 3.0;
      if (latPercentage > MAX_CHASE_DISTANCE || lngPercentage > MAX_CHASE_DISTANCE) {
        return;
      }

      // Apply a shift to bring edge markers more into view
      let newLat = latitude;
      let newLng = longitude;

      if (isAtTopEdge || (latOffset <= 0 && latPercentage > 1 - EDGE_THRESHOLD)) {
        if (latOffset > 0) {
          // Marker is at top edge (possibly behind transparent header) — shift map up
          const headerScreenPercentage = HEADER_ZONE_HEIGHT / SCREEN_HEIGHT;
          const headerLatRange = latitudeDelta * headerScreenPercentage;
          newLat = latitude + headerLatRange + latitudeDelta * 0.05;
        } else {
          // Marker is at bottom edge - use standard shift
          newLat = latitude - latitudeDelta * 0.1;
        }
      }

      if (lngPercentage > 1 - EDGE_THRESHOLD) {
        // Marker is at left or right edge
        newLng = longitude + (lngOffset > 0 ? longitudeDelta * 0.1 : -longitudeDelta * 0.1);
      }

      // Apply the subtle adjustment
      // Skip if another animation is in progress to prevent IllegalStateException
      if (
        ref.current &&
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
        handleRegionChangeGeneric(newLat, newLng, latitudeDelta, longitudeDelta, eventId);

        (ref.current as any).animateToRegion(newRegion, 200); // Quick 200ms animation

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
    [events.byId, venues.byId, EDGE_THRESHOLD, userLocation],
  );

  // Watch for selected event changes and adjust if at edge
  useEffect(() => {
    if (!selectedEventId) return;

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
    if (props.isUserSwipingRef?.current) {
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
        if (!props.isUserSwipingRef?.current) {
          if (swipeCheckIntervalRef.current) {
            clearInterval(swipeCheckIntervalRef.current);
            swipeCheckIntervalRef.current = null;
          }
          if (swipeCheckCleanupTimerRef.current) {
            clearTimeout(swipeCheckCleanupTimerRef.current);
            swipeCheckCleanupTimerRef.current = null;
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
      if (props.isUserSwipingRef?.current) {
        return;
      }

      lastAdjustedEventIdRef.current = selectedEventId;
      adjustMapForEdgeMarker(selectedEventId);
    }, 300);
  }, [selectedEventId, adjustMapForEdgeMarker, props.isUserSwipingRef]);

  const renderUserMarker = useMemo(() => {
    if (!userLocation) return null;
    return userLocation ? (
      <Marker
        coordinate={userLocation}
        zIndex={1000}
        tracksViewChanges={true}
        // @ts-ignore - cluster prop is supported by react-native-map-clustering but not in TS types
        cluster={false}
      >
        <CustomUserMarker />
      </Marker>
    ) : null;
  }, [userLocation]);

  const renderMarkers = () => {
    // Let the clustering library handle all markers - it optimizes rendering internally
    let markersWithImages = 0;
    let markersWithoutImages = 0;

    const markers = points.map((point, index) => {
      const { eventId, venueId, coordinates } = point;
      const event = events?.byId[eventId];
      const isMultiVenue = event?.venueIds?.length > 1;

      // For multi-venue events: require both eventId AND venueId to match
      // For single-venue events: just match eventId
      const isSelected = selectedEventId === eventId && (!isMultiVenue || selectedVenueId === venueId);

      const imageUrl = event?.imageUrl;

      // Count markers with/without images
      if (imageUrl) markersWithImages++;
      else markersWithoutImages++;

      // Calculate zoom bucket to include in marker key (same as clusters)
      // Use 0.5 increments for finer granularity to prevent ghost markers
      const currentZoom = currentRegionRef.current?.latitudeDelta
        ? Math.floor(Math.log2(360 / currentRegionRef.current.latitudeDelta) * 2) / 2
        : 10;

      // Include zoom bucket and selection state in key to force proper updates
      const markerKey = `marker-${eventId}-${venueId}-z${currentZoom}-${mapKey}${isSelected ? '-selected' : ''}`;

      // Enable tracksViewChanges to allow marker visual updates when selection changes
      // On Android: always needed for async image loading
      // On iOS: needed when selected OR for multi-venue events
      const isMultiVenueEvent = event?.venueIds?.length > 1;
      const shouldTrack = Platform.OS === 'android' || isSelected || isMultiVenueEvent;

      // Larger hitSlop on iOS to account for animated scale and improve touch accuracy
      const hitSlop =
        Platform.OS === 'ios'
          ? { top: 20, left: 20, right: 20, bottom: 20 }
          : { top: 10, left: 10, right: 10, bottom: 10 };

      return (
        <Marker
          key={markerKey}
          coordinate={coordinates}
          identifier={`event-${eventId}-venue-${venueId}`}
          zIndex={isSelected ? 1000 : index}
          tracksViewChanges={shouldTrack}
          tracksInfoWindowChanges={false}
          flat={Platform.OS === 'android'}
          onPress={() => onMarkerPress(eventId, venueId)}
          hitSlop={hitSlop}
        >
          <EventMarker selected={isSelected} imageUrl={imageUrl} />
        </Marker>
      );
    });

    return markers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  };

  const renderCluster = (cluster) => {
    const { id, geometry, onPress, properties } = cluster;
    const pointCount = properties.point_count;
    const coordinate = {
      latitude: geometry.coordinates[1],
      longitude: geometry.coordinates[0],
    };

    // DEBUG: Log cluster rendering
    clusterRenderCountRef.current++;
    let leaves = [];
    try {
      if (superClusterRef.current) {
        // getLeaves may throw if the cluster is outdated; keep try/catch
        leaves = superClusterRef.current.getLeaves(id, Infinity) || [];
      }
    } catch (e) {
      leaves = [];
    }

    // helper: try to extract eventId and venueId from any likely shape
    const extractIdsFromFeature = (feature: any): { eventId: number | null; venueId: number | null } => {
      if (!feature) return { eventId: null, venueId: null };

      let eventId: number | null = null;
      let venueId: number | null = null;

      // PRIORITY 1: Parse identifier string first (most reliable for cluster leaves)
      // Identifier format: 'event-12345-venue-789'
      const ident = feature.properties?.identifier || feature.identifier;
      if (ident && typeof ident === 'string') {
        const eventMatch = ident.match(/event-(\d+)/);
        if (eventMatch) eventId = Number(eventMatch[1]);
        const venueMatch = ident.match(/venue-(\d+)/);
        if (venueMatch) venueId = Number(venueMatch[1]);
      }

      // PRIORITY 2: Check direct properties
      if (!eventId && feature.properties?.eventId) eventId = feature.properties.eventId;
      if (!venueId && feature.properties?.venueId) venueId = feature.properties.venueId;

      // PRIORITY 3: Check top-level properties
      if (!eventId && feature.eventId) eventId = feature.eventId;
      if (!venueId && feature.venueId) venueId = feature.venueId;

      // PRIORITY 4 (last resort): Try matching by coordinates
      // Only use if we still don't have IDs - be careful, multiple events can share coordinates
      if (!eventId && feature.geometry?.coordinates) {
        const [lng, lat] = feature.geometry.coordinates;
        const match = points.find(
          (p) => Math.abs(p.coordinates.latitude - lat) < 0.0001 && Math.abs(p.coordinates.longitude - lng) < 0.0001,
        );
        if (match) {
          eventId = match.eventId;
          if (!venueId) venueId = match.venueId;
        }
      }

      return { eventId, venueId };
    };

    // Try to get event id from leaves first, and collect all venue IDs for unique cluster key
    let leafEventId: number | null = null;
    let firstLeafVenueId: number | null = null;
    const leafVenueIds: number[] = [];
    const leafEventIds: number[] = []; // Collect ALL event IDs in the cluster
    if (leaves.length > 0) {
      for (let i = 0; i < leaves.length; i++) {
        const { eventId, venueId } = extractIdsFromFeature(leaves[i]);
        if (eventId && !leafEventId) {
          leafEventId = eventId;
          firstLeafVenueId = venueId;
        }
        // Collect all unique event IDs
        if (eventId && !leafEventIds.includes(eventId)) {
          leafEventIds.push(eventId);
        }
        if (venueId && !leafVenueIds.includes(venueId)) {
          leafVenueIds.push(venueId);
        }
      }
    }

    // If no eventId in leaves, try cluster.properties
    if (!leafEventId) {
      const { eventId } = extractIdsFromFeature({ properties, identifier: properties?.identifier });
      leafEventId = eventId;
    }

    // Last-resort: coordinate matching against points array (approx equality)
    if (!leafEventId && leaves.length > 0 === false) {
      // If there are no leaves, try to find a matching point by coordinate
      const match = points.find(
        (p) =>
          Math.abs(p.coordinates.latitude - coordinate.latitude) < 0.0001 &&
          Math.abs(p.coordinates.longitude - coordinate.longitude) < 0.0001,
      );
      if (match) leafEventId = match.eventId;
    }

    // Check if all leaves are at the same venue (same coordinates)
    // Supercluster stores coordinates in geometry.coordinates as [longitude, latitude]
    // Use a very small epsilon (~5 meters) to only group events at the exact same venue
    // Larger values incorrectly group nearby-but-distinct venues
    const SAME_VENUE_EPSILON = 0.0001;
    const firstLeafCoords = leaves[0]?.geometry?.coordinates;

    // Calculate max distance from first leaf for debugging
    let maxDistLng = 0;
    let maxDistLat = 0;
    leaves.forEach((leaf: any) => {
      const coords = leaf.geometry?.coordinates;
      if (coords && firstLeafCoords) {
        const distLng = Math.abs(coords[0] - firstLeafCoords[0]);
        const distLat = Math.abs(coords[1] - firstLeafCoords[1]);
        if (distLng > maxDistLng) maxDistLng = distLng;
        if (distLat > maxDistLat) maxDistLat = distLat;
      }
    });

    const allSameVenue =
      leaves.length > 0 &&
      firstLeafCoords &&
      leaves.every((leaf: any) => {
        const coords = leaf.geometry?.coordinates;
        if (!coords || !firstLeafCoords) return false;
        return (
          Math.abs(coords[0] - firstLeafCoords[0]) < SAME_VENUE_EPSILON &&
          Math.abs(coords[1] - firstLeafCoords[1]) < SAME_VENUE_EPSILON
        );
      });

    // Show cluster as selected if it contains the selected event
    // For multi-venue events, check venueId to avoid highlighting all clusters,
    // but allow selection when swiping carousel (selectedVenueId not part of this event)
    const isClusterSelected =
      selectedEventId !== null &&
      leaves.some((leaf: any) => {
        const { eventId, venueId } = extractIdsFromFeature(leaf);
        if (eventId !== selectedEventId) return false;

        const event = events?.byId[eventId];
        const isMultiVenue = event?.venueIds?.length > 1;

        if (!isMultiVenue) {
          // Single-venue event: always select
          return true;
        }

        // Multi-venue event: check if selectedVenueId is relevant to this event
        const eventVenueIds: number[] = event?.venueIds || [];
        const isSelectedVenuePartOfEvent = selectedVenueId !== null && eventVenueIds.includes(selectedVenueId);

        if (!isSelectedVenuePartOfEvent) {
          // selectedVenueId is null or not part of this event (carousel swipe scenario)
          // Select this cluster since it contains the event
          return true;
        }

        // selectedVenueId IS part of this event - only select if this cluster contains that venue
        return venueId === selectedVenueId;
      });

    const onClusterPress = () => {
      // If cluster can't expand further, treat it as a venue cluster
      if (leafEventId) {
        // Preserve all currently visible events AND the cluster's leaf events.
        // Without this, standalone markers visible alongside the cluster disappear when
        // handleRegionChangeGeneric runs after the animation and only finds cluster events.
        clusterEventIdsRef.current = [...new Set([...props.visibleEvents, ...leafEventIds])];
        // Pass cluster's center coordinate so map centers on cluster position, not event's venue
        onMarkerPress(leafEventId, firstLeafVenueId ?? undefined, coordinate);
        return;
      }
    };

    // Enable tracksViewChanges on Android to allow async image loading
    // The patch schedules 5 captures (200ms) when cluster mounts
    // Reduced from 10 to minimize flicker while still capturing images
    const shouldTrackCluster = Platform.OS === 'android';

    // For same-venue clusters, use selected event's image; otherwise use first leaf's image
    const clusterImageUrl = events.byId?.[leafEventId]?.imageUrl;

    // Calculate zoom bucket to include in cluster key
    // This forces React to unmount old clusters when zoom changes significantly
    // Using 0.5 increments for finer granularity to prevent ghost clusters
    const currentZoom = currentRegionRef.current?.latitudeDelta
      ? Math.floor(Math.log2(360 / currentRegionRef.current.latitudeDelta) * 2) / 2
      : 10;

    const clusterKey = `cluster-${id}-z${currentZoom}-${mapKey}${isClusterSelected ? `-selected` : ''}`;

    return (
      <Marker
        key={clusterKey}
        coordinate={coordinate}
        onPress={onClusterPress}
        tracksViewChanges={shouldTrackCluster}
        flat={Platform.OS === 'android'}
        hitSlop={{ top: 20, left: 20, right: 20, bottom: 20 }}
      >
        <ClusterMarker pointCount={pointCount} selected={isClusterSelected} imageUrl={clusterImageUrl} />
      </Marker>
    );
  };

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
      if (props.isUserSwipingRef?.current) {
        props.isUserSwipingRef.current = false;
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
        ref &&
        typeof ref !== 'function' &&
        ref.current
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
          (ref.current as any).animateToRegion(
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
            handleRegionChangeGeneric(newLatitude, newLongitude, newLatitudeDelta, newLongitudeDelta, eventId);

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
        handleRegionChangeGeneric(latitude, longitude, latitudeDelta, longitudeDelta, eventId);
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
      props.visibleEvents,
      events.byId,
      venues.byId,
      ref,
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

  // Keep refs in sync so timer callbacks always read the latest value
  visibleEventsRef.current = props.visibleEvents;
  filteredEventIdsRef.current = filteredEventIds;

  // Initialize currentRegionRef when userLocation loads
  // Don't calculate visible events here - let handleRegionChange do it after map animation
  useEffect(() => {
    if (userLocation) {
      currentRegionRef.current = userLocation;
    }
  }, [userLocation]);

  // Cleanup all timers on unmount to prevent IllegalStateException on Android
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (regionChangeTimerRef.current) {
        clearTimeout(regionChangeTimerRef.current);
      }
      if (adjustmentTimerRef.current) {
        clearTimeout(adjustmentTimerRef.current);
      }
      if (swipeCheckIntervalRef.current) {
        clearInterval(swipeCheckIntervalRef.current);
      }
      if (swipeCheckCleanupTimerRef.current) {
        clearTimeout(swipeCheckCleanupTimerRef.current);
      }
      miscTimersRef.current.forEach((timer) => clearTimeout(timer));
      miscTimersRef.current = [];
    };
  }, []);

  // Build initial region with proper deltas
  const initialRegion = userLocation
    ? {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      }
    : GREECE_COORDS;

  // Stable string key that changes when the area filter selection changes.
  const areaFilterKey = areaFilter?.join('|') ?? '';

  // After an area-filter animation settles (~800ms from MapScreen), re-evaluate
  // memoizedMarkers so renderMarkers() runs with the updated currentRegionRef.
  // This gives markers fresh zoom-based keys → React remounts them → native redraws.
  useEffect(() => {
    if (!areaFilterKey) return;
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        setMarkerRefreshKey((k) => k + 1);
      }
    }, 900);
    return () => clearTimeout(timer);
  }, [areaFilterKey]);

  // Memoize markers to prevent unnecessary re-renders and reduce flickering
  // Only regenerate when points, selectedEventId, mapKey, areaFilter, or markerRefreshKey changes
  // Note: Removed currentRegionRef from dependencies because it's a ref and causes unnecessary re-renders
  // The zoom level is already handled via marker keys inside renderMarkers()
  const memoizedMarkers = useMemo(() => {
    if (!mapIsReallyReady) return null;
    return renderMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapIsReallyReady, points.length, selectedEventId, selectedVenueId, mapKey, areaFilterKey, markerRefreshKey]);

  return (
    <MapView
      key={Platform.OS === 'android' ? `map-${mapKey}` : undefined}
      ref={ref}
      style={StyleSheet.absoluteFillObject}
      initialRegion={initialRegion}
      showsUserLocation={false}
      renderCluster={renderCluster}
      onRegionChangeComplete={handleRegionChange}
      onMapReady={handleMapReady}
      onPress={onMapPress}
      rotateEnabled={false}
      spiralEnabled={false}
      clusteringEnabled={true}
      superClusterRef={superClusterRef}
      showsBuildings={false}
      moveOnMarkerPress={false}
      customMapStyle={Platform.OS === 'android' ? customMapStyle : []}
      mapType={Platform.OS === 'ios' ? appleMapType : 'standard'}
      userInterfaceStyle="light"
      removeClippedSubviews={false}
      radius={Platform.OS === 'android' ? 120 : 80}
      animationEnabled={Platform.OS === 'ios'}
      extent={512}
      minZoom={0}
      maxZoom={20}
    >
      {memoizedMarkers}
      {renderUserMarker}
    </MapView>
  );
});

export default CustomMap;
