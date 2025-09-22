import React, { useCallback, useRef, useMemo, useState, useEffect } from 'react';
import { FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useFormContext } from 'react-hook-form';
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native';

import { useEventStore, useUserStore } from '@store';
import { useFilteredEvents } from '../../hooks/useFilterEvents';
import { useSortEvents } from '../../hooks/useSortEvents';
import { getNearbyVenues } from '../../helpers/locationUtils';

import SearchHeader from './SearchHeader';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import ExploreHeader from './ExploreHeader';
import HomeArtCard from '@screens/Home/HomeArtsCard';
import FiltersSheet from './FiltersSheet';

import { Theme } from '@theme';
import { FORM_FIELDS } from '../../constants/search';
import GenericCard from '@screens/Search/GenericCard';
import { useHeartToggle } from '../../hooks/useHeartToggle';
import LoginPrompt from '@screens/Home/LoginPrompt';

type ExploreScreenProps = {
  navigation: any;
  route: {
    params: {
      categoryId: number;
      redirectUrl?: string;
    };
  };
};

const Footer = () => <Spacer spacing={120} />;
const Separator = () => {
  return <Spacer spacing={8} />;
};

const EmptyState = () => {
  const t = useT();

  return (
    <View>
      <Text style={[styles.title, { lineHeight: 24 }]}>{t('There are no results.')}</Text>
      <Text style={styles.subtitle}>{t('Please try again with different filters or keywords.')}</Text>
    </View>
  );
};

const MapButton = () => {
  const { bottom } = useSafeAreaInsets();
  const navigation = useNavigation();
  const t = useT();

  return (
    <TouchableOpacity
      style={[styles.mapButton, { bottom: Platform.OS === 'android' ? 100 : 100 - bottom }]}
      onPress={() => navigation.navigate('MapScreen')}
    >
      <MoreIcons name="location-marker" color={Theme.colors.white} size={24} />
      <Spacer spacing={2} horizontal />
      <Text style={[styles.subCategoryText, styles.mapButtonText]}>{t('View map')}</Text>
    </TouchableOpacity>
  );
};

const ExploreScreen = (props: ExploreScreenProps) => {
  const t = useT();
  const isFocused = useIsFocused();
  const PAGE_SIZE = 50;
  const [page, setPage] = useState(1);
  const { navigation, route } = props;
  const redirectUrl = route.params?.redirectUrl || false;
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
    () => (hasSelectedNearMe ? getNearbyVenues(venues.byId, venues.ids, userCoords, 200) : []),
    [hasSelectedNearMe, userCoords],
  );

  const selectedCities = useMemo(
    () =>
      selectedCity ? [...selectedAreas, ...selectedVenueIds, selectedCity] : [...selectedAreas, ...selectedVenueIds],
    [selectedAreas, selectedVenueIds, selectedCity],
  );

  const resetScreen = useCallback(() => {
    reset();
    resetFilters();
  }, []);

  useFocusEffect(
    useCallback(() => {
      // When screen is focused
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
    }, []),
  );

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', resetScreen);
    return unsubscribe;
  }, [navigation]);

  const filteredEvents = useFilteredEvents({
    shouldFilter: formState.isSubmitted || !formState.isDirty,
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
  const sortedEvents = useSortEvents({ sorting, filteredEvents, events });

  const paginatedEvents = useMemo(() => {
    return sortedEvents.slice(0, page * PAGE_SIZE);
  }, [sortedEvents, page]);

  const onPressFilters = () => {
    actionSheetRef.current?.show();
  };

  const onDismissFilters = () => {
    actionSheetRef.current?.hide();
  };

  const renderEventItem = useCallback(
    ({ item }: { item: number }) => {
      const event = events.byId[item];
      const isFavorite = favourites.ids.includes(item);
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
    [events, favourites, selectedCountry, selectedLanguage],
  );

  return (
    <View style={[styles.container, { paddingTop: top, paddingBottom: bottom }]}>
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 16 }}>
          <SearchHeader onPress={() => navigation.navigate('SearchScreen')} redirectUrl={redirectUrl} />
        </View>
        <ExploreHeader categoryId={categoryId} isAllEvents={isAllEvents} onPressFilters={onPressFilters} />
        <FlatList
          ref={flatListRef}
          data={paginatedEvents}
          onEndReached={() => setPage((p) => p + 1)}
          keyExtractor={(item) => item.toString()}
          renderItem={renderEventItem}
          onEndReachedThreshold={0.5}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={Footer}
          initialNumToRender={20}
          maxToRenderPerBatch={20}
          windowSize={12}
          ListEmptyComponent={EmptyState}
        />
        <MapButton />
      </View>
      <FiltersSheet ref={actionSheetRef} onDismiss={onDismissFilters} />
      <LoginPrompt ref={favsRef} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
  },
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
  mapButtonText: { color: Theme.colors.white, fontFamily: Theme.fonts.fontFamily.semibold },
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
  row: { flexDirection: 'row', alignItems: 'center' },
});

export default ExploreScreen;
