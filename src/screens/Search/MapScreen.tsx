import { useFormContext } from 'react-hook-form';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEventStore, useUserStore } from '@store';
import { useFilteredEvents } from '../../hooks/useFilterEvents';
import { useInitializeMap } from '../../hooks/useInitializeMap';
import { useFilterByRegion } from '../../hooks/useFilterByRegion';
import { useNearbyEvents } from '../../hooks/useNearbyEvents';

import CustomMap from '@screens/Search/CustomMap';
import MapsCarousel from './MapsCarousel';
import MapScreenHeader from './MapScreenHeader';

import { FORM_FIELDS } from '../../constants/search';
import { SEARCH_ROUTES } from '../../constants/routes';

const MapScreen = ({ navigation }: any) => {
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [visibleEvents, setVisibleEvents] = useState<number[]>([]);
  const [showEvents, setShowEvents] = useState(false);
  const { isHuaweiDevice } = useUserStore();
  const events = useEventStore((state) => state.events);
  const venues = useEventStore((state) => state.venues);
  const selectedTags = useEventStore((state) => state.selectedTags);
  const eventSettings = useEventStore((state) => state.eventSettings);
  const selectedCategories = useEventStore((state) => state.selectedMapCategories);

  const { getValues, formState } = useFormContext();
  const [
    range,
    ,
    selectedAreas,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    selectedVenueIds,
    hasSelectedNearMe,
    ,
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

  const {
    mapRef,
    isProgrammaticScrollRef,
    isUserSwipingRef,
    isMountedRef,
    isScreenReady,
    isMapReady,
    userLocation,
    handleMapReady,
  } = useInitializeMap();

  const { nearbyEvents } = useNearbyEvents();

  const nearbyVenueIds = useMemo(
    () => (hasSelectedNearMe ? nearbyEvents.map((e) => e.venueId) : []),
    [hasSelectedNearMe, nearbyEvents],
  );

  const areaFilter = useMemo(
    () => [...selectedAreas, ...selectedVenueIds, ...(hasSelectedNearMe ? nearbyVenueIds : [])],
    [selectedAreas, selectedVenueIds, hasSelectedNearMe, nearbyVenueIds],
  );

  useFilterByRegion({ mapRef, isMountedRef, isMapReady, areaFilter, venues });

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

  const { top } = useSafeAreaInsets();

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
