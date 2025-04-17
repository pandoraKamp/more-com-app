import { forwardRef, ElementRef, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView from 'react-native-map-clustering';
import { Marker } from 'react-native-maps';
import Geolocation from '@react-native-community/geolocation';

import { useEventStore } from '@store';

import CustomUserMarker from '@screens/Search/CustomUserMarker';

import { Theme } from '@theme';
import { GREECE_COORDS } from '../../constants/search';

type CustomMapProps = {
  selectedEventId: number;
  setSelectedEventId: (id: number) => void;
  flatListRef: React.RefObject<FlatList>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
};

const CustomMap = forwardRef<ElementRef, CustomMapProps>((props, ref) => {
  const { venues, events } = useEventStore();
  const { selectedEventId, setSelectedEventId, flatListRef, isProgrammaticScrollRef } = props;
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    Geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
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
      },
      (error) => console.log('Error getting location:', error),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 1000 },
    );
  }, [Geolocation]);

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

  return (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFillObject}
      initialRegion={GREECE_COORDS}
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
              onPress={() => {
                setSelectedEventId(eventId);
                const index = events.ids.findIndex((id) => id === eventId);
                isProgrammaticScrollRef.current = true;
                flatListRef.current?.scrollToIndex({ index, animated: true });
                setTimeout(() => {
                  isProgrammaticScrollRef.current = false;
                }, 700); 
              }}
            >
              <Pressable style={[styles.customMarker, selectedEventId === eventId ? styles.selectedMarker : null]} />
            </Marker>
          );
        });
      })}
      {userLocation && (
        <Marker coordinate={userLocation} anchor={{ x: 0.5, y: 0.5 }}>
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
