import React, { useEffect, useRef, useState } from 'react';
import { Platform, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useT } from '@transifex/react';
import MapView from 'react-native-map-clustering';

import { useEventStore } from '@store';

import SearchHeader from './SearchHeader';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';
import { Marker } from 'react-native-maps';
import Geolocation from '@react-native-community/geolocation';

const MapScreen = ({ navigation }) => {
  const t = useT();
  const { venues, events, favorites } = useEventStore();
  const [searchPhrase, setSearchPhrase] = useState<string>(null);
  const [region, setRegion] = useState(null);
  const mapRef = useRef(null);

  const GREECE_COORDS = {
    latitude: 37.9838,
    longitude: 23.7275,
    latitudeDelta: 2.5,
    longitudeDelta: 2.5,
  };

  useEffect(() => {
    Geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        mapRef.current?.animateToRegion(
          {
            latitude,
            longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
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
        <View
          style={{
            backgroundColor: Theme.colors.purple[500],
            borderRadius: 11,
            height: 22,
            width: 22,
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 2,
            borderColor: Theme.colors.white,
          }}
        >
          <Text
            style={{
              color: Theme.colors.white,
              fontSize: Theme.fonts.fontSize.caption,
              fontFamily: Theme.fonts.fontFamily.semibold,
            }}
          >
            {pointCount}
          </Text>
        </View>
      </Marker>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Spacer spacing={24} />
      <View style={styles.header}>
        <IconButton
          size={24}
          name={'chevron-left'}
          color={Theme.colors.darkBlue[900]}
          onPress={() => navigation.goBack()}
        />
        <Spacer spacing={12} horizontal />
        <View style={styles.inputContainer}>
          <IconButton name="search" size={24} color={Theme.colors.darkBlue[900]} />
          {Platform.OS === 'ios' ? <Spacer spacing={4} horizontal /> : null}
          <TextInput
            style={styles.input}
            placeholder={t('Search anything ')}
            placeholderTextColor={Theme.colors.darkBlue[300]}
            onChangeText={(term: string) => {
              setSearchPhrase(term);
            }}
          />
        </View>
      </View>
      <Spacer spacing={24} />
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        initialRegion={GREECE_COORDS}
        showsUserLocation={true}
        renderCluster={renderCluster}
        showsPointsOfInterest={false}
      >
        {events.ids.map((eventId) => {
          const event = events.byId[eventId];
          return event.venueIds?.map((venueId) => {
            const venue = venues.byId[venueId];
            if (!venue) return null;
            return (
              <Marker
                key={`${eventId}_${venueId}`}
                tracksViewChanges={false}
                tracksInfoWindowChanges={false}
                style={{ backgroundColor: Theme.colors.purple[500], height: 15, width: 15, borderRadius: 7.5 }}
                coordinate={{
                  latitude: venue.latitude,
                  longitude: venue.longitude,
                }}
              />
            );
          });
        })}
      </MapView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  inputContainer: {
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
    height: 32,
    width: '90%',
  },
  input: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingVertical: 0,
  },
});

export default MapScreen;
