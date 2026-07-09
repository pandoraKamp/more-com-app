import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus, InteractionManager, Platform } from 'react-native';
import FastImage from 'react-native-fast-image';
import Geolocation from 'react-native-geolocation-service';
import { useFocusEffect } from '@react-navigation/native';
import { useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';
import { getLastMapRegion } from '../screens/Search/CustomMap';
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
          const newLat = Number(position.coords.latitude);
          const newLng = Number(position.coords.longitude);
          // Use functional update so we can compare against the previous value.
          // If coords haven't meaningfully changed, return the SAME object reference —
          // this prevents downstream useEffect([userLocation]) hooks from re-firing
          // (and re-triggering animateToUserLocation) every time freezeOnBlur causes
          // the mount effect to run again on screen unfreeze.
          setUserLocation((prev) => {
            if (
              prev &&
              Math.abs(prev.latitude - newLat) < 0.0001 &&
              Math.abs(prev.longitude - newLng) < 0.0001
            ) {
              return prev;
            }
            return { latitude: newLat, longitude: newLng };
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

  // Clear FastImage's decoded-bitmap memory cache when the app is backgrounded.
  // On iOS, EventMarker uses FastImage for marker images — clearing releases decoded
  // bitmaps that are not needed while the app is invisible.
  // On Android, marker images are loaded via Glide (MarkerImageView) — Glide's memory
  // is cleared natively via MainApplication.onTrimMemory/onLowMemory. FastImage.clearMemoryCache()
  // still runs to release any FastImage bitmaps used elsewhere (carousel cards, etc.).
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'background') {
        FastImage.clearMemoryCache();
      }
    });
    return () => subscription.remove();
  }, []);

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

  // When true, region-filter navigation has taken ownership — skip user location animation.
  const suppressUserLocationAnimationRef = useRef(false);

  // Keep latest values in refs so the focus callback below never goes stale.
  const isMapReadyRef = useRef(isMapReady);
  isMapReadyRef.current = isMapReady;
  const userLocationRef = useRef(userLocation);
  userLocationRef.current = userLocation;

  // Re-fire the animation every time MapScreen gains focus, so that "delete filters"
  // (which calls resetLastMapRegion() then navigates back) triggers the zoom-to-user
  // animation even though isMapReady and userLocation haven't changed.
  // Skips on first focus — the initial useEffect below already handles that case.
  const isFirstFocusRef = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (isFirstFocusRef.current) {
        isFirstFocusRef.current = false;
        return;
      }
      if (
        isMapReadyRef.current &&
        userLocationRef.current &&
        mapRef.current &&
        !suppressUserLocationAnimationRef.current &&
        !getLastMapRegion()
      ) {
        // animateToUserLocation(userLocationRef.current.latitude, userLocationRef.current.longitude);
      }
    }, []),
  );

  useEffect(() => {
    // Skip if there is a persisted region — the map will render at _lastRegion directly,
    // so animating to user location would override the region the user was last viewing.
    if (isMapReady && userLocation && mapRef.current && !suppressUserLocationAnimationRef.current && !getLastMapRegion()) {
      animationTimerRef.current = setTimeout(() => {
        if (isMountedRef.current && mapRef.current && !suppressUserLocationAnimationRef.current && !getLastMapRegion()) {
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
    suppressUserLocationAnimationRef,
  };
}
