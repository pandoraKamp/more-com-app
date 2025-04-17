import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useT } from '@transifex/react';
import MapView from 'react-native-map-clustering';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Marker } from 'react-native-maps';
import Geolocation from '@react-native-community/geolocation';

import { useEventStore } from '@store';

import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';
import CustomUserMarker from './CustomUserMarker';
import HomeArtCard from '@screens/Home/HomeArtsCard';

import { Theme } from '@theme';

const MapScreen = ({ navigation }) => {
  const t = useT();
  const { venues, events, favorites } = useEventStore();
  const [searchPhrase, setSearchPhrase] = useState<string>(null);
  const [userLocation, setUserLocation] = useState(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const mapRef = useRef(null);
  const flatListRef = useRef(null);
  const CARD_WIDTH = 0.8 * Dimensions.get('window').width;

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
        setUserLocation({ latitude, longitude });
        mapRef.current?.animateToRegion(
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

  const onViewRef = useRef(({ viewableItems }) => {
    const firstItem = viewableItems[0]?.item;
    if (!firstItem) return;

    const event = events.byId[firstItem];
    const venueId = event.venueIds?.[0];
    const venue = venues.byId[venueId];

    if (venue && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: venue.latitude,
          longitude: venue.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        },
        500,
      );
      setSelectedEventId(firstItem);
    }
  });

  const renderEventItem = useMemo(
    () =>
      ({ item }: { item: string }) => {
        const event = events.byId[item];

        return (
          <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(300)}>
            <HomeArtCard
              imageUrl={event.imageUrl}
              title={event.name}
              date={event.date}
              venue={event.venue}
              isFavorite={favorites.includes(item)}
              isLoading={false}
            />
          </Animated.View>
        );
      },
    [events],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={8} horizontal />;
    },
    [],
  );

  const HeaderFooter = useMemo(
    () => () => {
      return <Spacer spacing={16} horizontal />;
    },
    [],
  );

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
      <View style={{ flex: 1 }}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
          initialRegion={GREECE_COORDS}
          showsUserLocation={false}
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
                  coordinate={{
                    latitude: venue.latitude,
                    longitude: venue.longitude,
                  }}
                  onPress={() => {
                    setSelectedEventId(eventId);
                    const index = events.ids.findIndex((id) => id === eventId);
                    flatListRef.current?.scrollToIndex({ index, animated: true });
                  }}
                >
                  <Pressable
                    style={[styles.customMarker, selectedEventId === eventId ? styles.selectedMarker : null]}
                  />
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
        <View style={styles.floatingList} pointerEvents="box-none">
          <FlatList
            ref={flatListRef}
            keyExtractor={(item) => item}
            viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
            onViewableItemsChanged={onViewRef.current}
            data={events.ids}
            renderItem={renderEventItem}
            ItemSeparatorComponent={Separator}
            ListHeaderComponent={HeaderFooter}
            ListFooterComponent={HeaderFooter}
            horizontal
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            getItemLayout={(data, index) => ({
              length: CARD_WIDTH,
              offset: CARD_WIDTH * index + index * 8,
              index,
            })}
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300], zIndex: 20 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, zIndex: 10 },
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
  floatingList: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  selectedMarker: {
    backgroundColor: Theme.colors.purple[900],
    borderRadius: 12,
    height: 24,
    width: 24,
  },
});

export default MapScreen;
