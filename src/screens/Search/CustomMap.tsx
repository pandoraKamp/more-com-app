import React, { forwardRef, useCallback, useMemo, useRef, useEffect } from 'react';
import { Platform, StyleSheet, Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import MapView from 'react-native-map-clustering';
import { Marker } from 'react-native-maps';
import FastImage from 'react-native-fast-image';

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
  const isMountedRef = useRef(true);
  const swipeCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const swipeCheckCleanupTimerRef = useRef<NodeJS.Timeout | null>(null);
  const miscTimersRef = useRef<NodeJS.Timeout[]>([]);
  const isAnimatingRef = useRef(false); // Prevents concurrent animateToRegion calls

  const SCREEN_HEIGHT = Dimensions.get('window').height;
  const SCREEN_WIDTH = Dimensions.get('window').width;
  const [mapIsReallyReady, setMapIsReallyReady] = React.useState(false);
  const [loadedMarkers, setLoadedMarkers] = React.useState<Set<number>>(new Set());
  const [loadedClusters, setLoadedClusters] = React.useState<Set<string>>(new Set());
  const [imagesPreloaded, setImagesPreloaded] = React.useState(Platform.OS !== 'android');

  // Reset loaded markers when screen regains focus (e.g., returning from EventDetails)
  // This ensures markers re-render their images instead of showing stale/missing content
  useFocusEffect(
    useCallback(() => {
      setLoadedMarkers(new Set());
      setLoadedClusters(new Set());
      // On Android, reset preload state to trigger re-preloading
      if (Platform.OS === 'android') {
        setImagesPreloaded(false);
      }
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

  // Pre-cache event images on Android BEFORE rendering markers
  // Uses FastImage.preload which shares the same Glide cache as FastImage rendering
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    if (points.length === 0) {
      setImagesPreloaded(true);
      return;
    }

    const imageUrls = points
      .map((point) => events.byId?.[point.eventId]?.imageUrl)
      .filter((url): url is string => !!url);

    if (imageUrls.length === 0) {
      setImagesPreloaded(true);
      return;
    }

    // Use FastImage.preload - it uses Glide cache which FastImage rendering also uses
    const imageSources = imageUrls.map((uri) => ({ uri }));
    FastImage.preload(imageSources);

    // Give time for preload to complete, then enable markers
    // FastImage.preload doesn't return a promise, so we use a timeout
    setTimeout(() => {
      if (isMountedRef.current) {
        setImagesPreloaded(true);
      }
    }, 1500); // 1.5 seconds for preload
  }, [points, events.byId]);

  // Periodically clean up loadedMarkers/loadedClusters to free memory
  // Only keep track of markers that are currently visible
  useEffect(() => {
    const cleanupInterval = setInterval(() => {
      if (!currentRegionRef.current) return;

      const region = currentRegionRef.current;
      const latBuffer = (region.latitudeDelta || 0.025) * 0.5;
      const lngBuffer = (region.longitudeDelta || 0.025) * 0.5;
      const latMin = region.latitude - (region.latitudeDelta || 0.025) / 2 - latBuffer;
      const latMax = region.latitude + (region.latitudeDelta || 0.025) / 2 + latBuffer;
      const lngMin = region.longitude - (region.longitudeDelta || 0.025) / 2 - lngBuffer;
      const lngMax = region.longitude + (region.longitudeDelta || 0.025) / 2 + lngBuffer;

      // Get visible event IDs
      const visibleEventIds = new Set(
        points
          .filter(
            (p) =>
              p.coordinates.latitude >= latMin &&
              p.coordinates.latitude <= latMax &&
              p.coordinates.longitude >= lngMin &&
              p.coordinates.longitude <= lngMax,
          )
          .map((p) => p.eventId),
      );

      // Clean up markers that are no longer visible
      setLoadedMarkers((prev) => {
        const newSet = new Set<number>();
        prev.forEach((id) => {
          if (visibleEventIds.has(id)) {
            newSet.add(id);
          }
        });
        return newSet.size !== prev.size ? newSet : prev;
      });

      // Clean up clusters (keep it simple - clear all if too many)
      setLoadedClusters((prev) => {
        if (prev.size > 50) {
          return new Set();
        }
        return prev;
      });
    }, 10000); // Run every 10 seconds

    return () => clearInterval(cleanupInterval);
  }, [points]);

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

    // Only exclude bottom area if carousel is visible (selectedEventId exists)
    if (effectiveSelectedEventId) {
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

  const handleMarkerLoadEnd = useCallback((eventId: number) => {
    // Use requestAnimationFrame to ensure the state update happens in the next frame
    // This fixes Android rendering issues where immediate updates don't trigger re-renders
    requestAnimationFrame(() => {
      setLoadedMarkers((prev) => {
        const newSet = new Set(prev);
        newSet.add(eventId);
        return newSet;
      });
    });
  }, []);

  const renderMarkers = () => {
    // On Android, don't render markers until images are preloaded
    // This ensures images are in native cache when marker bitmaps are captured
    if (Platform.OS === 'android' && !imagesPreloaded) {
      return [];
    }

    // Let the clustering library handle all markers - it optimizes rendering internally
    return points.map((point, index) => {
      const { eventId, coordinates } = point;
      const isSelected = selectedEventId === eventId;
      const event = events?.byId[eventId];
      const imageUrl = event?.imageUrl;
      const hasLoaded = loadedMarkers.has(eventId);

      // Use stable key without selection state for proper clustering behavior
      const markerKey = `marker-${eventId}`;

      // Disable tracking after load, but re-enable when selected to update visual
      const shouldTrackChanges = !hasLoaded || isSelected;

      return (
        <Marker
          key={markerKey}
          coordinate={coordinates}
          identifier={`event-${eventId}`}
          zIndex={isSelected ? 1000 : index}
          tracksViewChanges={shouldTrackChanges}
          tracksInfoWindowChanges={false}
          onPress={() => onMarkerPress(eventId)}
          hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
        >
          <EventMarker
            selected={isSelected}
            imageUrl={imageUrl}
            onLoadEnd={() => handleMarkerLoadEnd(eventId)}
          />
        </Marker>
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  };

  const handleClusterLoadEnd = useCallback((clusterId: string) => {
    // Use requestAnimationFrame to ensure the state update happens in the next frame
    // This fixes Android rendering issues where immediate updates don't trigger re-renders
    requestAnimationFrame(() => {
      setLoadedClusters((prev) => {
        const newSet = new Set(prev);
        newSet.add(clusterId);
        return newSet;
      });
    });
  }, []);

  const renderCluster = (cluster) => {
    // On Android, don't render clusters until images are preloaded
    if (Platform.OS === 'android' && !imagesPreloaded) {
      return null;
    }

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
    const firstLeafCoords = leaves[0]?.geometry?.coordinates;
    const allSameVenue =
      leaves.length > 0 &&
      firstLeafCoords &&
      leaves.every((leaf: any) => {
        const coords = leaf.geometry?.coordinates;
        if (!coords || !firstLeafCoords) return false;
        // Compare with small epsilon for floating point precision
        return (
          Math.abs(coords[0] - firstLeafCoords[0]) < 0.0001 &&
          Math.abs(coords[1] - firstLeafCoords[1]) < 0.0001
        );
      });

    const onClusterPress = () => {
      console.log(
        '[CustomMap] Cluster pressed: id',
        id,
        'pointCount',
        pointCount,
        'leaves',
        leaves.length,
        'leafEventId',
        leafEventId,
      );

      // If all leaves share same venue or we were able to extract an eventId, treat as marker press
      if (allSameVenue && leaves.length > 0) {
        const eventId = extractEventIdFromFeature(leaves[0]) || leafEventId;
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
      onPress();
    };

    const clusterImageUrl = events.byId?.[leafEventId || '']?.imageUrl;
    // Use stable cluster ID without selection state for proper clustering behavior
    const clusterId = String(id);

    const hasLoaded = loadedClusters.has(clusterId);

    // Disable tracking after load to help clustering work properly
    // Re-enable briefly when selection changes to update visual
    const shouldTrackChanges = !hasLoaded || isClusterSelected;

    return (
      <Marker
        key={`cluster-${clusterId}`}
        coordinate={coordinate}
        onPress={onClusterPress}
        tracksViewChanges={shouldTrackChanges}
        hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
      >
        <ClusterMarker
          pointCount={pointCount}
          selected={isClusterSelected}
          imageUrl={clusterImageUrl}
          onLoadEnd={() => handleClusterLoadEnd(clusterId)}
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
      justPressedMarkerRef.current = true;
      const justPressedTimer = setTimeout(() => {
        if (isMountedRef.current) {
          justPressedMarkerRef.current = false;
        }
      }, 100);
      miscTimersRef.current.push(justPressedTimer);

      // Clear the swipe flag immediately - user has stopped swiping and tapped a marker
      if (props.isUserSwipingRef?.current) {
        console.log('[CustomMap] 🛑 Clearing swipe flag - user tapped marker');
        props.isUserSwipingRef.current = false;
      }

      // Check if marker is in header zone (top area) or carousel zone (bottom area) and needs adjustment
      const event = events.byId[eventId];
      const venue = event?.venueId ? venues.byId[event.venueId] : null;

      if (venue && currentRegionRef.current && ref && typeof ref !== 'function' && ref.current) {
        const { latitude, longitude, latitudeDelta } = currentRegionRef.current;
        const markerLat = Number(venue.latitude);
        const latMin = latitude - latitudeDelta / 2;
        const latMax = latitude + latitudeDelta / 2;

        // Calculate header zone threshold (top area)
        const headerScreenPercentage = HEADER_ZONE_HEIGHT / SCREEN_HEIGHT;
        const headerLatRange = latitudeDelta * headerScreenPercentage;
        const headerZoneBottom = latMax - headerLatRange;

        // Check if marker is in header zone (top area) first
        if (markerLat > headerZoneBottom) {
          console.log('[CustomMap] 📍 Marker in header zone - adjusting map position');

          // Move the map so the marker is centered below the header
          const newLatitude = markerLat - (headerLatRange / 2);

          // Skip if another animation is in progress to prevent IllegalStateException
          if (isMountedRef.current && !isAnimatingRef.current) {
            isAnimatingRef.current = true;
            (ref.current as any).animateToRegion(
              {
                latitude: newLatitude,
                longitude,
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
              setSelectedEventId(eventId);
              setShowEvents(true);

              // Force recalculation of visible events with the new selectedEventId
              if (currentRegionRef.current) {
                const { latitude, longitude, latitudeDelta, longitudeDelta } = currentRegionRef.current;
                // Pass eventId as override since setState is async
                handleRegionChangeGeneric(latitude, longitude, latitudeDelta, longitudeDelta, eventId);
              }
            }
          }, 350);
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

        // Calculate carousel zone threshold (bottom area)
        const carouselScreenPercentage = CAROUSEL_ZONE_HEIGHT / SCREEN_HEIGHT;
        const carouselLatRange = latitudeDelta * carouselScreenPercentage;
        const carouselZoneTop = latMin + carouselLatRange;

        // If marker is in carousel zone (bottom area), move map up to center it better
        if (markerLat < carouselZoneTop) {
          console.log('[CustomMap] 📍 Marker in carousel zone - adjusting map position');

          // Move the map so the marker is centered above the carousel
          const newLatitude = markerLat + (carouselLatRange / 2);

          // Skip if another animation is in progress to prevent IllegalStateException
          if (isMountedRef.current && !isAnimatingRef.current) {
            isAnimatingRef.current = true;
            (ref.current as any).animateToRegion(
              {
                latitude: newLatitude,
                longitude,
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
              setSelectedEventId(eventId);
              setShowEvents(true);

              // Force recalculation of visible events with the new selectedEventId
              // to properly exclude carousel zone after map adjustment
              if (currentRegionRef.current) {
                const { latitude, longitude, latitudeDelta, longitudeDelta } = currentRegionRef.current;
                // Pass eventId as override since setState is async
                handleRegionChangeGeneric(latitude, longitude, latitudeDelta, longitudeDelta, eventId);
              }
            }
          }, 350);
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
      miscTimersRef.current.forEach((timer) => clearTimeout(timer));
      miscTimersRef.current = [];
    };
  }, []);

  if (isHuaweiDevice) {
    return (
      <HuaweiMap
        ref={ref}
        onMarkerPress={onMarkerPress}
        userLocation={userLocation}
        selectedEventId={selectedEventId}
        handleRegionChange={handleRegionChangeGeneric}
        onMapReady={onMapReady}
      />
    );
  }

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
      radius={Platform.OS === 'android' ? 60 : 40}
      maxZoom={16}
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
