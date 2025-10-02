import React, { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useFormContext } from 'react-hook-form';
import { useIsFocused, useFocusEffect } from '@react-navigation/native';
import Animated from 'react-native-reanimated';

import { useEventStore, useUserStore } from '@store';
import { useFilteredEvents } from '../../hooks/useFilterEvents';
import { useSortEvents } from '../../hooks/useSortEvents';
import { getNearbyVenues } from '../../helpers/locationUtils';

import AnimatedHeader from './AnimatedHeader';
import Spacer from '@components/Spacer';
import FiltersSheet from './FiltersSheet';
import { Theme } from '@theme';
import { FORM_FIELDS } from '../../constants/search';
import GenericCard from '@screens/Search/GenericCard';
import { useHeartToggle } from '../../hooks/useHeartToggle';
import LoginPrompt from '@screens/Home/LoginPrompt';
import MapButton from './MapButton';
import ExploreSkeleton from './EmploreSkeleton';

const PAGE_SIZE = 50;

const Footer = () => <Spacer spacing={120} />;
const Separator = () => <Spacer spacing={8} />;

const EmptyState = () => {
  const t = useT();
  return (
    <View>
      <Text style={[styles.title, { lineHeight: 24 }]}>{t('There are no results.')}</Text>
      <Text style={styles.subtitle}>{t('Please try again with different filters or keywords.')}</Text>
    </View>
  );
};

const ExploreScreen = ({ route, navigation }: any) => {
  const t = useT();
  const redirectUrl = route?.params?.redirectUrl || false;
  const previousCategory = route?.params?.previousCategory;
  const isFocused = useIsFocused();
  const flatListRef = useRef<FlatList<number>>(null);
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const favsRef = useRef<ActionSheetRef>(null);
  const { top, bottom } = useSafeAreaInsets();
  const { selectedLanguage, selectedCountry } = useUserStore();
  const categoryId = useEventStore((state) => state.selectedCategory);
  const selectedSubCategoryIds = useEventStore((state) => state.selectedSubCategoryIds);
  const events = useEventStore((state) => state.events);
  const venues = useEventStore((state) => state.venues);
  const favourites = useEventStore((state) => state.favourites);
  const selectedTags = useEventStore((state) => state.selectedTags);
  const selectedCity = useEventStore((state) => state.selectedCity);
  const resetFilters = useEventStore((state) => state.resetFilters);
  const { onHeartPress } = useHeartToggle({
    onAuthRequired: () => favsRef.current?.show(),
  });
  const isAllEvents = useMemo(() => categoryId === 'all', [categoryId]);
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
    () => (isFocused && hasSelectedNearMe ? getNearbyVenues(venues.byId, venues.ids, userCoords, 200) : []),
    [isFocused, hasSelectedNearMe, userCoords, venues],
  );

  const selectedCities = useMemo(
    () =>
      isFocused && selectedCity
        ? [...selectedAreas, ...selectedVenueIds, selectedCity]
        : [...selectedAreas, ...selectedVenueIds],
    [isFocused, selectedAreas, selectedVenueIds, selectedCity],
  );

  // Restore previous category when navigating back
  useEffect(() => {
    return () => {
      if (previousCategory) {
        useEventStore.getState().setSelectedCategory(previousCategory);
      }
    };
  }, [previousCategory]);

  const resetScreen = useCallback(() => {
    reset();
    resetFilters();
  }, [reset, resetFilters]);

  // Reset scroll position when screen is focused
  useFocusEffect(
    useCallback(() => {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
    }, []),
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', resetScreen);
    return unsubscribe;
  }, [navigation]);

  // Defer filtering until after initial render
  const [shouldRunFiltering, setShouldRunFiltering] = useState(false);

  useEffect(() => {
    if (isFocused) {
      // Defer filtering to next frame to allow navigation to complete
      requestAnimationFrame(() => {
        setShouldRunFiltering(true);
      });
    } else {
      setShouldRunFiltering(false);
    }
  }, [isFocused]);

  // Only run expensive filtering and sorting when screen is focused AND ready
  const filteredEvents = useFilteredEvents({
    shouldFilter: shouldRunFiltering && (formState.isSubmitted || !formState.isDirty),
    events,
    venues,
    categoryId,
    isAllEvents,
    selectedSubCategoryIds,
    selectedAreas: selectedCities,
    range,
    hasSelectedNearMe,
    nearbyVenues: nearbyVenueIds,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    tags: [...selectedTags, ...tags],
  });
  const sortedEvents = useSortEvents({ sorting, filteredEvents: shouldRunFiltering ? filteredEvents : [], events });

  const [page, setPage] = useState(1);
  const paginatedEvents = useMemo(() => sortedEvents.slice(0, page * PAGE_SIZE), [sortedEvents, page]);

  // Show placeholder skeleton items while filtering
  const displayData = shouldRunFiltering ? paginatedEvents : [1, 2, 3, 4, 5, 6, 7];

  const [scrollHandler, setScrollHandler] = useState<any>(null);

  const onPressFilters = () => actionSheetRef.current?.show();
  const onDismissFilters = () => actionSheetRef.current?.hide();

  const renderItem = useCallback(
    ({ item }: { item: number }) => {
      if (!isFocused) return null;

      const event = events.byId[item];
      if (!event) return null;

      const isFavorite = favourites.ids?.includes(item);
      const url = `https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}/tickets${
        event.redirectUrl
      }`;

      return (
        <GenericCard
          id={item}
          imageUrl={event.imageUrl}
          title={event.name}
          dates={event.dates}
          venue={event.venue}
          isFavorite={isFavorite}
          isLoading={false}
          style={{ width: '100%' }}
          url={url}
          onHeartPress={onHeartPress}
        />
      );
    },
    [isFocused, events, favourites, selectedCountry, selectedLanguage, onHeartPress],
  );

  if (!shouldRunFiltering && isFocused) {
    return <ExploreSkeleton />;
  }

  return (
    <View style={[styles.container, { paddingTop: top, paddingBottom: bottom }]}>
      <View style={{ flex: 1 }}>
        <AnimatedHeader
          navigation={navigation}
          redirectUrl={redirectUrl}
          categoryId={categoryId}
          isAllEvents={isAllEvents}
          onPressFilters={onPressFilters}
          onScrollHandler={setScrollHandler}
        />

        <Animated.FlatList
          ref={flatListRef}
          data={displayData}
          bounces={false}
          keyExtractor={(item) => item.toString()}
          renderItem={renderItem}
          onEndReached={() => setPage((p) => p + 1)}
          onEndReachedThreshold={0.5}
          contentContainerStyle={{
            paddingHorizontal: 16,
          }}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={Footer}
          initialNumToRender={20}
          maxToRenderPerBatch={20}
          windowSize={12}
          ListEmptyComponent={EmptyState}
          onScroll={scrollHandler}
          scrollEventThrottle={32}
        />

        <MapButton />
      </View>
      <FiltersSheet ref={actionSheetRef} onDismiss={onDismissFilters} />
      <LoginPrompt ref={favsRef} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  mapButton: {
    position: 'absolute',
    right: 16,
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 24,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  mapButtonText: { color: Theme.colors.white, fontFamily: Theme.fonts.fontFamily.semibold, includeFontPadding: false },
  subCategoryText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 18,
    color: Theme.colors.darkBlue[900],
  },
});

export default ExploreScreen;
