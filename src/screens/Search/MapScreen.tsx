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
  const isAdjustingMapRef = useRef(false);
  const hasInitialSelectionRef = useRef(false);
  const isAutoSelectingRef = useRef(false);
  const isUserSwipingRef = useRef(false);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [visibleEvents, setVisibleEvents] = useState<number[]>([]);
  const [showEvents, setShowEvents] = useState(true);
  const { isHuaweiDevice } = useUserStore();
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const pendingLocationRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const { top } = useSafeAreaInsets();

  // Auto-select first event when visible events change
  useEffect(() => {
    // Don't auto-select during map adjustments to avoid confusing the user
    if (isAdjustingMapRef.current) {
      return;
    }

    // Don't show events/carousel until user location has been loaded
    // This prevents carousel from appearing with Greece events, then disappearing when zooming to user location
    if (!userLocation) {
      return;
    }

    if (visibleEvents.length > 0) {
      // Auto-select when no event is selected, or when current selection is not visible
      if (!selectedEventId || !visibleEvents.includes(selectedEventId)) {
        // Mark that this is an auto-selection (not user-initiated from carousel)
        isAutoSelectingRef.current = true;
        // Auto-select first event and show carousel
        setSelectedEventId(visibleEvents[0]);
        setShowEvents(true);
        hasInitialSelectionRef.current = true;
      }
    } else {
      // No visible events, clear selection
      if (selectedEventId) {
        setSelectedEventId(null);
        setShowEvents(false);
      }
    }
  }, [visibleEvents, userLocation]);

  useEffect(() => {
    requestLocationPermission(getUserLocation, undefined, true);
  }, []);

  const animateToUserLocation = (latitude: number, longitude: number) => {
    if (mapRef.current) {
      const region = {
        latitude,
        longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      };

      // Use animateToRegion with a callback to ensure it completes
      (mapRef.current as any).animateToRegion(region, 1000);
    }
  };

  const getUserLocation = async () => {
    try {
      Geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude: Number(position.coords.latitude),
            longitude: Number(position.coords.longitude),
          };

          setUserLocation(location);

          // Store location to animate when map is ready
          pendingLocationRef.current = location;

          // If map is already ready, animate immediately
          if (isMapReady && !isHuaweiDevice) {
            animateToUserLocation(location.latitude, location.longitude);
          }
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

  // Handle map ready event - animate to user location when map loads
  const handleMapReady = () => {
    setIsMapReady(true);

    // If we have a pending location, animate to it now that map is ready
    if (pendingLocationRef.current && !isHuaweiDevice) {
      const location = pendingLocationRef.current;
      // Add small delay to ensure map is fully rendered
      setTimeout(() => {
        animateToUserLocation(location.latitude, location.longitude);
        pendingLocationRef.current = null;
      }, 100);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: top }]}>
      <View style={styles.headerWrapper}>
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
          isAdjustingMapRef={isAdjustingMapRef}
          isAutoSelectingRef={isAutoSelectingRef}
          isUserSwipingRef={isUserSwipingRef}
          isHuaweiDevice={isHuaweiDevice}
          onMapReady={handleMapReady}
        />
        {showEvents && visibleEvents.length > 0 ? (
          <MapsCarousel
            selectedEventId={selectedEventId}
            visibleEvents={visibleEvents}
            mapRef={mapRef}
            setSelectedEventId={setSelectedEventId}
            isProgrammaticScrollRef={isProgrammaticScrollRef}
            isUserSwipingRef={isUserSwipingRef}
            isHuaweiDevice={isHuaweiDevice}
          />
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  headerWrapper: {
    paddingHorizontal: 16,
  },
});

export default MapScreen;
