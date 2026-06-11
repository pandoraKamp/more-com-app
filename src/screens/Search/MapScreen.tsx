import { useFormContext } from 'react-hook-form';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InteractionManager, Platform, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Geolocation from 'react-native-geolocation-service';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEventStore, useUserStore } from '@store';
import { requestLocationPermission } from '../../helpers/permissions';
import { useFilteredEvents } from '../../hooks/useFilterEvents';
import { useNearbyEvents } from '../../hooks/useNearbyEvents';

import CustomMap from '@screens/Search/CustomMap';
import MapsCarousel from './MapsCarousel';
import MapScreenHeader from './MapScreenHeader';

import { FORM_FIELDS, SORTING_VALUES } from '../../constants/search';
import { SEARCH_ROUTES } from '../../constants/routes';

const MapScreen = ({ navigation, route }: any) => {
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
  const selectedCategories = useEventStore((state) => state.selectedMapCategories);
  const resetFilters = useEventStore((state) => state.resetFilters);
  const setSelectedMapCategories = useEventStore((state) => state.setSelectedMapCategories);

  const { getValues, formState, reset } = useFormContext();
  const [
    range,
    ,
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
  const { nearbyEvents } = useNearbyEvents();
  const nearbyVenueIds = useMemo(
    () => (hasSelectedNearMe ? nearbyEvents.map((e) => e.venueId) : []),
    [hasSelectedNearMe, nearbyEvents],
  );
  const areaFilter = useMemo(
    () => [...selectedAreas, ...selectedVenueIds, ...(hasSelectedNearMe ? nearbyVenueIds : [])],
    [selectedAreas, selectedVenueIds, hasSelectedNearMe, nearbyVenueIds],
  );
  const isAllEvents = selectedCategories.length === 0;
  // filteredEventIds: stable set of ALL category/filter-matching events (no viewport restriction).
  // This is passed to CustomMap so `points` (and therefore cluster counts) don't change on every pan.
  const filteredEventIds = useFilteredEvents({
    shouldFilter: formState.isSubmitted || !formState.isDirty,
    events,
    venues,
    categoryId: '',
    isAllEvents,
    categoryIds: selectedCategories,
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
    // eventIds intentionally omitted — using all events so the map marker set is stable
  });

  // carouselEventIds: the viewport-visible subset of filteredEventIds — what the carousel shows.
  // visibleEvents (state set by CustomMap's handleRegionChangeGeneric) holds events in the viewport.
  // We intersect with filteredEventIds to ensure only category/filter-matching events appear.
  const filteredSet = useMemo(() => new Set(filteredEventIds), [filteredEventIds]);
  const carouselEventIds = useMemo(
    () => visibleEvents.filter((id) => filteredSet.has(id)),
    [visibleEvents, filteredSet],
  );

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

      // Use animateToRegion with a callback to ensure it completes
      (mapRef.current as any).animateToRegion(region, 1000);
    }
  };

  // Pending area-filter region: set when filter changes, consumed when screen is focused.
  // Storing it in a ref (instead of animating immediately) prevents animating while the
  // MapView is off-screen, which would silently complete without firing onRegionChangeComplete
  // and leave the native map in a state where newly committed markers are never redrawn.
  const pendingAreaRegionRef = useRef<{ latitude: number; longitude: number }[] | null>(null);
  const isScreenFocusedRef = useRef(true); // MapScreen starts focused
  const prevAreaFilterRef = useRef<(string | number)[]>([]);
  const areaFilterInitializedRef = useRef(false);

  // Track screen focus so we know whether it's safe to animate immediately.
  useFocusEffect(
    useCallback(() => {
      isScreenFocusedRef.current = true;
      // Fire any animation that was deferred while the screen was off-screen.
      if (pendingAreaRegionRef.current && mapRef.current && isMapReady) {
        const coordinates = pendingAreaRegionRef.current;
        pendingAreaRegionRef.current = null;
        // Small delay to let the navigation transition finish before animating.
        const t = setTimeout(() => {
          if (isMountedRef.current && mapRef.current) {
            (mapRef.current as any).fitToCoordinates(coordinates, {
              edgePadding: { top: 120, right: 50, bottom: 80, left: 50 },
              animated: true,
            });
          }
        }, 300);
        return () => {
          clearTimeout(t);
          isScreenFocusedRef.current = false;
        };
      }
      return () => {
        isScreenFocusedRef.current = false;
      };
    }, [isMapReady]),
  );

  // When areaFilter changes, compute the bounding region and either animate immediately
  // (if the screen is focused) or defer to the next focus event.
  useEffect(() => {
    if (!isMapReady) return;

    // Skip the first time — user-location animation handles the initial position.
    if (!areaFilterInitializedRef.current) {
      areaFilterInitializedRef.current = true;
      prevAreaFilterRef.current = areaFilter;
      return;
    }

    const prev = prevAreaFilterRef.current;
    const changed = areaFilter.length !== prev.length || areaFilter.some((id, i) => id !== prev[i]);
    prevAreaFilterRef.current = areaFilter;

    if (!changed || areaFilter.length === 0) return;

    const areaFilterSet = new Set(areaFilter);
    const matchingVenues = venues.ids
      .map((id) => venues.byId[id])
      .filter(
        (venue) =>
          venue?.latitude != null &&
          venue?.longitude != null &&
          (areaFilterSet.has(venue.area) ||
            areaFilterSet.has(venue.city) ||
            areaFilterSet.has(venue.id) ||
            areaFilterSet.has(venue.areaId)),
      );

    if (matchingVenues.length === 0) return;

    const coordinates = matchingVenues
      .map((v) => ({ latitude: Number(v.latitude), longitude: Number(v.longitude) }))
      .filter((c) => c.latitude >= 34.8 && c.latitude <= 42.0 && c.longitude >= 19.6 && c.longitude <= 29.7);

    if (coordinates.length === 0) return;

    if (isScreenFocusedRef.current && mapRef.current) {
      // Screen is visible — small delay to let any ongoing navigation transition settle.
      setTimeout(() => {
        if (isMountedRef.current && mapRef.current) {
          (mapRef.current as any).fitToCoordinates(coordinates, {
            edgePadding: { top: 120, right: 50, bottom: 80, left: 50 },
            animated: true,
          });
        }
      }, 300);
    } else {
      // Screen is off-screen — defer to next focus event.
      pendingAreaRegionRef.current = coordinates as any;
    }
  }, [areaFilter, isMapReady]);

  // When "near me" is selected, fit the map to the nearby venue coordinates.
  useEffect(() => {
    if (!hasSelectedNearMe || !isMapReady || nearbyEvents.length === 0) return;
    const coordinates = nearbyEvents
      .map((e) => ({ latitude: e.latitude, longitude: e.longitude }))
      .filter((c) => c.latitude >= 34.8 && c.latitude <= 42.0 && c.longitude >= 19.6 && c.longitude <= 29.7);
    if (coordinates.length === 0) return;
    if (isScreenFocusedRef.current && mapRef.current) {
      setTimeout(() => {
        if (isMountedRef.current && mapRef.current) {
          (mapRef.current as any).fitToCoordinates(coordinates, {
            edgePadding: { top: 120, right: 50, bottom: 80, left: 50 },
            animated: true,
          });
        }
      }, 1000);
    } else {
      pendingAreaRegionRef.current = coordinates as any;
    }
  }, [hasSelectedNearMe, nearbyEvents, isMapReady]);

  // Animate to user location when both map is ready AND location is obtained
  useEffect(() => {
    if (isMapReady && userLocation && mapRef.current) {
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
    reset();
    resetFilters();
    setSelectedMapCategories([]);
  }, []);

  //clear screen filters on unmount
  useEffect(() => {
    // Clean up filters when component unmounts
    return () => {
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

          setUserLocation(location);
        },
        () => {},
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );
    } catch {}
  };

  // Handle map ready event
  const handleMapReady = () => {
    setIsMapReady(true);
    // Animation will happen via useEffect when both isMapReady and userLocation are set
  };

  return (
    <View style={styles.container}>
      <View style={{ flex: 1 }}>
        <View style={[styles.headerWrapper, { top }]}>
          <MapScreenHeader onSearchPress={() => navigation.navigate(SEARCH_ROUTES.SEARCH_SCREEN)} />
        </View>
        {isScreenReady ? (
          <CustomMap
            ref={mapRef}
            userLocation={userLocation}
            visibleEvents={visibleEvents}
            filteredEventIds={filteredEventIds}
            areaFilter={areaFilter}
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
        {showEvents && carouselEventIds.length > 0 ? (
          <MapsCarousel
            selectedEventId={selectedEventId}
            visibleEvents={carouselEventIds}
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
