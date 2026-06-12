import React, { forwardRef, useState } from 'react';
import { Platform, StyleSheet, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView from 'react-native-map-clustering';

import { useEventStore } from '@store';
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
  const { bottom: bottomInset } = useSafeAreaInsets();
  const { venues, events } = useEventStore();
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

  const SCREEN_HEIGHT = Dimensions.get('window').height;
  // Carousel: height (110-120px) + bottom offset (40px) + actual safe area inset + small buffer (10px)
  const CAROUSEL_ZONE_HEIGHT = (Platform.OS === 'android' ? 120 : 110) + 40 + bottomInset + 10;
  // Header occupies top area:
  // - Safe area top (notch/dynamic island): varies by device
  // - Search header height: ~50-60px
  // Total: ~100-120px to be safe
  const HEADER_ZONE_HEIGHT = 120;
  // Consider a marker at edge if it's in the outer 20% of visible screen
  const EDGE_THRESHOLD = 0.2;

  const [selectedVenueId, setSelectedVenueId] = useState<number | null>(null);

  const refs = useMapRefs({ userLocation });

  // Keep refs in sync so timer callbacks always read the latest value
  refs.visibleEventsRef.current = props.visibleEvents;
  refs.filteredEventIdsRef.current = filteredEventIds;

  const points = useMapPoints(filteredEventIds, events, venues, areaFilter);

  const { handleRegionChangeGeneric, handleRegionChange } = useVisibleEvents({
    events,
    venues,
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
    visibleEvents: props.visibleEvents,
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
      visibleEventsRef: refs.visibleEventsRef,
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
    currentRegionRef: refs.currentRegionRef,
    isMountedRef: refs.isMountedRef,
    onMapReady,
  });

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
  );
});

export default CustomMap;
