import React, { forwardRef, useState, useEffect, useRef, memo } from 'react';
import { Platform, StyleSheet, Dimensions, InteractionManager, View } from 'react-native';
import MapView from 'react-native-map-clustering';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';

// Module-level: persists the last valid map region across CustomMap unmount/remount.
let _lastRegion: { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number } | null = null;

import { useEventStore, useUserStore } from '@store';
import { useMapRefs } from './hooks/useMapRefs';
import { useMapPoints } from './hooks/useMapPoints';
import { useVisibleEvents } from './hooks/useVisibleEvents';
import { useEdgeMarkerAdjustment } from './hooks/useEdgeMarkerAdjustment';
import { useMarkerPress } from './hooks/useMarkerPress';
import { useClusterRenderer } from './hooks/useClusterRenderer';
import { useEventMarkers } from './hooks/useEventMarkers';

import { GREECE_COORDS } from '../../constants/search';
import { appleMapType, customMapStyle } from '../../constants/mapStyles';

type CustomMapProps = {
  userLocation: { latitude: number; longitude: number } | null;
  visibleEvents: number[];
  filteredEventIds?: number[];
  areaFilter?: (string | number)[];
  isHuaweiDevice: boolean;
  carouselRef?: React.RefObject<<T>(props: React.PropsWithChildren<T>) => React.ReactElement>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  isUserSwipingRef?: React.MutableRefObject<boolean>;
  selectedEventId: number | null;
  setSelectedEventId: (id: number | null) => void;
  setVisibleEvents: (events: number[]) => void;
  setShowEvents: (show: boolean) => void;
  onMapReady?: () => void;
};

