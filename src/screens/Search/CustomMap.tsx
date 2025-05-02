import React from 'react';
import { forwardRef, useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView from 'react-native-map-clustering';
import { Marker } from 'react-native-maps';
import { TCarouselProps } from 'react-native-reanimated-carousel';

import { useEventStore } from '@store';

import CustomUserMarker from '@screens/Search/CustomUserMarker';
import HuaweiMap from './HuaweiMap';

import { Theme } from '@theme';
import { GREECE_COORDS } from '../../constants/search';

type CustomMapProps = {
  userLocation: { latitude: number; longitude: number } | null;
  visibleEvents: number[];
  isHuaweiDevice: boolean;
  carouselRef: React.RefObject<<T>(props: React.PropsWithChildren<TCarouselProps<T>>) => JSX.Element>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  selectedEventId: number;
  setShowEvents: (show: boolean) => void;
  setSelectedEventId: (id: number) => void;
  setVisibleEvents: (events: number[]) => void;
};

const EventMarker = React.memo(({ selected }: { selected: boolean }) => {
  return <View style={selected ? styles.selectedMarker : styles.customMarker} />;
});

const ClusterMarker = React.memo(({ pointCount, selected }: { pointCount: number; selected: boolean }) => {
  return (
    <View style={[styles.cluster, { backgroundColor: selected ? Theme.colors.purple[900] : Theme.colors.purple[500] }]}>
      <Text style={styles.clusterText}>{pointCount}</Text>
    </View>
  );
});

const CustomMap = forwardRef<MapView, CustomMapProps>((props, ref) => {
  const { venues, events } = useEventStore();
  const {
    userLocation,
    setShowEvents,
    visibleEvents,
    setVisibleEvents,
    isHuaweiDevice,
    selectedEventId,
    setSelectedEventId,
    carouselRef,
  } = props;
  const superClusterRef = useRef(null);

  const points = useMemo(() => {
    return events.ids.flatMap((eventId) => {
      const event = events.byId[eventId];
      if (!event?.venueIds) return [];
      return event.venueIds.map((venueId: number) => {
        const venue = venues.byId[venueId];
        if (!venue) return;
        return { eventId, venueId, coordinates: { longitude: venue.longitude, latitude: venue.latitude } };
      });
    });
  }, []);

  useEffect(() => {
    const index = visibleEvents.findIndex((id) => id === selectedEventId);
    if (index !== -1) {
      carouselRef?.current?.scrollTo({ index, animated: true });
    }
  }, [selectedEventId, visibleEvents, carouselRef]);

  const handleRegionChangeGeneric = (latitude, longitude, latitudeDelta, longitudeDelta) => {
    const latMin = latitude - latitudeDelta / 2;
    const latMax = latitude + latitudeDelta / 2;
    const lngMin = longitude - longitudeDelta / 2;
    const lngMax = longitude + longitudeDelta / 2;

    const visibleEventIds = events.ids.filter((eventId) => {
      const event = events.byId[eventId];
      const venueId = event.venueIds?.[0];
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
          key={`marker-${eventId}-${isSelected ? 'selected' : 'default'}`}
          coordinate={coordinates}
          zIndex={index}
          tracksViewChanges={false}
          eventId={eventId}
          venueId={venueId}
          tracksInfoWindowChanges={false}
          onPress={() => onMarkerPress(eventId, venueId)}
        >
          <EventMarker selected={isSelected} />
        </Marker>
      );
    });
  }, [points, selectedEventId]);

  const renderCluster = (cluster) => {
    const { id, geometry, onPress, properties } = cluster;
    const pointCount = properties.point_count;
    const coordinate = {
      latitude: geometry.coordinates[1],
      longitude: geometry.coordinates[0],
    };
    const leaves = superClusterRef?.current.getLeaves(id, Infinity);
    const isClusterSelected = leaves.some((leaf: Leaf) => leaf.properties.eventId === selectedEventId);
    const allSameVenue = leaves.every((leaf) => leaf.properties.venueId === leaves[0].properties.venueId);
    const onClusterPress = () => {
      if (allSameVenue) {
        const { eventId, venueId } = leaves[0].properties;
        onMarkerPress(eventId, venueId);
      } else {
        onPress(cluster);
      }
    };
    return (
      <Marker
        key={`cluster-${id}-${isClusterSelected ? 'selected' : 'default'}`}
        coordinate={coordinate}
        onPress={onClusterPress}
        cluster={true}
        tracksViewChanges={false}
      >
        <ClusterMarker pointCount={pointCount} selected={isClusterSelected} />
      </Marker>
    );
  };

  const onMarkerPress = useCallback((eventId: number, venueId: number) => {
    setSelectedEventId(eventId);
    setShowEvents(true);
  }, []);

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
    >
      {renderMarkers}
      {renderUserMarker}
    </MapView>
  );
});

const styles = {
  cluster: {
    borderRadius: 11,
    height: 22,
    width: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Theme.colors.white,
  },
  clusterText: {
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
  customMarker: {
    height: 15,
    width: 15,
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 7.5,
  },
  selectedMarker: {
    height: 24,
    width: 24,
    backgroundColor: Theme.colors.purple[900],
    borderRadius: 12,
  },
};

export default CustomMap;
