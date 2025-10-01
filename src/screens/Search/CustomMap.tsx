import React, { forwardRef, useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import MapView from 'react-native-map-clustering';
import { Marker } from 'react-native-maps';

import { useEventStore } from '@store';

import CustomUserMarker from '@screens/Search/CustomUserMarker';
import HuaweiMap from './HuaweiMap';
import EventMarker from './EventMarker';
import ClusterMarker from './ClusterMarker';

import { GREECE_COORDS } from '../../constants/search';

type CustomMapProps = {
  userLocation: { latitude: number; longitude: number } | null;
  visibleEvents: number[];
  isHuaweiDevice: boolean;
  carouselRef?: React.RefObject<<T>(props: React.PropsWithChildren<T>) => JSX.Element>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  selectedEventId: number | null;
  setSelectedEventId: (id: number | null) => void;
  setVisibleEvents: (events: number[]) => void;
  setShowEvents: (show: boolean) => void;
};

const CustomMap = forwardRef<MapView, CustomMapProps>((props, ref) => {
  const { venues, events } = useEventStore();
  const { userLocation, setVisibleEvents, setShowEvents, isHuaweiDevice, selectedEventId, setSelectedEventId } = props;
  const superClusterRef = useRef(null);

  const points = useMemo(() => {
    return events.ids.flatMap((eventId) => {
      const event = events.byId[eventId];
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

  const handleRegionChangeGeneric = (latitude, longitude, latitudeDelta, longitudeDelta) => {
    const latMin = latitude - latitudeDelta / 2;
    const latMax = latitude + latitudeDelta / 2;
    const lngMin = longitude - longitudeDelta / 2;
    const lngMax = longitude + longitudeDelta / 2;

    const visibleEventIds = events.ids.filter((eventId) => {
      const event = events.byId[eventId];
      if (!event.venueId) return false;
      const venueId = event.venueId;
      const venue = venues.byId[venueId];
      if (!venue) return false;
      return (
        venue.latitude >= latMin && venue.latitude <= latMax && venue.longitude >= lngMin && venue.longitude <= lngMax
      );
    });

    setVisibleEvents((prevVisibleEvents) => {
      const visibleSet = new Set(visibleEventIds);
      const stillVisible = prevVisibleEvents.filter((id) => visibleSet.has(id));
      const newVisible = [...visibleSet].filter((id) => !stillVisible.includes(id));
      if (![...stillVisible, ...newVisible].includes(selectedEventId)) {
        setSelectedEventId(null);
      }
      return [...stillVisible, ...newVisible];
    });
  };

  const handleRegionChange = (region) => {
    const { latitude, longitude, latitudeDelta, longitudeDelta } = region;
    handleRegionChangeGeneric(latitude, longitude, latitudeDelta, longitudeDelta);
  };

  const renderUserMarker = useMemo(() => {
    if (!userLocation) return null;
    return userLocation ? (
      <Marker coordinate={userLocation} zIndex={1000} cluster={false}>
        <CustomUserMarker />
      </Marker>
    ) : null;
  }, [userLocation]);

  const renderMarkers = useMemo(() => {
    return points.map((point, index) => {
      const { eventId, venueId, coordinates } = point;
      const isSelected = selectedEventId === eventId;

      return (
        <Marker
          key={`marker-${eventId}`}
          coordinate={coordinates}
          zIndex={index}
          tracksViewChanges={Platform.OS === 'android'}
          eventId={eventId}
          venueId={venueId}
          tracksInfoWindowChanges={false}
          onPress={() => onMarkerPress(eventId)}
        >
          <EventMarker selected={isSelected} />
        </Marker>
      );
    });
  }, [points, selectedEventId]);

  const renderCluster = useCallback((cluster) => {
    const { id, geometry, onPress, properties } = cluster;
    const pointCount = properties.point_count;
    const coordinate = {
      latitude: geometry.coordinates[1],
      longitude: geometry.coordinates[0],
    };
    const leaves = superClusterRef?.current?.getLeaves(id, Infinity) || [];

    // Temporary debug for Android only
    if (Platform.OS === 'android' && leaves.length > 0) {
      console.log('🔍 Cluster Debug - selectedEventId:', selectedEventId);
      console.log('🔍 Cluster Debug - leaves count:', leaves.length);
      console.log('🔍 Cluster Debug - first leaf keys:', Object.keys(leaves[0]));
      if (leaves[0].properties) {
        console.log('🔍 Cluster Debug - first leaf properties keys:', Object.keys(leaves[0].properties));
      }
    }

    // Try to find the selected event in the cluster using coordinate matching since eventId might not be preserved
    const isClusterSelected = leaves.some((leaf: any) => {
      // First check if eventId exists anywhere in the structure
      if (leaf.properties?.eventId === selectedEventId || leaf.eventId === selectedEventId) {
        return true;
      }

      // Fallback: match by coordinates since we know the selected event's coordinates
      if (selectedEventId) {
        const selectedPoint = points.find(p => p.eventId === selectedEventId);
        if (selectedPoint) {
          const leafCoord = leaf.geometry?.coordinates || leaf.properties?.coordinates;
          if (leafCoord && leafCoord.length >= 2) {
            const coordsMatch =
              Math.abs(leafCoord[1] - selectedPoint.coordinates.latitude) < 0.0001 &&
              Math.abs(leafCoord[0] - selectedPoint.coordinates.longitude) < 0.0001;

            if (Platform.OS === 'android' && coordsMatch) {
              console.log('🎯 Found match by coordinates for eventId:', selectedEventId);
            }
            return coordsMatch;
          }
        }
      }
      return false;
    });

    const allSameVenue = leaves.every(
      (leaf: any) =>
        leaf.properties?.coordinate?.latitude === leaves[0]?.properties?.coordinate?.latitude &&
        leaf.properties?.coordinate?.longitude === leaves[0]?.properties?.coordinate?.longitude,
    );
    const onClusterPress = () => {
      if (allSameVenue && leaves.length > 0) {
        const eventId = leaves[0].properties?.eventId;
        if (eventId) {
          onMarkerPress(eventId);
        }
      } else {
        onPress(cluster);
      }
    };

    if (Platform.OS === 'android') {
      console.log(`🎯 Rendering cluster ${id} with isClusterSelected: ${isClusterSelected}`);
    }

    return (
      <Marker
        key={`cluster-${id}`}
        coordinate={coordinate}
        onPress={onClusterPress}
        tracksViewChanges={true}
      >
        <ClusterMarker
          pointCount={pointCount}
          selected={isClusterSelected}
          key={`cluster-marker-${id}-${isClusterSelected}`}
        />
      </Marker>
    );
  }, [selectedEventId]);

  const onMarkerPress = useCallback((eventId: number) => {
    setSelectedEventId(eventId);
    setShowEvents(true);
  }, [setSelectedEventId, setShowEvents]);

  if (isHuaweiDevice) {
    return (
      <HuaweiMap
        ref={ref}
        onMarkerPress={onMarkerPress}
        userLocation={userLocation}
        selectedEventId={selectedEventId}
        handleRegionChange={handleRegionChangeGeneric}
      />
    );
  }

  const mapStyle = [
    {
      featureType: 'poi',
      elementType: 'all',
      stylers: [{ visibility: 'off' }],
    },
  ];

  return (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFillObject}
      initialRegion={userLocation || GREECE_COORDS}
      showsUserLocation={false}
      renderCluster={renderCluster}
      showsPointsOfInterest={false}
      onRegionChangeComplete={handleRegionChange}
      rotateEnabled={false}
      spiralEnabled={false}
      clusteringEnabled={true}
      superClusterRef={superClusterRef}
      showsBuildings={false}
      moveOnMarkerPress={false}
      customMapStyle={Platform.OS === 'android' ? mapStyle : []}
    >
      {renderMarkers}
      {renderUserMarker}
    </MapView>
  );
});

export default CustomMap;
