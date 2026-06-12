import React, { useCallback, useMemo, useState, useEffect, MutableRefObject } from 'react';
import { Platform } from 'react-native';
import { Marker } from 'react-native-maps';
import { useFocusEffect } from '@react-navigation/native';

import CustomUserMarker from '@screens/Search/CustomUserMarker';
import EventMarker from '../EventMarker';
import { MapPoint } from './useMapPoints';

type UseEventMarkersParams = {
  points: MapPoint[];
  events: any;
  userLocation: { latitude: number; longitude: number } | null;
  selectedEventId: number | null;
  selectedVenueId: number | null;
  onMarkerPress: (eventId: number, venueId?: number) => void;
  areaFilterKey: string;
  currentRegionRef: MutableRefObject<any>;
  isMountedRef: MutableRefObject<boolean>;
  onMapReady?: () => void;
};

export function useEventMarkers({
  points,
  events,
  userLocation,
  selectedEventId,
  selectedVenueId,
  onMarkerPress,
  areaFilterKey,
  currentRegionRef,
  isMountedRef,
  onMapReady,
}: UseEventMarkersParams) {
  const [mapIsReallyReady, setMapIsReallyReady] = useState(false);
  const [mapKey, setMapKey] = useState(0);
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

  // Memoize markers to prevent unnecessary re-renders and reduce flickering
  // Only regenerate when points, selectedEventId, mapKey, areaFilter, or markerRefreshKey changes
  // Note: Removed currentRegionRef from dependencies because it's a ref and causes unnecessary re-renders
  // The zoom level is already handled via marker keys inside renderMarkers()
  const memoizedMarkers = useMemo(() => {
    if (!mapIsReallyReady) return null;
    return renderMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapIsReallyReady, points.length, selectedEventId, selectedVenueId, mapKey, areaFilterKey, markerRefreshKey]);

  return { memoizedMarkers, renderUserMarker, mapKey, handleMapReady };
}
