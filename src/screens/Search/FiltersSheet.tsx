import React, { forwardRef, useCallback, useMemo, useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { Dimensions, Platform, ScrollView, StyleSheet, View } from 'react-native';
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
import { PrimaryButton } from '@components/buttons';

import FilterCalendar from './FilterCalendar';
import LocationFilter from './LocationFilter';
import LocationSearchScreen from './LocationSearchScreen';
import AccessibilityFilter from './AccessibilityFilter';
import SortingFilter from './SortingFilter';
import FilterTags from './FilterTags';

import { FORM_FIELDS } from '../../constants/search';

type FiltersSheetProps = {};

const FiltersSheet = forwardRef<ActionSheetRef, FiltersSheetProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;

  // Use selectors to prevent unnecessary re-renders
  const tags = useEventStore((state) => state.tags);
  const venues = useEventStore((state) => state.venues);
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? top + bottom : 16;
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

  const handleCancel = () => {
    //In case the user dismisses the sheet undo all the changes made
    isDirty && reset(initialValuesRef.current);
    onDismiss();
  };

  const selectedDates = useMemo(() => getSelectedDates(range), [range]);
  const selectedAreas = useMemo(() => getSelectedAreas([...areas, ...selectedVenues], venues), [areas, selectedVenues, venues]);
  const formattedAreas = useMemo(() => getFormattedAreas(selectedAreas), [selectedAreas]);
  const formattedAccessibility = useMemo(
    () => getSelectedAccessibility(hasSelectedParking, hasSelectedSeats, selectedAccessibility),
    [hasSelectedParking, hasSelectedSeats, selectedAccessibility]
  );
  const formattedSorting = useMemo(() => getFormattedStorting(sorting), [sorting]);

  const onSubmit = useCallback(() => {
    onDismiss();
  }, [range]);

  return (
    <View style={{ width: '100%' }}>
      <ActionSheet
        ref={ref}
        gestureEnabled={false}
        indicatorStyle={styles.indicator}
        closable={false}
        keyboardHandlerEnabled={false}
      >
        {!isSeaching ? (
          <>
            <View style={[{ height: screenHeight - extraHeight, paddingHorizontal: 16 }]}>
              <BottomSheetHeader title={t('Filters')} onClose={handleCancel} />
              <ScrollView showsVerticalScrollIndicator={false}>
                {tags.length > 0 ? <FilterTags /> : null}
                <FiltersExpandable label={t('When')} selectedValue={selectedDates} defaultValue={'Anytime'}>
                  <FilterCalendar />
                </FiltersExpandable>
                <Spacer spacing={8} />
                <FiltersExpandable
                  label={t('Where')}
                  selectedValue={hasSelectedNearMe ? t('Near me') : formattedAreas}
                  defaultValue={'Anywhere'}
                >
                  <LocationFilter onPress={() => setIsSearching(true)} />
                </FiltersExpandable>
                <Spacer spacing={8} />
                <FiltersExpandable
                  label={t('Facilities')}
                  selectedValue={formattedAccessibility}
                  defaultValue={formattedAccessibility ?? 'Any'}
                >
                  <AccessibilityFilter />
                </FiltersExpandable>
                <Spacer spacing={8} />
                <FiltersExpandable label={t('Sorting')} selectedValue={t(formattedSorting)} defaultValue={'Default'}>
                  <SortingFilter />
                </FiltersExpandable>
              </ScrollView>
              <View style={styles.buttonContainer}>
                <PrimaryButton primaryLabel={'Search'} onPress={handleSubmit(onSubmit)} isDisabled={!isDirty} />
                <Spacer spacing={32} />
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
    alignSelf: 'flex-end',
  },
});

export default FiltersSheet;
