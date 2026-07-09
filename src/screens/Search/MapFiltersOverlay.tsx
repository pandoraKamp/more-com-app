import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';
import {
  getSelectedDates,
  getSelectedAccessibility,
  getFormattedAreas,
  getSelectedAreas,
  getFormattedStorting,
} from '../../helpers/search';
import { resetLastMapRegion } from './CustomMap';

import Spacer from '@components/Spacer';
import Header from '@screens/Profile/Header';
import Container from '@components/Container';
import FiltersExpandable from './FiltersExpandable';
import FilterCalendar from './FilterCalendar';
import LocationFilter from './LocationFilter';
import MapFilterCategories from './MapFilterCategories';
import ButtonPair from '@components/buttons/ButtonPair';

import { FORM_FIELDS, SORTING_VALUES } from '../../constants/search';
import { Theme } from '@theme';

type Props = {
  onClose: () => void;
  onLocationSearch: () => void;
  onSearch?: () => void;
};

const MapFiltersOverlay = ({ onClose, onLocationSearch, onSearch }: Props) => {
  const t = useT();
  const venues = useEventStore((state) => state.venues);
  // Read initial categories once without creating a Zustand subscription.
  // A subscription here causes the overlay to re-render when handleSearch calls
  // setStoreSelectedMapCategories, which resets Android Pressable touch state mid-press.
  const setStoreSelectedMapCategories = useEventStore((state) => state.setSelectedMapCategories);
  const { reset, watch, getValues } = useFormContext();

  const [
    range,
    areas,
    selectedAccessibility,
    hasSelectedParking,
    hasSelectedSeats,
    selectedVenues,
    hasSelectedNearMe,
    sorting,
  ] = watch([
    FORM_FIELDS.RANGE,
    FORM_FIELDS.SELCTED_AREAS,
    FORM_FIELDS.SELECTED_ACCESSIBILITY,
    FORM_FIELDS.HAS_SELECTED_PARKING,
    FORM_FIELDS.HAS_SELECTED_SEATS,
    FORM_FIELDS.SELECTED_VENUE_IDS,
    FORM_FIELDS.SELECTED_NEAR_ME,
    FORM_FIELDS.SORTING,
  ]);

  const [expandedFilter, setExpandedFilter] = useState<string | null>(null);
  const [selectedMapCategoriesLocal, setSelectedMapCategoriesLocal] = useState<string[]>(
    () => useEventStore.getState().selectedMapCategories,
  );

  // Keep a ref in sync so handleSearch can be a stable useCallback without
  // selectedMapCategoriesLocal as a dep (which would recreate it on every category tap).
  const selectedMapCategoriesLocalRef = useRef(selectedMapCategoriesLocal);
  useEffect(() => {
    selectedMapCategoriesLocalRef.current = selectedMapCategoriesLocal;
  }, [selectedMapCategoriesLocal]);

  const initialValuesRef = useRef<any>(null);

  useEffect(() => {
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

  const hasActiveFilters = useMemo(() => {
    const hasDateFilter = range?.startDate != null || range?.endDate != null;
    const hasAreaFilter = (areas?.length ?? 0) > 0 || (selectedVenues?.length ?? 0) > 0 || !!hasSelectedNearMe;
    const hasAccessibilityFilter = selectedAccessibility ? Object.values(selectedAccessibility).some(Boolean) : false;
    const hasParkingFilter = hasSelectedParking != null;
    const hasSeatsFilter = hasSelectedSeats != null;
    const hasSortingFilter = sorting !== SORTING_VALUES.POPULARITY;
    return (
      hasDateFilter ||
      hasAreaFilter ||
      hasAccessibilityFilter ||
      hasParkingFilter ||
      hasSeatsFilter ||
      hasSortingFilter ||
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
    selectedMapCategoriesLocal,
  ]);

  const handleCancel = useCallback(() => {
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
    initialValuesRef.current = clearedValues;
    setStoreSelectedMapCategories([]);
    resetLastMapRegion();
    onClose();
  }, [reset, setStoreSelectedMapCategories, onClose]);

  // Stable callback — uses refs so it never needs to be recreated.
  // Recreating onPrimaryPress on every render resets Pressable touch state on Android.
  const handleSearch = useCallback(() => {
    initialValuesRef.current = getValues();
    setStoreSelectedMapCategories(selectedMapCategoriesLocalRef.current);
    onSearch?.();
    onClose();
  }, [getValues, setStoreSelectedMapCategories, onSearch, onClose]);

  // Stable callback — no formState dependency to avoid re-renders on isDirty changes.
  const handleBack = useCallback(() => {
    if (initialValuesRef.current) {
      reset(initialValuesRef.current);
    }
    onClose();
  }, [reset, onClose]);

  // Register Android hardware back button handler
  useEffect(() => {
    if (Platform.OS === 'android') {
      const handler = () => {
        handleBack();
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', handler);
      return () => {
        sub.remove();
      };
    }
  }, []); 

  return (
    <View style={[StyleSheet.absoluteFillObject, styles.overlayRoot]}>
      <Container containerStyle={styles.container} hasHorizontalPadding={false}>
        <View style={{ paddingHorizontal: 16 }}>
          <Header title={t('Filters')} canGoBack={true} onBack={handleBack} />
        </View>
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <MapFilterCategories
            selectedCategories={selectedMapCategoriesLocal}
            setSelectedCategories={setSelectedMapCategoriesLocal}
          />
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
              <LocationFilter onPress={onLocationSearch} />
            </FiltersExpandable>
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
    </View>
  );
};

const styles = StyleSheet.create({
  overlayRoot: { zIndex: 20, elevation: 20 },
  container: { flex: 1, backgroundColor: Theme.colors.white, zIndex: 2 },
  buttonContainer: {
    paddingTop: 24,
    marginBottom: Platform.OS === 'ios' ? 48 : 32,
    paddingRight: 16,
  },
});

export default React.memo(MapFiltersOverlay);
