import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useT } from '@transifex/react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';
import {
  getSelectedDates,
  getSelectedAccessibility,
  getFormattedAreas,
  getSelectedAreas,
  getFormattedStorting,
} from '../../helpers/search';

import Spacer from '@components/Spacer';
import Header from '@screens/Profile/Header';
import Container from '@components/Container';
import FiltersExpandable from './FiltersExpandable';

import FilterCalendar from './FilterCalendar';
import LocationFilter from './LocationFilter';
import AccessibilityFilter from './AccessibilityFilter';
import SortingFilter from './SortingFilter';
import FilterTags from './FilterTags';
import MapFilterCategories from './MapFilterCategories';
import ButtonPair from '@components/buttons/ButtonPair';

import { FORM_FIELDS, SORTING_VALUES } from '../../constants/search';
import { Theme } from '@theme';
import { SEARCH_ROUTES } from '../../constants/routes';

const FiltersScreen = ({ navigation, route }: any) => {
  const t = useT();
  const { redirectUrl = SEARCH_ROUTES.EXPLORE_SCREEN } = route?.params || {};

  // Use selectors to prevent unnecessary re-renders
  const tags = useEventStore((state) => state.tags);
  const venues = useEventStore((state) => state.venues);
  const setIsCategoryFiltering = useEventStore((state) => state.setIsCategoryFiltering);
  const selectedMapCategories = useEventStore((state) => state.selectedMapCategories);
  const setStoreSelectedMapCategories = useEventStore((state) => state.setSelectedMapCategories);
  const { handleSubmit, reset, watch, getValues, formState } = useFormContext();
  const isMapScreen = redirectUrl === 'MapScreen' || redirectUrl === 'LocationSearchScreen';
  const [
    range,
    areas,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    selectedVenues,
    hasSelectedNearMe,
    sorting,
    selectedTags,
  ] = watch([
    FORM_FIELDS.RANGE,
    FORM_FIELDS.SELCTED_AREAS,
    FORM_FIELDS.SELECTED_ACCESSIBILITY,
    FORM_FIELDS.HAS_SELECTED_PARKING,
    FORM_FIELDS.HAS_SELECTED_SEATS,
    FORM_FIELDS.SELECTED_VENUE_IDS,
    FORM_FIELDS.SELECTED_NEAR_ME,
    FORM_FIELDS.SORTING,
    FORM_FIELDS.SELECTED_TAGS,
  ]);

  const [expandedFilter, setExpandedFilter] = useState<string | null>(null);

  // Store the form values when screen first opens (represents currently applied filters)
  const initialValuesRef = useRef<any>(null);

  useEffect(() => {
    // Capture current form values on mount - these are the currently applied filters
    if (initialValuesRef.current === null) {
      initialValuesRef.current = getValues();
    }
  }, [getValues]);

  const selectedDates = useMemo(() => getSelectedDates(range), [range]);
  const selectedAreas = useMemo(
    () => getSelectedAreas([...areas, ...selectedVenues], venues),
    [areas, selectedVenues, venues],
  );
  const formattedAreas = useMemo(
    () =>
      hasSelectedNearMe && selectedAreas.length === 0
        ? t('Near me')
        : hasSelectedNearMe
        ? t('{selected} selected_multiple', { selected: selectedAreas.length + 1 })
        : getFormattedAreas(selectedAreas),
    [selectedAreas, hasSelectedNearMe],
  );
  const formattedAccessibility = useMemo(
    () => getSelectedAccessibility(hasSelectedParking, hasSelectedSeats, selectedAccessibility),
    [hasSelectedParking, hasSelectedSeats, selectedAccessibility],
  );
  const formattedSorting = useMemo(() => getFormattedStorting(sorting), [sorting]);
  const [selectedMapCategoriesLocal, setSelectedMapCategoriesLocal] = useState<string[]>(selectedMapCategories);

  const hasActiveFilters = useMemo(() => {
    const hasDateFilter = range?.startDate != null || range?.endDate != null;
    const hasAreaFilter = (areas?.length ?? 0) > 0 || (selectedVenues?.length ?? 0) > 0 || !!hasSelectedNearMe;
    const hasAccessibilityFilter = selectedAccessibility ? Object.values(selectedAccessibility).some(Boolean) : false;
    const hasParkingFilter = hasSelectedParking != null;
    const hasSeatsFilter = hasSelectedSeats != null;
    const hasSortingFilter = sorting !== SORTING_VALUES.POPULARITY;
    const hasTagsFilter = (selectedTags?.length ?? 0) > 0;
    return (
      hasDateFilter ||
      hasAreaFilter ||
      hasAccessibilityFilter ||
      hasParkingFilter ||
      hasSeatsFilter ||
      hasSortingFilter ||
      hasTagsFilter ||
      selectedMapCategoriesLocal.length > 0
    );
  }, [
    range,
    areas,
    selectedVenues,
    hasSelectedNearMe,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    sorting,
    selectedTags,
    selectedMapCategoriesLocal,
  ]);

  const handleCancel = useCallback(() => {
    // Clear all filters to default values
    const clearedValues = {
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
    reset(clearedValues);
    // Update initialValuesRef so the beforeRemove listener doesn't restore the old filter values
    initialValuesRef.current = clearedValues;
    if (isMapScreen) {
      setStoreSelectedMapCategories([]);
      // Reset persisted map region so the next map mount returns to user location
      resetLastMapRegion();
    }
    setIsCategoryFiltering(true);
    if (isMapScreen) {
      navigation.navigate(SEARCH_ROUTES.MAP_SCREEN);
    } else {
      navigation.goBack();
    }
  }, [reset, redirectUrl, isMapScreen, setStoreSelectedMapCategories, setIsCategoryFiltering, navigation]);

  const handleSearch = useCallback(() => {
    handleSubmit(() => {})();
    // Update the initial values ref to reflect newly applied filters
    initialValuesRef.current = getValues();
    setIsCategoryFiltering(true);
    navigation.goBack();
  }, [
    handleSubmit,
    getValues,
    navigation,
    setIsCategoryFiltering,
    isMapScreen,
    setStoreSelectedMapCategories,
    selectedMapCategoriesLocal,
  ]);

  const handleLocationSearch = useCallback(() => {
    navigation.navigate(SEARCH_ROUTES.LOCATION_SEARCH);
  }, [navigation]);

  // Reset form to last submitted values when navigating back without submitting
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      // If form is dirty (changed) and user is going back, reset to initial values (currently applied filters)
      if (formState?.isDirty && initialValuesRef.current) {
        reset(initialValuesRef.current);
      }
    });

    return unsubscribe;
  }, [navigation, formState?.isDirty, reset]);

  return (
    <Container containerStyle={styles.container} hasHorizontalPadding={false}>
      <View style={{ paddingHorizontal: 16 }}>
        <Header title={t('Filters')} canGoBack={true} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
        {isMapScreen ? (
          <MapFilterCategories
            selectedCategories={selectedMapCategoriesLocal}
            setSelectedCategories={setSelectedMapCategoriesLocal}
          />
        ) : tags.length > 0 ? (
          <FilterTags />
        ) : null}
        <View style={{ flex: 1, paddingHorizontal: 16 }}>
          <FiltersExpandable
            label={t('When')}
            selectedValue={selectedDates}
            defaultValue={'Anytime'}
            expanded={expandedFilter === 'when'}
            onToggle={() => setExpandedFilter(expandedFilter === 'when' ? null : 'when')}
          >
            <FilterCalendar />
          </FiltersExpandable>
          <Spacer spacing={8} />
          <FiltersExpandable
            label={t('Where')}
            selectedValue={formattedAreas}
            defaultValue={'Anywhere'}
            expanded={expandedFilter === 'where'}
            onToggle={() => setExpandedFilter(expandedFilter === 'where' ? null : 'where')}
          >
            <LocationFilter onPress={handleLocationSearch} />
          </FiltersExpandable>
          <Spacer spacing={8} />
          {!isMapScreen ? (
            <FiltersExpandable
              label={t('Facilities')}
              selectedValue={formattedAccessibility}
              defaultValue={formattedAccessibility ?? 'Any'}
              expanded={expandedFilter === 'facilities'}
              onToggle={() => setExpandedFilter(expandedFilter === 'facilities' ? null : 'facilities')}
            >
              <AccessibilityFilter />
            </FiltersExpandable>
          ) : null}
          <Spacer spacing={8} />
          {!isMapScreen ? (
            <FiltersExpandable
              label={t('Sorting')}
              selectedValue={t(formattedSorting)}
              defaultValue={'Default'}
              expanded={expandedFilter === 'sorting'}
              onToggle={() => setExpandedFilter(expandedFilter === 'sorting' ? null : 'sorting')}
            >
              <SortingFilter />
            </FiltersExpandable>
          ) : null}
        </View>
      </ScrollView>
      <View style={styles.buttonContainer}>
        <ButtonPair
          horizontal
          outline={false}
          secondaryLabel={t('Clear all')}
          primaryLabel={t('Search')}
          onSecondaryPress={handleCancel}
          onPrimaryPress={handleSearch}
          isSecondaryDisabled={!hasActiveFilters}
        />
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.white },
  buttonContainer: {
    paddingTop: 24,
    marginBottom: Platform.OS === 'ios' ? 48 : 32,
    paddingRight: 16,
  },
});

export default FiltersScreen;
