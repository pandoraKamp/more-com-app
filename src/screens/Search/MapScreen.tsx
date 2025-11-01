import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUserStore } from '@store';
import { requestLocationPermission } from '../../helpers/permissions';

import CustomMap from '@screens/Search/CustomMap';
import MapsCarousel from './MapsCarousel';
import SearchHeader from './SearchHeader';

import { Theme } from '@theme';

const MapScreen = ({ navigation, route }: any) => {
  const redirectUrl = route?.params?.redirectUrl;
  const mapRef = useRef(null);
  const isProgrammaticScrollRef = useRef(false);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [visibleEvents, setVisibleEvents] = useState<number[]>([]);
  const [showEvents, setShowEvents] = useState(true);
  const { isHuaweiDevice } = useUserStore();
  const [userLocation, setUserLocation] = useState(null);
  const { top } = useSafeAreaInsets();

  // Auto-select first event when visible events change
  useEffect(() => {
    if (visibleEvents.length > 0) {
      // If no event is selected or current selection is not visible, select the first visible event
      if (!selectedEventId || !visibleEvents.includes(selectedEventId)) {
        setSelectedEventId(visibleEvents[0]);
        setShowEvents(true);
      }
    } else {
      // No visible events, clear selection
      if (selectedEventId) {
        setSelectedEventId(null);
        setShowEvents(false);
      }
    }
  }, [visibleEvents]);

  useEffect(() => {
    requestLocationPermission(getUserLocation, undefined, true);
  }, []);

  const animateToUserLocation = (latitude: number, longitude: number) => {
    mapRef.current?.animateToRegion({
      latitude,
      longitude,
      latitudeDelta: 0.025,
      longitudeDelta: 0.025,
    });
  };

  const getUserLocation = async () => {
    try {
      Geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: Number(position.coords.latitude),
            longitude: Number(position.coords.longitude),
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

  return (
    <View style={[styles.container, { paddingTop: top }]}>
      <View style={{ paddingHorizontal: 16 }}>
        <SearchHeader
          onPress={() => navigation.navigate('SearchScreen')}
          redirectUrl={redirectUrl}
        />
      </View>
      <View style={{ flex: 1 }}>
        <CustomMap
          ref={mapRef}
          userLocation={userLocation}
          visibleEvents={visibleEvents}
          setVisibleEvents={setVisibleEvents}
          selectedEventId={selectedEventId}
          setSelectedEventId={setSelectedEventId}
          setShowEvents={setShowEvents}
          isProgrammaticScrollRef={isProgrammaticScrollRef}
          isHuaweiDevice={isHuaweiDevice}
        />
        {showEvents && visibleEvents.length > 0 ? (
          <MapsCarousel
            selectedEventId={selectedEventId}
            visibleEvents={visibleEvents}
            mapRef={mapRef}
            setSelectedEventId={setSelectedEventId}
            isProgrammaticScrollRef={isProgrammaticScrollRef}
            isHuaweiDevice={isHuaweiDevice}
          />
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300], zIndex: 20 },
});

export default MapScreen;
