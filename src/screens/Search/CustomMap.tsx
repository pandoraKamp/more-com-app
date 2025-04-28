import { forwardRef, useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView from 'react-native-map-clustering';
import { Marker } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';
import { TCarouselProps } from 'react-native-reanimated-carousel';

import { useEventStore } from '@store';
import { requestLocationPermission } from '../../helpers/locationPermissions';

import CustomUserMarker from '@screens/Search/CustomUserMarker';
import HuaweiMap from './HuaweiMap';

import { Theme } from '@theme';
import { GREECE_COORDS } from '../../constants/search';

type CustomMapProps = {
  visibleEvents: number[];
  isHuaweiDevice: boolean;
  carouselRef: React.RefObject<<T>(props: React.PropsWithChildren<TCarouselProps<T>>) => JSX.Element>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  selectedEventId: number;
  showEvents: boolean;
  setShowEvents: (show: boolean) => void;
  setSelectedEventId: (id: number) => void;
  setVisibleEvents: (events: number[]) => void;
};

const CustomMap = forwardRef<MapView, CustomMapProps>((props, ref) => {
  const { venues, events } = useEventStore();
  const {
    showEvents,
    setShowEvents,
    visibleEvents,
    setVisibleEvents,
    isHuaweiDevice,
    selectedEventId,
    setSelectedEventId,
    carouselRef,
  } = props;
  const [userLocation, setUserLocation] = useState(null);
  const [selectedVenueId, setSelectedVenueId] = useState(undefined);

  useEffect(() => {
    requestLocationPermission(getUserLocation);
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

    const nearbyEvents = events.ids.filter((eventId) => {
      const event = events.byId[eventId];
      const venueId = event.venueIds?.[0];
      const venue = venues.byId[venueId];
      if (!venue) return false;

      return (
        venue.latitude >= latMin && venue.latitude <= latMax && venue.longitude >= lngMin && venue.longitude <= lngMax
      );
    });

    setVisibleEvents(nearbyEvents);
  };

  const handleRegionChange = (region) => {
    const { latitude, longitude, latitudeDelta, longitudeDelta } = region;
    handleRegionChangeGeneric(latitude, longitude, latitudeDelta, longitudeDelta);
  };
  const animateToUserLocation = (latitude: number, longitude: number) => {
    ref.current?.animateToRegion(
      {
        latitude,
        longitude,
        latitudeDelta: 0.15,
        longitudeDelta: 0.15,
      },
      100,
    );
  };

  const getUserLocation = async () => {
    try {
      Geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          !isHuaweiDevice ? animateToUserLocation(position?.coords.latitude, position.coords.longitude) : null;
        },
        (error) => {
          console.log(error.code, error.message);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );
    } catch (error) {
      console.log('Error getting location from Huawei HMS:', error);
    }
  };

  const renderCluster = (cluster) => {
    const { id, geometry, onPress, properties } = cluster;
    const pointCount = properties.point_count;
    const coordinate = {
      latitude: geometry.coordinates[1],
      longitude: geometry.coordinates[0],
    };
    const selectedVenue = events.byId[selectedEventId]?.venueIds?.[0];
    const isClusterSelected = geometry.coordinates[1].toFixed(4) === venues.byId[selectedVenue]?.latitude?.toString();

    return (
      <Marker key={`cluster-${id}`} coordinate={coordinate} onPress={onPress}>
        <View
          style={[
            { backgroundColor: isClusterSelected ? Theme.colors.purple[900] : Theme.colors.purple[500] },
            styles.cluster,
          ]}
        >
          <Text style={styles.clusterText}>{pointCount}</Text>
        </View>
      </Marker>
    );
  };

  const onMarkerPress = useCallback((eventId: number, venueId: number) => {
    setSelectedEventId(eventId);
    setSelectedVenueId(venueId);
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
      spiralEnabled={false}
    >
      {events.ids.map((eventId, index) => {
        const event = events.byId[eventId];
        return event.venueIds?.map((venueId: number) => {
          const venue = venues.byId[venueId];
          if (!venue) return null;
          return (
            <Marker
              key={`${eventId}_${venueId}`}
              tracksViewChanges={false}
              tracksInfoWindowChanges={false}
              coordinate={{
                latitude: venue.latitude,
                longitude: venue.longitude,
              }}
              onPress={() => onMarkerPress(eventId, venueId)}
            >
              <Pressable style={[styles.customMarker, selectedEventId === eventId ? styles.selectedMarker : null]} />
            </Marker>
          );
        });
      })}
      {userLocation && (
        <Marker coordinate={userLocation}>
          <CustomUserMarker />
        </Marker>
      )}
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
  customMarker: { backgroundColor: Theme.colors.purple[500], height: 15, width: 15, borderRadius: 7.5 },
  selectedMarker: {
    backgroundColor: Theme.colors.purple[900],
    borderRadius: 12,
    height: 24,
    width: 24,
  },
};

export default CustomMap;
