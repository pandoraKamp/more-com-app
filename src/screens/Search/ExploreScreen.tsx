import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, StyleSheet, Text, TouchableOpacity, SafeAreaView, View } from 'react-native';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useFormContext } from 'react-hook-form';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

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
import { VenueEntity } from '../../types/events';

type ExploreScreenProps = {
  navigation: any;
  route: {
    params: {
      categoryId: number;
      fromHome?: boolean;
    };
  };
};

const ExploreScreen = (props: ExploreScreenProps) => {
  const t = useT();
  const { navigation, route } = props;
  const fromHome = route.params?.fromHome;
  const categoryId = route.params?.categoryId;
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const { bottom } = useSafeAreaInsets();
  const { selectedLanguage, selectedCountry } = useUserStore();
  const {
    selectedSubCategoryIds,
    addSubCategory,
    removeSubCategory,
    events,
    venues,
    favorites,
    categories,
    subCategories,
    setSelectedSubCategoryIds,
    setSelectedKeyWord,
    selectedCity,
    setSelectedCity,
  } = useEventStore((state) => ({
    selectedSubCategoryIds: state.selectedSubCategoryIds,
    addSubCategory: state.addSubCategory,
    removeSubCategory: state.removeSubCategory,
    events: state.events,
    venues: state.venues,
    favorites: state.favorites,
    categories: state.categories,
    subCategories: state.subCategories,
    setSelectedSubCategoryIds: state.setSelectedSubCategoryIds,
    setSelectedKeyWord: state.setSelectedKeyWord,
    selectedCity: state.selectedCity,
    setSelectedCity: state.setSelectedCity,
  }));

  const isAllEvents = useMemo(() => categoryId === 100, [categoryId]);
  const { reset, watch, setValue } = useFormContext();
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
  ] = watch([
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
  const nearbyVenues = getNearbyVenues(venues.byId, venues.ids, userCoords, 200);
  const nearbyVenueIds = useMemo(() => nearbyVenues.map((venue: VenueEntity) => venue.id), [nearbyVenues]);
  const selectedCities = useMemo(
    () =>
      selectedCity ? [...selectedAreas, ...selectedVenueIds, selectedCity] : [...selectedAreas, ...selectedVenueIds],
    [selectedAreas, selectedVenueIds, selectedCity],
  );

  useFocusEffect(
    useCallback(() => {
      // When screen is focused
      Intercom.setLauncherVisibility(Visibility.GONE);
      return () => {
        // When screen is unfocused (navigated away from)
        reset();
        //reset keywords filters
        setSelectedSubCategoryIds([]);
        setSelectedKeyWord(null);
        setSelectedCity(null);
      };
    }, []),
  );

  const filteredEvents = useFilteredEvents({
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
    tags,
  });

  const sortedEvents = useSortEvents({ sorting, filteredEvents, events });

  const handleAdd = (id: number) => {
    addSubCategory(id);
  };

  const handleRemove = (id: number) => {
    removeSubCategory(id);
  };

  const onPressFilters = () => {
    actionSheetRef.current?.show();
  };

  const onDismissFilters = () => {
    actionSheetRef.current?.hide();
  };

  const Header = useMemo(
    () => () =>
      (
        <ExploreHeader
          categoryId={categoryId}
          selectedSubCategoryIds={selectedSubCategoryIds}
          isAllEvents={isAllEvents}
          onAddSubCategory={handleAdd}
          onRemoveSubCategory={handleRemove}
          onPressFilters={onPressFilters}
        />
      ),
    [isAllEvents, categories, subCategories, categoryId, selectedSubCategoryIds],
  );

  const renderEventItem = useMemo(
    () =>
      ({ item }: { item: number }) => {
        const event = events.byId[item];

        return (
          <HomeArtCard
            imageUrl={event.imageUrl}
            title={event.name}
            date={event.date}
            venue={event.venue}
            isFavorite={favorites.includes(item)}
            isLoading={false}
            style={{ width: '100%' }}
            url={`https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}/${event.redirectUrl}`}
          />
        );
      },
    [filteredEvents, events],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={8} />;
    },
    [],
  );

  const Footer = useMemo(
    () => () => {
      return <Spacer spacing={120} />;
    },
    [],
  );

  const MapButton = useMemo(
    () => () => {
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
    },
    [],
  );

  const EmptyState = useMemo(
    () => () =>
      (
        <View>
          <Text style={[styles.title, { lineHeight: 24 }]}>{t('There are no results.')}</Text>
          <Text style={styles.subtitle}>{t('Please try again with different filters or keywords.')}</Text>
        </View>
      ),
    [],
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 16 }}>
          <SearchHeader onPress={() => navigation.navigate('SearchScreen')} fromHome={fromHome} />
        </View>
        <Header />
        <FlatList
          style={{ paddingHorizontal: 16 }}
          keyExtractor={(item) => item}
          data={sortedEvents}
          renderItem={renderEventItem}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={Separator}
          ListFooterComponent={Footer}
          ListEmptyComponent={EmptyState}
        />
        <MapButton />
      </View>
      <FiltersSheet ref={actionSheetRef} onDismiss={onDismissFilters} />
    </SafeAreaView>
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
