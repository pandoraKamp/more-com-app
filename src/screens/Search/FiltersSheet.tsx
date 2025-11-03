import React, { forwardRef, useCallback, useMemo, useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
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
import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import FiltersExpandable from './FiltersExpandable';

import FilterCalendar from './FilterCalendar';
import LocationFilter from './LocationFilter';
import LocationSearchScreen from './LocationSearchScreen';
import AccessibilityFilter from './AccessibilityFilter';
import SortingFilter from './SortingFilter';
import FilterTags from './FilterTags';
import ButtonPair from '@components/buttons/ButtonPair';

import { FORM_FIELDS } from '../../constants/search';

type FiltersSheetProps = {};

const FiltersSheet = forwardRef<ActionSheetRef, FiltersSheetProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;

  // Use selectors to prevent unnecessary re-renders
  const tags = useEventStore((state) => state.tags);
  const venues = useEventStore((state) => state.venues);
  const insets = useSafeAreaInsets();
  const {
    handleSubmit,
    reset,
    getValues,
    watch,
    formState: { isDirty },
  } = useFormContext();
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

  const initialValuesRef = useRef(getValues());
  const [isSeaching, setIsSearching] = useState(false);
  const [expandedFilter, setExpandedFilter] = useState<string | null>(null);

  const selectedDates = useMemo(() => getSelectedDates(range), [range]);
  const selectedAreas = useMemo(
    () => getSelectedAreas([...areas, ...selectedVenues], venues),
    [areas, selectedVenues, venues],
  );
  const formattedAreas = useMemo(() => getFormattedAreas(selectedAreas), [selectedAreas]);
  const formattedAccessibility = useMemo(
    () => getSelectedAccessibility(hasSelectedParking, hasSelectedSeats, selectedAccessibility),
    [hasSelectedParking, hasSelectedSeats, selectedAccessibility],
  );
  const formattedSorting = useMemo(() => getFormattedStorting(sorting), [sorting]);

  const handleDismiss = useCallback(() => {
    onDismiss && onDismiss();
    setExpandedFilter(null);
  }, [onDismiss]);

  const handleCancel = useCallback(() => {
    // Dismiss sheet immediately for better UX
    handleDismiss();
    // Defer reset until after sheet animation completes
    setTimeout(() => {
      isDirty && reset(initialValuesRef.current);
    }, 100);
  }, [isDirty, reset, handleDismiss]);

  const handleSearch = useCallback(() => {
    // Dismiss sheet immediately for better UX
    handleDismiss();
    // Defer form submission until after sheet animation completes
    setTimeout(() => {
      handleSubmit(() => {})();
    }, 100);
  }, [handleDismiss, handleSubmit]);

  return (
    <View style={{ width: '100%' }}>
      <ActionSheet
        ref={ref}
        gestureEnabled={false}
        indicatorStyle={styles.indicator}
        closable={false}
        keyboardHandlerEnabled={false}
        safeAreaInsets={{ top: insets?.top, left: 0, right: 0, bottom: 0 }}
      >
        {!isSeaching ? (
          <>
            <View style={[{ paddingHorizontal: 16, height: '100%' }]}>
              <BottomSheetHeader title={t('Filters')} onClose={handleDismiss} />
              <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
                {tags.length > 0 ? <FilterTags /> : null}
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
                  selectedValue={hasSelectedNearMe ? t('Near me') : formattedAreas}
                  defaultValue={'Anywhere'}
                  expanded={expandedFilter === 'where'}
                  onToggle={() => setExpandedFilter(expandedFilter === 'where' ? null : 'where')}
                >
                  <LocationFilter onPress={() => setIsSearching(true)} />
                </FiltersExpandable>
                <Spacer spacing={8} />
                <FiltersExpandable
                  label={t('Facilities')}
                  selectedValue={formattedAccessibility}
                  defaultValue={formattedAccessibility ?? 'Any'}
                  expanded={expandedFilter === 'facilities'}
                  onToggle={() => setExpandedFilter(expandedFilter === 'facilities' ? null : 'facilities')}
                >
                  <AccessibilityFilter />
                </FiltersExpandable>
                <Spacer spacing={8} />
                <FiltersExpandable
                  label={t('Sorting')}
                  selectedValue={t(formattedSorting)}
                  defaultValue={'Default'}
                  expanded={expandedFilter === 'sorting'}
                  onToggle={() => setExpandedFilter(expandedFilter === 'sorting' ? null : 'sorting')}
                >
                  <SortingFilter />
                </FiltersExpandable>
              </ScrollView>
              <View style={styles.buttonContainer}>
                <ButtonPair
                  horizontal
                  outline={false}
                  secondaryLabel={t('Clear all')}
                  primaryLabel={t('Search')}
                  onSecondaryPress={handleCancel}
                  onPrimaryPress={handleSearch}
                  isSecondaryDisabled={!isDirty}
                />
              </View>
            </View>
          </>
        ) : (
          <LocationSearchScreen onClose={() => setIsSearching(false)} />
        )}
      </ActionSheet>
    </View>
  );
});

const styles = StyleSheet.create({
  indicator: {
    backgroundColor: 'white',
  },
  buttonContainer: {
    paddingTop: 24,
    marginBottom: Platform.OS === 'ios' ? 48 : 32,
  },
});

export default FiltersSheet;
