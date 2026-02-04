import { useFormContext } from 'react-hook-form';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { InteractionManager, Platform, StyleSheet, View } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEventStore, useUserStore } from '@store';
import { requestLocationPermission } from '../../helpers/permissions';
import { useFilteredEvents } from '../../hooks/useFilterEvents';

import CustomMap from '@screens/Search/CustomMap';
import MapsCarousel from './MapsCarousel';
import MapScreenHeader from './MapScreenHeader';

import { FORM_FIELDS, SORTING_VALUES } from '../../constants/search';
import { getNearbyVenues } from '../../helpers/locationUtils';

const MapScreen = ({ navigation, route }: any) => {
  const redirectUrl = route?.params?.redirectUrl;
  const selectedMapCategory = route?.params?.selectedMapCategory || null;
  const mapRef = useRef(null);
  const isProgrammaticScrollRef = useRef(false);
  const isUserSwipingRef = useRef(false);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [visibleEvents, setVisibleEvents] = useState<number[]>([]);
  const [showEvents, setShowEvents] = useState(false);
  const { isHuaweiDevice } = useUserStore();
  const events = useEventStore((state) => state.events);
  const venues = useEventStore((state) => state.venues);
  const selectedTags = useEventStore((state) => state.selectedTags);
  const eventSettings = useEventStore((state) => state.eventSettings);
  const selectedCategory = useEventStore((state) => state.selectedMapCategory);
  const resetFilters = useEventStore((state) => state.resetFilters);
  const setSelectedMapCategory = useEventStore((state) => state.setSelectedMapCategory);

  const { getValues, formState, reset } = useFormContext();
  const [
    range,
    userCoords,
    selectedAreas,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    selectedVenueIds,
    hasSelectedNearMe,
    sorting,
    tags,
  ] = getValues([
    FORM_FIELDS.RANGE,
    FORM_FIELDS.USER_COORDS,
    FORM_FIELDS.SELCTED_AREAS,
    FORM_FIELDS.SELECTED_ACCESSIBILITY,
    FORM_FIELDS.HAS_SELECTED_PARKING,
    FORM_FIELDS.HAS_SELECTED_SEATS,
    FORM_FIELDS.SELECTED_VENUE_IDS,
    FORM_FIELDS.SELECTED_NEAR_ME,
    FORM_FIELDS.SORTING,
    FORM_FIELDS.SELECTED_TAGS,
  ]);
  const nearbyVenueIds = useMemo(
    () => (hasSelectedNearMe ? getNearbyVenues(venues.byId, venues.ids, userCoords, 200) : []),
    [hasSelectedNearMe, userCoords, venues],
  );
  const isAllEvents = useMemo(() => selectedCategory === 'all' || !selectedCategory, [selectedCategory]);
  const filteredEventIds = useFilteredEvents({
    shouldFilter: formState.isSubmitted || !formState.isDirty,
    events,
    venues,
    categoryId: selectedCategory,
    isAllEvents,
    selectedSubCategoryIds: [],
    selectedAreas: [...selectedAreas, ...selectedVenueIds],
    range,
    hasSelectedNearMe,
    nearbyVenues: nearbyVenueIds,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    eventSettings,
    tags: [...selectedTags, ...tags],
    eventIds: visibleEvents,
  });

  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);
  const { top } = useSafeAreaInsets();
  const isMountedRef = useRef(true);
  const animationTimerRef = useRef<NodeJS.Timeout | null>(null);
  // Delay map render on Android to prevent NullPointerException during screen transitions
  const [isScreenReady, setIsScreenReady] = useState(Platform.OS !== 'android');

  useEffect(() => {
    isMountedRef.current = true;
    requestLocationPermission(getUserLocation, undefined, true);

    // On Android, wait for screen transition to complete before rendering the map
    // This prevents NullPointerException in react-native-screens when navigating back quickly
    if (Platform.OS === 'android') {
      const interactionHandle = InteractionManager.runAfterInteractions(() => {
        if (isMountedRef.current) {
          setIsScreenReady(true);
        }
      });
      return () => {
        isMountedRef.current = false;
        interactionHandle.cancel();
        if (animationTimerRef.current) {
          clearTimeout(animationTimerRef.current);
        }
      };
    }

    return () => {
      isMountedRef.current = false;
      if (animationTimerRef.current) {
        clearTimeout(animationTimerRef.current);
      }
    };
  }, []);

  const animateToUserLocation = (latitude: number, longitude: number) => {
    if (mapRef.current && isMountedRef.current) {
      const region = {
        latitude,
        longitude,
        latitudeDelta: 0.025,
        longitudeDelta: 0.025,
      };

      console.log('Animating to user location:', region);
      // Use animateToRegion with a callback to ensure it completes
      (mapRef.current as any).animateToRegion(region, 1000);
    } else {
      console.log('mapRef.current is null or component unmounted, cannot animate');
    }
  };

  // Animate to user location when both map is ready AND location is obtained
  useEffect(() => {
    if (isMapReady && userLocation && mapRef.current) {
      console.log('Both map ready and location available, animating to user location');
      // Small delay to ensure everything is ready
      animationTimerRef.current = setTimeout(() => {
        if (isMountedRef.current && mapRef.current) {
          animateToUserLocation(userLocation.latitude, userLocation.longitude);
        }
      }, 300);
    }
  }, [isMapReady, userLocation]);

  //clear screen filters on unmount
  useEffect(() => {
    reset({
      range: { startDate: null, endDate: null },
      selectedChipId: null,
      selectedAreas: [],
      selectedVenueIds: [],
      selectedNearMe: false,
      userCoords: { altitude: null, latitude: null },
      selectedAccessibility: {
        hasWheelchair: false,
        hasRestroom: false,
        hasRamps: false,
        hasEmergencyExits: false,
        hasElevator: false,
        hasParking: false,
        hasHearingAid: false,
        hasVisualAid: false,
        hasCompanion: false,
        hasServiceDogsAllowed: false,
        hasSubtitles: false,
      },
      hasSelectedParking: null,
      hasSelectedSeats: null,
      sorting: SORTING_VALUES.POPULARITY,
      selectedTags: [],
    });
    resetFilters();
    // Clean up filters when component unmounts
    return () => {
      setSelectedMapCategory('all');
      reset();
      resetFilters();
    };
  }, [reset, resetFilters]);

  const getUserLocation = async () => {
    try {
      Geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude: Number(position.coords.latitude),
            longitude: Number(position.coords.longitude),
          };

          console.log('Got user location:', location);
          setUserLocation(location);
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

  // Handle map ready event
  const handleMapReady = () => {
    console.log('Map ready called');
    setIsMapReady(true);
    // Animation will happen via useEffect when both isMapReady and userLocation are set
  };

  return (
    <View style={styles.container}>
      <View style={{ flex: 1 }}>
        <View style={[styles.headerWrapper, { top }]}>
          <MapScreenHeader
            onSearchPress={() => navigation.navigate('SearchScreen')}
            redirectUrl={redirectUrl}
            selectedMapCategory={selectedMapCategory}
          />
        </View>
        {isScreenReady ? (
          <CustomMap
            ref={mapRef}
            userLocation={userLocation}
            visibleEvents={visibleEvents}
            filteredEventIds={filteredEventIds}
            setVisibleEvents={setVisibleEvents}
            selectedEventId={selectedEventId}
            setSelectedEventId={setSelectedEventId}
            setShowEvents={setShowEvents}
            isProgrammaticScrollRef={isProgrammaticScrollRef}
            isUserSwipingRef={isUserSwipingRef}
            isHuaweiDevice={isHuaweiDevice}
            onMapReady={handleMapReady}
          />
        ) : null}
        {showEvents && filteredEventIds.length > 0 ? (
          <MapsCarousel
            selectedEventId={selectedEventId}
            visibleEvents={filteredEventIds}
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
  container: { flex: 1, backgroundColor: 'transparent' },
  headerWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    zIndex: 1,
  },
});

export default MapScreen;