const CustomMap = forwardRef<MapView, CustomMapProps>((props, ref) => {
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();
  const { venues, events } = useEventStore();
  const isFocused = useIsFocused();
  const {
    userLocation,
    setVisibleEvents,
    setShowEvents,
    selectedEventId,
    setSelectedEventId,
    onMapReady,
    filteredEventIds,
    areaFilter,
  } = props;
  const fontScale = useUserStore((s) => s.fontScale);
  const SCREEN_HEIGHT = Dimensions.get('window').height;
  // Carousel: height (110-120px) + bottom offset (40px) + actual safe area inset + buffer (40px).
  // The 40px buffer covers the map pin visual height so markers at the bbox boundary
  // aren't clipped by the carousel overlay.
  const CAROUSEL_ZONE_HEIGHT = (Platform.OS === 'android' ? 120 : 110) * fontScale + 40 + bottomInset;
  // Header occupies top area (full-width search bar):
  const HEADER_ZONE_HEIGHT = topInset + 44 + 24;
  // Consider a marker at edge if it's in the outer 40% of visible screen
  const EDGE_THRESHOLD = 0.4;

  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);

  const refs = useMapRefs({ userLocation });

  // Keep refs in sync so timer callbacks always read the latest value
  refs.visibleEventsRef.current = props.visibleEvents;
  refs.filteredEventIdsRef.current = filteredEventIds;

  const points = useMapPoints(filteredEventIds, events, venues, areaFilter);

  const { handleRegionChangeGeneric, handleRegionChange } = useVisibleEvents({
    events,
    venues,
    points,
    visibleEvents: props.visibleEvents,
    selectedEventId,
    userLocation,
    CAROUSEL_ZONE_HEIGHT,
    HEADER_ZONE_HEIGHT,
    SCREEN_HEIGHT,
    setVisibleEvents,
    setSelectedEventId,
    setSelectedVenueId,
    setShowEvents,
    refs: {
      filteredEventIdsRef: refs.filteredEventIdsRef,
      clusterEventIdsRef: refs.clusterEventIdsRef,
      superClusterRef: refs.superClusterRef,
      isAdjustingRef: refs.isAdjustingRef,
      isMarkerPressRef: refs.isMarkerPressRef,
      isAnimatingRef: refs.isAnimatingRef,
      isClusterExpandingRef: refs.isClusterExpandingRef,
      swipeCheckIntervalRef: refs.swipeCheckIntervalRef,
      swipeCheckCleanupTimerRef: refs.swipeCheckCleanupTimerRef,
      isMountedRef: refs.isMountedRef,
      regionChangeTimerRef: refs.regionChangeTimerRef,
      justOpenedCarouselRef: refs.justOpenedCarouselRef,
      justAdjustedMapRef: refs.justAdjustedMapRef,
      initialAnimationCompleteRef: refs.initialAnimationCompleteRef,
      lastAdjustedEventIdRef: refs.lastAdjustedEventIdRef,
      currentRegionRef: refs.currentRegionRef,
      previousRegionRef: refs.previousRegionRef,
      miscTimersRef: refs.miscTimersRef,
    },
    clusterRenderCountRef: refs.clusterRenderCountRef,
    lastRegionChangeTimeRef: refs.lastRegionChangeTimeRef,
  });

  // Stable ref so the effect below always calls the latest handleRegionChangeGeneric
  const handleRegionChangeGenericRef = useRef(handleRegionChangeGeneric);
  handleRegionChangeGenericRef.current = handleRegionChangeGeneric;

  // When the filtered event pool size changes (e.g. filter applied or cleared), immediately
  // recalculate visible events using the current region. Without this, the carousel
  // stays empty until the next user-triggered map movement.
  // Using pool SIZE (primitive) as the dependency — avoids re-firing on new array references
  // with the same content, which would cause an infinite loop.
  const filteredPoolSize = filteredEventIds?.length ?? events.ids.length;
  useEffect(() => {
    const region = refs.currentRegionRef.current;
    if (!region || !region.latitudeDelta || !isFinite(region.latitudeDelta)) return;
    handleRegionChangeGenericRef.current(
      region.latitude,
      region.longitude,
      region.latitudeDelta,
      region.longitudeDelta,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredPoolSize]);

  const mapRef = ref as React.RefObject<MapView>;

  useEdgeMarkerAdjustment({
    mapRef,
    events,
    venues,
    userLocation,
    selectedEventId,
    CAROUSEL_ZONE_HEIGHT,
    HEADER_ZONE_HEIGHT,
    SCREEN_HEIGHT,
    EDGE_THRESHOLD,
    superClusterRef: refs.superClusterRef,
    isUserSwipingRef: props.isUserSwipingRef,
    handleRegionChangeGeneric,
    refs: {
      currentRegionRef: refs.currentRegionRef,
      isMountedRef: refs.isMountedRef,
      isAdjustingRef: refs.isAdjustingRef,
      isAnimatingRef: refs.isAnimatingRef,
      adjustmentTimerRef: refs.adjustmentTimerRef,
      lastAdjustedEventIdRef: refs.lastAdjustedEventIdRef,
      swipeCheckIntervalRef: refs.swipeCheckIntervalRef,
      swipeCheckCleanupTimerRef: refs.swipeCheckCleanupTimerRef,
      miscTimersRef: refs.miscTimersRef,
      justAdjustedMapRef: refs.justAdjustedMapRef,
      initialAnimationCompleteRef: refs.initialAnimationCompleteRef,
      visibleEventsRef: refs.visibleEventsRef,
    },
  });

  const { onMarkerPress, onMapPress } = useMarkerPress({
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
    isUserSwipingRef: props.isUserSwipingRef,
    refs: {
      currentRegionRef: refs.currentRegionRef,
      isMountedRef: refs.isMountedRef,
      isAdjustingRef: refs.isAdjustingRef,
      isAnimatingRef: refs.isAnimatingRef,
      isMarkerPressRef: refs.isMarkerPressRef,
      justPressedMarkerRef: refs.justPressedMarkerRef,
      justOpenedCarouselRef: refs.justOpenedCarouselRef,
      clusterEventIdsRef: refs.clusterEventIdsRef,
      lastTappedClusterCoordRef: refs.lastTappedClusterCoordRef,
      miscTimersRef: refs.miscTimersRef,
      lastMarkerPressTimeRef: refs.lastMarkerPressTimeRef,
      initialAnimationCompleteRef: refs.initialAnimationCompleteRef,
      previousRegionRef: refs.previousRegionRef,
    },
  });

  // Stable string key that changes when the area filter selection changes.
  const areaFilterKey = areaFilter?.join('|') ?? '';

  const { memoizedMarkers, renderUserMarker, mapKey, handleMapReady } = useEventMarkers({
    points,
    events,
    userLocation,
    selectedEventId,
    selectedVenueId,
    onMarkerPress,
    areaFilterKey,
    isMountedRef: refs.isMountedRef,
    onMapReady,
  });

  // When mapKey increments (screen gains focus), memoizedMarkers re-renders with the
  // same marker keys so no MapView remount happens. But the clustering library still
  // needs a region-change event to re-cluster and display markers. We trigger one by
  // animating to a region with a tiny latitudeDelta perturbation (0.01%), which guarantees
  // onRegionChangeComplete fires even on Android where a same-region animate is a no-op.
  // handleRegionChangeGeneric is also called directly to update the carousel immediately.
  useEffect(() => {
    const region = refs.currentRegionRef.current;
    console.log(`[CustomMap] mapKey=${mapKey} effect fired region=${JSON.stringify(region)}`);
    // Guard against undefined/NaN deltas — currentRegionRef may briefly hold only
    // {lat, lng} (no deltas) while the map initialises before the first onRegionChangeComplete.
    if (!region || !region.latitudeDelta || !isFinite(region.latitudeDelta)) return;

    // Update the carousel immediately with the current region.
    handleRegionChangeGenericRef.current(
      region.latitude,
      region.longitude,
      region.latitudeDelta,
      region.longitudeDelta,
    );

    // When _lastRegion is null (e.g. after "Clear all" filters), useInitializeMap will fire
    // animateToUserLocation which triggers its own onRegionChangeComplete — no nudge needed.
    // Nudging here would race with that animation and cause the Maps SDK rendering thread to
    // burst (page fault storm → main thread starvation → ANR).
    if (!_lastRegion) return;

    // Tiny imperceptible nudge ensures onRegionChangeComplete fires on Android (EVP-12419).
    const nudgedRegion = { ...region, latitudeDelta: region.latitudeDelta * 1.0001 };

    if (Platform.OS === 'android') {
      // On Android, useFocusEffect fires at the START of the navigation pop animation.
      // Calling animateToRegion while the screen is still sliding in causes
      // onRegionChangeComplete to be dropped or fire with stale clustering state →
      // bullets disappear until the user manually zooms (EVP-12423).
      // Wait for all interactions (navigation animation) to finish before nudging,
      // and re-read the latest region in case fitToCoordinates updated it in the meantime.
      const task = InteractionManager.runAfterInteractions(() => {
        if (!refs.isMountedRef.current || !mapRef.current) return;
        const latestRegion = refs.currentRegionRef.current;
        if (!latestRegion?.latitudeDelta || !isFinite(latestRegion.latitudeDelta)) return;
        const lateNudge = { ...latestRegion, latitudeDelta: latestRegion.latitudeDelta * 1.0001 };
        (mapRef.current as any).animateToRegion(lateNudge, 1);
      });
      return () => task.cancel();
    }

    (mapRef.current as any)?.animateToRegion(nudgedRegion, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapKey]);

  const renderCluster = useClusterRenderer({
    events,
    venues,
    points,
    selectedEventId,
    selectedVenueId,
    onMarkerPress,
    visibleEvents: props.visibleEvents,
    mapKey,
    refs: {
      superClusterRef: refs.superClusterRef,
      clusterEventIdsRef: refs.clusterEventIdsRef,
      currentRegionRef: refs.currentRegionRef,
      clusterRenderCountRef: refs.clusterRenderCountRef,
    },
  });

  const initialRegion =
    _lastRegion ??
    (userLocation
      ? {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.025,
          longitudeDelta: 0.025,
        }
      : GREECE_COORDS);

  const onRegionChangeComplete = (region) => {
    if (refs.initialAnimationCompleteRef.current) {
      _lastRegion = region;
    }
    handleRegionChange(region);
  };

  return isFocused ? (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFillObject}
      initialRegion={initialRegion}
      showsUserLocation={false}
      renderCluster={renderCluster}
      onRegionChangeComplete={onRegionChangeComplete}
      onMapReady={handleMapReady}
      onPress={onMapPress}
      rotateEnabled={false}
      spiralEnabled={false}
      clusteringEnabled={true}
      superClusterRef={refs.superClusterRef}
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
  ) : null;
});

export default CustomMap;

// Exposed so callers (e.g. FiltersScreen "Clear all") can reset the persisted region,
// ensuring the map returns to user location on the next mount instead of the stale region.
export function resetLastMapRegion() {
  _lastRegion = null;
}

// Returns the current persisted region (null on first-ever visit or after reset).
export function getLastMapRegion() {
  return _lastRegion;
}
