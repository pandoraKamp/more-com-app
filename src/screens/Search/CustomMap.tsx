import { forwardRef, useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView from 'react-native-map-clustering';
import { Marker } from 'react-native-maps';
import Geolocation from 'react-native-geolocation-service';

import { useEventStore } from '@store';
import { requestLocationPermission } from '../../helpers/locationPermissions';

import CustomUserMarker from '@screens/Search/CustomUserMarker';
import HuaweiMap from './HuaweiMap';

import { Theme } from '@theme';
import { GREECE_COORDS } from '../../constants/search';

type CustomMapProps = {
  isHuaweiDevice: boolean;
  selectedEventId: number;
  setSelectedEventId: (id: number) => void;
  flatListRef: React.RefObject<FlatList>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
};

const CustomMap = forwardRef<MapView, CustomMapProps>((props, ref) => {
  const { venues, events } = useEventStore();
  const { isHuaweiDevice, selectedEventId, setSelectedEventId, flatListRef, isProgrammaticScrollRef } = props;
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    requestLocationPermission(getUserLocation);
  }, []);

  const animateToUserLocation = (latitude: number, longitude: number) => {
    setUserLocation({ latitude, longitude });
    ref.current?.animateToRegion(
      {
        latitude,
        longitude,
        latitudeDelta: 0.003,
        longitudeDelta: 0.003,
      },
      1000,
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

    return (
      <Marker key={`cluster-${id}`} coordinate={coordinate} onPress={onPress}>
        <View style={styles.cluster}>
          <Text style={styles.clusterText}>{pointCount}</Text>
        </View>
      </Marker>
    );
  };

  const onMarkerPress = useCallback(
    (eventId: number) => {
      setSelectedEventId(eventId);
      const index = events.ids.findIndex((id) => id === eventId);
      isProgrammaticScrollRef.current = true;
      flatListRef.current?.scrollToIndex({ index, animated: true });
      setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 700);
    },
    [isProgrammaticScrollRef],
  );

  if (isHuaweiDevice) {
    return (
      <HuaweiMap
        ref={ref}
        onMarkerPress={onMarkerPress}
        userLocation={userLocation}
        selectedEventId={selectedEventId}
        setSelectedEventId={setSelectedEventId}
        flatListRef={flatListRef}
        isProgrammaticScrollRef={isProgrammaticScrollRef}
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
    >
      {events.ids.map((eventId) => {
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
              onPress={() => onMarkerPress(eventId)}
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
    backgroundColor: Theme.colors.purple[500],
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
