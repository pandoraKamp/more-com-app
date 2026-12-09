import React, { useCallback, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFormContext } from 'react-hook-form';

import { useEventStore, useUserStore } from '@store';
import { useFilteredEvents } from '../../hooks/useFilterEvents';
import { useInitializeMap } from '../../hooks/useInitializeMap';
import { useFilterByRegion } from '../../hooks/useFilterByRegion';
import { useNearbyEvents } from '../../hooks/useNearbyEvents';

import CustomMap from '@screens/Search/CustomMap';
import MapsCarousel from './MapsCarousel';
import MapScreenHeader from './MapScreenHeader';
import FiltersButton from './FiltersButton';
import MapFiltersOverlay from './MapFiltersOverlay';

import { Theme } from '@theme';
import { FORM_FIELDS } from '../../constants/search';
import { SEARCH_ROUTES } from '../../constants/routes';

const MapScreen = ({ navigation }: any) => {
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [visibleEvents, setVisibleEvents] = useState<number[]>([]);
  const [showEvents, setShowEvents] = useState(false);
  const [searchRowHeight, setSearchRowHeight] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [submittedAreaFilter, setSubmittedAreaFilter] = useState<(string | number)[]>([]);
  const { isHuaweiDevice } = useUserStore();
  const events = useEventStore((state) => state.events);
  const venues = useEventStore((state) => state.venues);
  const selectedTags = useEventStore((state) => state.selectedTags);
  const eventSettings = useEventStore((state) => state.eventSettings);
  const selectedCategories = useEventStore((state) => state.selectedMapCategories);

  const { formState, getValues } = useFormContext();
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
    suppressUserLocationAnimationRef,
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

  useFilterByRegion({ mapRef, isMountedRef, isMapReady, areaFilter: submittedAreaFilter, venues, suppressUserLocationAnimationRef });

  const isAllEvents = selectedCategories.length === 0;

  // filteredEventIds: stable set of ALL category/filter-matching events (no viewport restriction).
  // This is passed to CustomMap so `points` (and therefore cluster counts) don't change on every pan.
  const filteredEventIds = useFilteredEvents({
    shouldFilter: true,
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
    tags: tags ?? [],
    scopeTags: selectedTags,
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

  // Keep the last non-empty carousel IDs so the carousel never unmounts due to a transient
  // empty state (e.g. supercluster momentarily returning 0 events mid-animation).
  // The carousel only fully unmounts when showEvents becomes false (map tap / clear).
  const stableCarouselRef = useRef<number[]>([]);
  const stableCarouselEventIds = useMemo(() => {
    if (carouselEventIds.length > 0) {
      stableCarouselRef.current = carouselEventIds;
      return carouselEventIds;
    }
    return stableCarouselRef.current;
  }, [carouselEventIds]);

  const handleFiltersPress = useCallback(() => {
    setShowEvents(false);
    setSelectedEventId(null);
    setShowFilters(true);
  }, []);

  const searchSubmittedRef = useRef(false);

  const handleFiltersClose = useCallback(() => {
    if (!searchSubmittedRef.current) {
      setSubmittedAreaFilter([]);
    }
    searchSubmittedRef.current = false;
    setShowFilters(false);
  }, []);

  const handleFiltersSearch = useCallback(() => {
    const [areas, venueIds, nearMe] = getValues([
      FORM_FIELDS.SELCTED_AREAS,
      FORM_FIELDS.SELECTED_VENUE_IDS,
      FORM_FIELDS.SELECTED_NEAR_ME,
    ]);
    const committed = [...(areas ?? []), ...(venueIds ?? []), ...(nearMe ? nearbyVenueIds : [])];
    setSubmittedAreaFilter(committed);
    searchSubmittedRef.current = true;
  }, [getValues, nearbyVenueIds]);

  const handleLocationSearch = useCallback(() => {
    navigation.navigate(SEARCH_ROUTES.LOCATION_SEARCH);
  }, [navigation]);

  const { top } = useSafeAreaInsets();

  const handleSearchRowLayout = useCallback((e: LayoutChangeEvent) => {
    setSearchRowHeight(e.nativeEvent.layout.height);
  }, []);

  // filtersTop: 24px gap below safe area + search row height + 16px gap
  const filtersTop = top + 24 + searchRowHeight + 16;

  return (
    <View style={styles.container}>
      <View style={{ flex: 1 }}>
        <View style={[styles.searchRowWrapper, { top: top + 24 }]} onLayout={handleSearchRowLayout}>
          <MapScreenHeader onSearchPress={() => navigation.navigate(SEARCH_ROUTES.SEARCH_SCREEN)} />
        </View>
        {searchRowHeight > 0 ? (
          <View style={[styles.filtersWrapper, { top: filtersTop }]}>
            <FiltersButton
              onPress={handleFiltersPress}
              style={styles.filtersButton}
              dotStyle={styles.dotMarker}
              includeMapCategories
            />
          </View>
        ) : null}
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
        {stableCarouselEventIds.length > 0 ? (
          <MapsCarousel
            selectedEventId={selectedEventId}
            visibleEvents={showEvents ? stableCarouselEventIds : []}
            mapRef={mapRef}
            setSelectedEventId={setSelectedEventId}
            isProgrammaticScrollRef={isProgrammaticScrollRef}
            isUserSwipingRef={isUserSwipingRef}
            isHuaweiDevice={isHuaweiDevice}
          />
        ) : null}
        {showFilters ? (
          <MapFiltersOverlay onClose={handleFiltersClose} onLocationSearch={handleLocationSearch} onSearch={handleFiltersSearch} />
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'transparent' },
  searchRowWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    zIndex: 1,
  },
  filtersWrapper: {
    position: 'absolute',
    right: 16,
    zIndex: 1,
  },
  filtersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 12,
    paddingVertical: 4,
    borderRadius: 24,
    backgroundColor: Theme.colors.white,
    shadowColor: Theme.colors.black,
    shadowOffset: { height: 2, width: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 4,
  },
  dotMarker: {
    height: 4,
    width: 4,
    borderRadius: 2,
    backgroundColor: Theme.colors.purple[500],
    position: 'absolute',
    top: 4,
    right: 12,
  },
});

export default MapScreen;
