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
  isMountedRef: MutableRefObject<boolean>;
  onMapReady?: () => void;
};

// Module-level: persists across MapScreen remounts for the lifetime of the JS bundle.
// Each FilterScreen → Search → MapScreen navigation remounts this hook (new component
// instance), resetting useRef(new Set()). A module-level set prevents the tracking
// window from reopening on return visits where all marker images are already cached.
const _seenMarkerIds = new Set<string>();

export function useEventMarkers({
  points,
  events,
  userLocation,
  selectedEventId,
  selectedVenueId,
  onMarkerPress,
  areaFilterKey,
  isMountedRef,
  onMapReady,
}: UseEventMarkersParams) {
  const [mapIsReallyReady, setMapIsReallyReady] = useState(false);
  // Bumped after an area-filter animation settles so memoizedMarkers re-evaluates,
  // propagating any coordinate or prop updates to the native MapView.
  const [markerRefreshKey, setMarkerRefreshKey] = useState(0);
  // Brief window where tracksViewChanges=true so the Maps SDK re-snapshots markers
  // after their async images (MarkerImage native drawable) finish loading.
  // Starts as FALSE — the points effect below enables it only when genuinely new
  // markers appear (not seen in _seenMarkerIds). This prevents the 1500ms tracking
  // window from reopening on every MapScreen remount (each remount previously uploaded
  // ~200 new GL textures to the Maps SDK → GL mtrack grew ~11MB/visit → OOM at ~140MB).
  const [trackingActive, setTrackingActive] = useState(false);


  // Reset tracking window after images have had time to load asynchronously.
  useEffect(() => {
    if (!trackingActive) return;
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        setTrackingActive(false);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [trackingActive]);

  // Re-enable tracking ONLY when points contains genuinely new markers (event+venue
  // pairs not previously seen across all MapScreen mounts in this session).
  // Using module-level _seenMarkerIds so the set survives component remounts.
  useEffect(() => {
    if (points.length === 0) return;
    const hasNewMarkers = points.some((p) => !_seenMarkerIds.has(`${p.eventId}-${p.venueId}`));
    if (hasNewMarkers) {
      setTrackingActive(true);
      // Register all current markers as "seen" so future mounts don't re-track them.
      points.forEach((p) => _seenMarkerIds.add(`${p.eventId}-${p.venueId}`));
    }
  }, [points]);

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
    return (
      <Marker
        key={`user-location`}
        coordinate={userLocation}
        zIndex={1000}
        tracksViewChanges={true}
        // @ts-ignore - cluster prop is supported by react-native-map-clustering but not in TS types
        cluster={false}
      >
        <CustomUserMarker />
      </Marker>
    );
  }, [userLocation]);

  const renderMarkers = () => {
    // Let the clustering library handle all markers - it optimizes rendering internally
    let markersWithImages = 0;
    let markersWithoutImages = 0;

    const markers = points.map((point, index) => {
      const { eventId, venueId, coordinates } = point;
      const event = events?.byId[eventId];
      const isMultiVenue = event?.venueIds?.length > 1;

      // Mirror cluster selection logic: for multi-venue events, if selectedVenueId is null
      // or not part of this event (carousel swipe scenario), select all venue markers for the
      // event. If selectedVenueId IS one of this event's venues, only select the matching marker.
      let isSelected: boolean;
      if (selectedEventId !== eventId) {
        isSelected = false;
      } else if (!isMultiVenue) {
        isSelected = true;
      } else {
        const eventVenueIds: number[] = event?.venueIds || [];
        const isSelectedVenuePartOfEvent = selectedVenueId !== null && eventVenueIds.includes(selectedVenueId);
        isSelected = !isSelectedVenuePartOfEvent || selectedVenueId === venueId;
      }

      const imageUrl = event?.imageUrl;

      // Count markers with/without images
      if (imageUrl) markersWithImages++;
      else markersWithoutImages++;

      // Key includes selection state only — NOT zoom or mapKey.
      // Zoom was removed because area-filter fitToCoordinates changes zoom, causing all 200
      // markers to get new keys → mass unmount+remount → 200 MarkerImageView bitmap allocations
      // → OOM spike, and tracksViewChanges=false on fresh mounts → blank markers.
      // mapKey exclusion is unchanged: it would trigger a full ClusterMapView remount.
      // Selection remounts only 2 markers (prev/next selected), which is acceptable.
      const markerKey = `marker-${eventId}-${venueId}${isSelected ? '-selected' : ''}`;

      const shouldTrack = trackingActive || isSelected;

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

  // Memoize markers to prevent unnecessary re-renders and reduce flickering.
  // Only regenerate when points, selectedEventId, mapKey, areaFilter, or markerRefreshKey changes.
  const memoizedMarkers = useMemo(() => {
    if (!mapIsReallyReady) return null;
    return renderMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapIsReallyReady, points, selectedEventId, selectedVenueId, areaFilterKey, markerRefreshKey, trackingActive]);

  return { memoizedMarkers, renderUserMarker, handleMapReady, trackingActive };
}
