import React, { forwardRef, useCallback, useMemo, useRef, useEffect, useState } from 'react';
import { Platform, StyleSheet, Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import MapView from 'react-native-map-clustering';
import { Marker } from 'react-native-maps';
import { useEventStore } from '@store';

import CustomUserMarker from '@screens/Search/CustomUserMarker';
import HuaweiMap from './HuaweiMap';
import EventMarker from './EventMarker';
import ClusterMarker from './ClusterMarker';

import { GREECE_COORDS, TAG_TITLES } from '../../constants/search';
import { appleMapType, customMapStyle } from '../../constants/mapStyles';

type CustomMapProps = {
  userLocation: { latitude: number; longitude: number } | null;
  visibleEvents: number[];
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
  const { venues, events } = useEventStore();
  const {
    userLocation,
    setVisibleEvents,
    setShowEvents,
    isHuaweiDevice,
    selectedEventId,
    setSelectedEventId,
    onMapReady,
  } = props;
  const superClusterRef = useRef(null);
  const currentRegionRef = useRef<any>(null);
  const regionChangeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const adjustmentTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastAdjustedEventIdRef = useRef<number | null>(null);
  const isAdjustingRef = useRef(false);
  const initialAnimationCompleteRef = useRef(false);
  const isMarkerPressRef = useRef(false);
  const justPressedMarkerRef = useRef(false);
  const clusterPressRef = useRef<string | null>(null); // set to clusterId when onMarkerPress is called from a cluster handler
  const isMountedRef = useRef(true);
  const swipeCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const swipeCheckCleanupTimerRef = useRef<NodeJS.Timeout | null>(null);
  const miscTimersRef = useRef<NodeJS.Timeout[]>([]);
  const isAnimatingRef = useRef(false); // Prevents concurrent animateToRegion calls

  const SCREEN_HEIGHT = Dimensions.get('window').height;
  const SCREEN_WIDTH = Dimensions.get('window').width;
  const [mapIsReallyReady, setMapIsReallyReady] = React.useState(false);
  const [mapKey, setMapKey] = useState(0);
  const [markerRefreshCounter, setMarkerRefreshCounter] = useState(0);
  const imageLoadTimersRef = useRef<NodeJS.Timeout[]>([]);

  // Force entire map to remount when screen regains focus (e.g., returning from EventDetails)
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      // Force entire MapView to remount by changing its key
      // This clears all cached markers and clusters
      setMapKey((prev) => prev + 1);
    }, [events.ids]),
  );

  // Ref for tracking refresh counters between renders
  const markerRefreshCountersRef = useRef<Record<number, number>>({});
  const prevSelectedRef = useRef<number | null>(null);

  // Compute refresh counters synchronously during render to avoid race conditions
  // This ensures markers get new keys immediately when selection changes
  const markerRefreshCounters = useMemo(() => {
    if (Platform.OS !== 'android') return {};

    const prev = markerRefreshCountersRef.current;

    if (prevSelectedRef.current === selectedEventId) {
      // No change, return existing counters
      return prev;
    }

    const updated = { ...prev };

    // Increment counter for previously selected marker (being deselected)
    if (prevSelectedRef.current !== null) {
      const oldCounter = prev[prevSelectedRef.current] || 0;
      updated[prevSelectedRef.current] = oldCounter + 1;
    }

    // Increment counter for newly selected marker
    if (selectedEventId !== null) {
      const newCounter = prev[selectedEventId] || 0;
      updated[selectedEventId] = newCounter + 1;
    }

    // Store in ref for next render
    markerRefreshCountersRef.current = updated;
    prevSelectedRef.current = selectedEventId;

    return updated;
  }, [selectedEventId]);

  // Schedule marker refreshes to pick up loaded images on Android
  // Call this when map loads or when navigating to a new region
  const scheduleMarkerRefresh = useCallback(() => {
    if (Platform.OS !== 'android') return;

    // Clear any existing timers
    imageLoadTimersRef.current.forEach(timer => clearTimeout(timer));
    imageLoadTimersRef.current = [];

    // Schedule multiple refreshes to catch images that load at different speeds
    const refreshIntervals = [1500, 3000, 5000]; // 1.5s, 3s, 5s
    refreshIntervals.forEach((delay, index) => {
      const timer = setTimeout(() => {
        if (isMountedRef.current) {
          setMarkerRefreshCounter(prev => prev + 1);
        }
      }, delay);
      imageLoadTimersRef.current.push(timer);
    });
  }, []);

  const handleMapReady = () => {
    // Wait one frame so the GL surface is actually mounted
    requestAnimationFrame(() => {
      if (isMountedRef.current) {
        setMapIsReallyReady(true);
      }
    });

    onMapReady?.();

    // Schedule initial marker refresh for Android
    scheduleMarkerRefresh();
  };

  // Carousel occupies bottom area:
  // - Carousel height: 110-120px (Platform dependent)
  // - Bottom offset: 40px
  // - Bottom safe area: varies by device (~34px on iPhone with notch)
  // Total: ~190-200px to be safe
  const CAROUSEL_ZONE_HEIGHT = 200;
  // Header occupies top area:
  // - Safe area top (notch/dynamic island): varies by device
  // - Search header height: ~50-60px
  // Total: ~100-120px to be safe
  const HEADER_ZONE_HEIGHT = 120;
  // Consider a marker at edge if it's in the outer 20% of visible screen
  const EDGE_THRESHOLD = 0.2;

  const points = useMemo(() => {
    return events.ids.flatMap((eventId) => {
      const event = events.byId?.[eventId];
      if (event.tags?.includes(TAG_TITLES.streaming)) return [];

      if (!event?.venueId) return [];
      const venueId = event.venueId;
      if (!venues.byId[venueId]) return [];
      const venue = venues.byId[venueId];
      return {
        eventId,
        venueId,
        coordinates: {
          longitude: Number(venue.longitude),
          latitude: Number(venue.latitude),
        },
      };
    });
  }, []);

  const handleRegionChangeGeneric = (latitude, longitude, latitudeDelta, longitudeDelta, overrideSelectedEventId?: number | null) => {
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
    if (effectiveSelectedEventId || isMarkerPressRef.current) {
      const carouselScreenPercentage = CAROUSEL_ZONE_HEIGHT / SCREEN_HEIGHT;
      const carouselLatRange = latitudeDelta * carouselScreenPercentage;
      effectiveLatMin = latMin + carouselLatRange;
    }

    const visibleEventIds = events.ids.filter((eventId) => {
      const event = events.byId[eventId];
      // Ensure event exists and has required data
      if (!event || !event.venueId) {
        return false;
      }
      const venueId = event.venueId;
      const venue = venues.byId[venueId];
      if (!venue) {
        return false;
      }
      // Use effectiveLatMin (includes full screen if carousel hidden, excludes bottom if visible)
      const isVisible =
        venue.latitude >= effectiveLatMin &&
        venue.latitude <= latMax &&
        venue.longitude >= lngMin &&
        venue.longitude <= lngMax;

      return isVisible;
    });

    console.log(`[CustomMap] 📍 Visible events calculation:`, {
      totalEventsInStore: events.ids.length,
      visibleCount: visibleEventIds.length,
      visibleIds: visibleEventIds.slice(0, 5),
      selectedEventId: effectiveSelectedEventId,
    });

    const visibleSet = new Set(visibleEventIds);
    const stillVisible = props.visibleEvents.filter((id) => visibleSet.has(id));
    const newVisible = [...visibleSet].filter((id) => !stillVisible.includes(id));

    console.log(`[CustomMap] 🔄 Events update:`, {
      stillVisible: stillVisible.length,
      newVisible: newVisible.length,
      previousTotal: props.visibleEvents.length,
    });

    // If many new markers appeared, schedule a refresh to load their images
    // This handles the case when user pans to a far region with uncached images
    if (newVisible.length > 5) {
      scheduleMarkerRefresh();
    }

    // If no visible events found, clear them (unless we're in the middle of a map adjustment or marker press)
    if (visibleEventIds.length === 0) {
      // Only keep previous events during brief map adjustments or marker presses to prevent flickering
      if (isAdjustingRef.current || isMarkerPressRef.current) {
        return;
      }
      setVisibleEvents([]);
      if (effectiveSelectedEventId) {
        setSelectedEventId(null);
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
      // Sort only the new events by location
      const sortedNewEvents = newVisible.sort((a, b) => {
        const eventA = events.byId[a];
        const eventB = events.byId[b];

        const venueA = eventA?.venueId ? venues.byId[eventA.venueId] : null;
        const venueB = eventB?.venueId ? venues.byId[eventB.venueId] : null;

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
    // 3. When the selected event just became not visible (might be temporary during animation)
    const shouldClearSelection =
      !isAdjustingRef.current &&
      !isMarkerPressRef.current &&
      finalVisible.length > 0 &&
      effectiveSelectedEventId &&
      !finalVisible.includes(effectiveSelectedEventId) &&
      // Only clear if the selected event was also not visible in the previous frame
      !props.visibleEvents.includes(effectiveSelectedEventId);

    if (shouldClearSelection) {
      setSelectedEventId(null);
      setShowEvents(false);
    }

    setVisibleEvents(finalVisible);
  };

  const handleRegionChange = (region) => {
    const { latitude, longitude, latitudeDelta, longitudeDelta } = region;
    currentRegionRef.current = region;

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
      if (!event?.venueId) return;

      const venue = venues.byId[event.venueId];
      if (!venue) return;

      const markerLat = Number(venue.latitude);
      const markerLng = Number(venue.longitude);

      // If currentRegionRef is not set yet (first load), use userLocation with default deltas
      const currentRegion = currentRegionRef.current || {
        latitude: userLocation?.latitude || 0,
        longitude: userLocation?.longitude || 0,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      };

      const { latitude, longitude, latitudeDelta, longitudeDelta } = currentRegion;

      // Calculate marker's position relative to map center
      const latOffset = markerLat - latitude;
      const lngOffset = markerLng - longitude;

      // Calculate what percentage of the visible region the marker is at (0 = center, 1 = edge)
      const latPercentage = Math.abs(latOffset) / (latitudeDelta / 2);
      const lngPercentage = Math.abs(lngOffset) / (longitudeDelta / 2);

      // Check if marker is in the outer edge of visible screen (within EDGE_THRESHOLD from edge)
      const isAtEdge = latPercentage > 1 - EDGE_THRESHOLD || lngPercentage > 1 - EDGE_THRESHOLD;

      if (!isAtEdge) {
        // Marker is comfortably visible, no adjustment needed
        return;
      }

      // Apply a shift to bring edge markers more into view
      let newLat = latitude;
      let newLng = longitude;

      if (latPercentage > 1 - EDGE_THRESHOLD) {
        // Marker is at top or bottom edge
        if (latOffset > 0) {
          // Marker is at top edge - account for header height
          // Calculate how much screen space the header takes up as a percentage
          const headerScreenPercentage = HEADER_ZONE_HEIGHT / SCREEN_HEIGHT;
          const headerLatRange = latitudeDelta * headerScreenPercentage;
          // Shift map up to center marker while clearing header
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
      if (ref.current && isMountedRef.current && !isAnimatingRef.current && (newLat !== latitude || newLng !== longitude)) {
        isAdjustingRef.current = true;
        isAnimatingRef.current = true;

        const newRegion = {
          latitude: newLat,
          longitude: newLng,
          latitudeDelta,
          longitudeDelta,
        };

        (ref.current as any).animateToRegion(newRegion, 200); // Quick 200ms animation

        // Reset flags after animation completes
        const timer = setTimeout(() => {
          if (isMountedRef.current) {
            isAdjustingRef.current = false;
            isAnimatingRef.current = false;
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
      console.log('[CustomMap] ⏸️ User is swiping - will adjust map when swiping stops');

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
          console.log('[CustomMap] ✅ Swiping stopped, now adjusting map');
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
        console.log('[CustomMap] ⏸️ Aborting map adjustment - user started swiping');
        return;
      }

      lastAdjustedEventIdRef.current = selectedEventId;
      adjustMapForEdgeMarker(selectedEventId);
    }, 300);
  }, [selectedEventId, adjustMapForEdgeMarker, props.isUserSwipingRef]);

  const renderUserMarker = useMemo(() => {
    if (!userLocation) return null;
    return userLocation ? (
      <Marker coordinate={userLocation} zIndex={1000} tracksViewChanges={true}>
        <CustomUserMarker />
      </Marker>
    ) : null;
  }, [userLocation]);

  const renderMarkers = () => {
    // Let the clustering library handle all markers - it optimizes rendering internally
    let markersWithImages = 0;
    let markersWithoutImages = 0;

    const markers = points.map((point, index) => {
      const { eventId, coordinates } = point;
      const isSelected = selectedEventId === eventId;
      const event = events?.byId[eventId];
      const imageUrl = event?.imageUrl;

      // Count markers with/without images
      if (imageUrl) markersWithImages++;
      else markersWithoutImages++;

      // Include refresh counters so marker remounts when selection state changes or after image load delay
      const selectionRefreshCounter = markerRefreshCounters[eventId] || 0;
      const markerKey = `marker-${eventId}-${mapKey}-${selectionRefreshCounter}-${markerRefreshCounter}`;

      // On Android: Always track view changes to ensure images render properly
      // On iOS: Disable tracking for performance (not needed due to different rendering)
      const shouldTrack = Platform.OS === 'android';

      return (
        <Marker
          key={markerKey}
          coordinate={coordinates}
          identifier={`event-${eventId}`}
          zIndex={isSelected ? 1000 : index}
          tracksViewChanges={shouldTrack}
          tracksInfoWindowChanges={false}
          flat={Platform.OS === 'android'}
          onPress={() => onMarkerPress(eventId)}
          hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
        >
          <EventMarker
            selected={isSelected}
            imageUrl={imageUrl}
          />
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

    let leaves = [];
    try {
      if (superClusterRef.current) {
        // getLeaves may throw if the cluster is outdated; keep try/catch
        leaves = superClusterRef.current.getLeaves(id, Infinity) || [];
      }
    } catch (e) {
      console.warn('[CustomMap] renderCluster: getLeaves failed for id', id, e);
      leaves = [];
    }

    // helper: try to extract eventId from any likely shape
    const extractEventIdFromFeature = (feature) => {
      if (!feature) return null;
      // common location in your code: properties.eventId
      if (feature.properties?.eventId) return feature.properties.eventId;
      // sometimes eventId placed directly at top-level
      if (feature.eventId) return feature.eventId;
      // some cluster/feature shapes have `properties.identifier` like 'event-12345'
      const ident = feature.properties?.identifier || feature.identifier;
      if (ident && typeof ident === 'string') {
        const m = ident.match(/event-(\d+)/);
        if (m) return Number(m[1]);
      }
      return null;
    };

    // Try to get an event id from leaves first
    let leafEventId: number | null = null;
    if (leaves.length > 0) {
      for (let i = 0; i < leaves.length; i++) {
        const maybe = extractEventIdFromFeature(leaves[i]);
        if (maybe) {
          leafEventId = maybe;
          break;
        }
      }
    }

    // If no eventId in leaves, try cluster.properties
    if (!leafEventId) {
      leafEventId = extractEventIdFromFeature({ properties, identifier: properties?.identifier });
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

    // Check if selected event is in this cluster
    const isClusterSelected = leaves.some((leaf: any) => {
      const maybe = extractEventIdFromFeature(leaf);
      if (maybe && selectedEventId === maybe) return true;

      // fallback: coordinate match for the selectedEvent
      if (selectedEventId) {
        const selectedPoint = points.find((p) => p.eventId === selectedEventId);
        if (selectedPoint) {
          const leafCoord = leaf.geometry?.coordinates || leaf.properties?.coordinates;
          if (leafCoord && leafCoord.length >= 2) {
            return (
              Math.abs(leafCoord[1] - selectedPoint.coordinates.latitude) < 0.0001 &&
              Math.abs(leafCoord[0] - selectedPoint.coordinates.longitude) < 0.0001
            );
          }
        }
      }
      return false;
    });

    // Check if all leaves are at the same venue (same coordinates)
    // Supercluster stores coordinates in geometry.coordinates as [longitude, latitude]
    // Use a very small epsilon (~5 meters) to only group events at the exact same venue
    // Larger values incorrectly group nearby-but-distinct venues
    const SAME_VENUE_EPSILON = 0.00005;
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

    const onClusterPress = () => {
      console.log(
        '[CustomMap] Cluster pressed:',
        {
          id,
          pointCount,
          leavesLength: leaves.length,
          leafEventId,
          allSameVenue,
          maxDistLng,
          maxDistLat,
          epsilon: SAME_VENUE_EPSILON,
          firstLeafCoords,
        }
      );

      // If all leaves share same venue or we were able to extract an eventId, treat as marker press
      if (allSameVenue && leaves.length > 0) {
        const eventId = extractEventIdFromFeature(leaves[0]) || leafEventId;
        console.log('[CustomMap] Same venue cluster - treating as marker press, eventId:', eventId);
        if (eventId) {
          onMarkerPress(eventId);
          return;
        }
      }

      // If this cluster is effectively a single marker (pointCount <= 1), try marker press
      if (pointCount <= 1) {
        if (leafEventId) {
          onMarkerPress(leafEventId);
          return;
        }

        // fallback: try parsing properties.identifier
        const parsedFromProps = (() => {
          const ident = properties?.identifier;
          if (ident && typeof ident === 'string') {
            const m = ident.match(/event-(\d+)/);
            if (m) return Number(m[1]);
          }
          return null;
        })();

        if (parsedFromProps) {
          onMarkerPress(parsedFromProps);
          return;
        }

        // If we still don't have an id, attempt coordinate match
        const match = points.find(
          (p) =>
            Math.abs(p.coordinates.latitude - coordinate.latitude) < 0.0001 &&
            Math.abs(p.coordinates.longitude - coordinate.longitude) < 0.0001,
        );
        if (match?.eventId) {
          onMarkerPress(match.eventId);
          return;
        }
      }

      // Otherwise, treat it as a real cluster and expand (zoom in)
      console.log('[CustomMap] Expanding cluster - calling onPress');

      // Set flag to prevent onMapPress from interfering with cluster zoom
      justPressedMarkerRef.current = true;
      const timer = setTimeout(() => {
        if (isMountedRef.current) {
          justPressedMarkerRef.current = false;
        }
      }, 500);
      miscTimersRef.current.push(timer);

      onPress();
    };

    // On Android: Always track view changes to ensure images render properly
    // On iOS: Disable tracking for performance (not needed due to different rendering)
    const shouldTrackCluster = Platform.OS === 'android';

    const clusterImageUrl = leafEventId ? events.byId?.[leafEventId]?.imageUrl : undefined;
    const clusterKey = `cluster-${id}-${mapKey}-${markerRefreshCounter}`;

    return (
      <Marker
        key={clusterKey}
        coordinate={coordinate}
        onPress={onClusterPress}
        tracksViewChanges={shouldTrackCluster}
        flat={Platform.OS === 'android'}
        hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
      >
        <ClusterMarker
          pointCount={pointCount}
          selected={isClusterSelected}
          imageUrl={clusterImageUrl}
        />
      </Marker>
    );
  };

  const onMarkerPress = useCallback(
    (eventId: number) => {
      console.log('[CustomMap] 🔘 Marker pressed:', {
        eventId,
        currentVisibleEvents: props.visibleEvents,
        isInVisibleEvents: props.visibleEvents.includes(eventId),
        isUserSwiping: props.isUserSwipingRef?.current,
      });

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
        console.log('[CustomMap] 🛑 Clearing swipe flag - user tapped marker');
        props.isUserSwipingRef.current = false;
      }

      // Always center the map on the tapped marker
      const event = events.byId[eventId];
      const venue = event?.venueId ? venues.byId[event.venueId] : null;

      if (venue && currentRegionRef.current && ref && typeof ref !== 'function' && ref.current) {
        const { latitudeDelta } = currentRegionRef.current;
        const markerLat = Number(venue.latitude);
        const markerLng = Number(venue.longitude);

        // Calculate the center point accounting for carousel at bottom
        // The visible area is reduced by the carousel height, so we offset the center upward
        const carouselScreenPercentage = CAROUSEL_ZONE_HEIGHT / SCREEN_HEIGHT;
        const carouselLatOffset = (latitudeDelta * carouselScreenPercentage) / 2;

        // Center the marker in the visible area (above the carousel)
        const newLatitude = markerLat - carouselLatOffset;

        console.log('[CustomMap] 📍 Centering map on marker');

        // Re-enabled: Animate to center marker
        if (isMountedRef.current && !isAnimatingRef.current) {
          isAnimatingRef.current = true;
          (ref.current as any).animateToRegion(
            {
              latitude: newLatitude,
              longitude: markerLng,
              latitudeDelta,
              longitudeDelta: currentRegionRef.current.longitudeDelta,
            },
            300, // Quick 300ms animation
          );

          // Reset animation lock after animation completes
          const animationLockTimer = setTimeout(() => {
            if (isMountedRef.current) {
              isAnimatingRef.current = false;
            }
          }, 350);
          miscTimersRef.current.push(animationLockTimer);
        }

        // Wait for animation to complete, then open carousel
        const openCarouselTimer = setTimeout(() => {
          if (isMountedRef.current) {
            // IMPORTANT: Recalculate visible events BEFORE opening carousel
            // This ensures the carousel shows only markers visible above it
            if (currentRegionRef.current) {
              const { latitude, longitude, latitudeDelta, longitudeDelta } = currentRegionRef.current;
              // Pass eventId as override since setState is async
              handleRegionChangeGeneric(latitude, longitude, latitudeDelta, longitudeDelta, eventId);
            }

            // Now open the carousel with the updated visible events
            setSelectedEventId(eventId);
            setShowEvents(true);
          }
        }, 350); // Wait for animation to complete
        miscTimersRef.current.push(openCarouselTimer);

        // Clear the flag after animation and carousel open
        const clearFlagTimer = setTimeout(() => {
          if (isMountedRef.current) {
            isMarkerPressRef.current = false;
          }
        }, 850);
        miscTimersRef.current.push(clearFlagTimer);

        return; // Exit early - carousel will open after animation
      }

      // Marker is not in carousel zone, open carousel immediately
      // If the tapped event is not in visibleEvents yet, trigger immediate recalculation
      if (!props.visibleEvents.includes(eventId) && currentRegionRef.current) {
        console.log('[CustomMap] ⚠️ Tapped event not in visibleEvents, forcing immediate recalculation');

        // Cancel any pending debounced updates
        if (regionChangeTimerRef.current) {
          clearTimeout(regionChangeTimerRef.current);
        }

        // Immediately recalculate visible events
        const { latitude, longitude, latitudeDelta, longitudeDelta } = currentRegionRef.current;
        handleRegionChangeGeneric(latitude, longitude, latitudeDelta, longitudeDelta);
      }

      setSelectedEventId(eventId);
      setShowEvents(true);

      // Clear the flag after a brief delay to allow recalculation to complete
      const recalcTimer = setTimeout(() => {
        if (isMountedRef.current) {
          isMarkerPressRef.current = false;
        }
      }, 500);
      miscTimersRef.current.push(recalcTimer);
    },
    [setSelectedEventId, setShowEvents, props.visibleEvents, events.byId, venues.byId, ref, CAROUSEL_ZONE_HEIGHT, SCREEN_HEIGHT],
  );

  const onMapPress = useCallback((event: any) => {
    // Don't clear selection if a marker was just pressed
    if (justPressedMarkerRef.current) {
      console.log('[CustomMap] 🔘 Ignoring map press - marker was just pressed');
      return;
    }

    console.log('[CustomMap] 🗺️ Map pressed - clearing selection');
    setSelectedEventId(null);
    setShowEvents(false);
  }, [setSelectedEventId, setShowEvents]);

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
      imageLoadTimersRef.current.forEach(timer => clearTimeout(timer));
      imageLoadTimersRef.current = [];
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
      // Clustering parameters to improve reliability on Android
      // maxZoom={20} keeps events at the same venue clustered even at high zoom
      radius={Platform.OS === 'android' ? 60 : 40}
      maxZoom={20}
      minZoom={1}
      extent={512}
      minPoints={2}
    >
      {mapIsReallyReady ? renderMarkers() : null}
      {renderUserMarker}
    </MapView>
  );
});

export default CustomMap;
