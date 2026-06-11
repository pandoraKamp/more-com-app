import { useEffect, useRef, useState } from 'react';
import { InteractionManager, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';
import { requestLocationPermission } from '../helpers/permissions';
import { SORTING_VALUES } from '../constants/search';

const INITIAL_FORM_VALUES = {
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
};

export function useInitializeMap() {
  const mapRef = useRef<any>(null);
  const isProgrammaticScrollRef = useRef(false);
  const isUserSwipingRef = useRef(false);
  const isMountedRef = useRef(true);
  const animationTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [isScreenReady, setIsScreenReady] = useState(Platform.OS !== 'android');
  const [isMapReady, setIsMapReady] = useState(false);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  const { reset } = useFormContext();
  const resetFilters = useEventStore((state) => state.resetFilters);
  const setSelectedMapCategories = useEventStore((state) => state.setSelectedMapCategories);

  const getUserLocation = () => {
    try {
      Geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: Number(position.coords.latitude),
            longitude: Number(position.coords.longitude),
          });
        },
        () => {},
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );
    } catch {}
  };

  const animateToUserLocation = (latitude: number, longitude: number) => {
    if (mapRef.current && isMountedRef.current) {
      (mapRef.current as any).animateToRegion(
        { latitude, longitude, latitudeDelta: 0.025, longitudeDelta: 0.025 },
        1000,
      );
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    requestLocationPermission(getUserLocation, undefined, true);
    reset(INITIAL_FORM_VALUES);
    reset();
    resetFilters();
    setSelectedMapCategories([]);

    if (Platform.OS === 'android') {
      const interactionHandle = InteractionManager.runAfterInteractions(() => {
        if (isMountedRef.current) setIsScreenReady(true);
      });
      return () => {
        isMountedRef.current = false;
        interactionHandle.cancel();
        if (animationTimerRef.current) clearTimeout(animationTimerRef.current);
        reset();
        resetFilters();
      };
    }

    return () => {
      isMountedRef.current = false;
      if (animationTimerRef.current) clearTimeout(animationTimerRef.current);
      reset();
      resetFilters();
    };
  }, []);

  useEffect(() => {
    if (isMapReady && userLocation && mapRef.current) {
      animationTimerRef.current = setTimeout(() => {
        if (isMountedRef.current && mapRef.current) {
          animateToUserLocation(userLocation.latitude, userLocation.longitude);
        }
      }, 300);
    }
  }, [isMapReady, userLocation]);

  const handleMapReady = () => setIsMapReady(true);

  return {
    mapRef,
    isProgrammaticScrollRef,
    isUserSwipingRef,
    isMountedRef,
    isScreenReady,
    isMapReady,
    userLocation,
    handleMapReady,
  };
}
