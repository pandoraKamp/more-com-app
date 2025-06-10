import { forwardRef, useCallback, useMemo, useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { Dimensions, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Dayjs } from 'dayjs';
import { useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';
import { getSelectedDates } from '../../helpers/calendarUtils';
import { getFormattedAreas, getSelectedAreas } from '../../helpers/locationUtils';
import { getSelectedAccessibility } from '../../helpers/accessibilityUtils';

import Spacer from '@components/Spacer';
import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import FiltersExpandable from './FiltersExpandable';
import { PrimaryButton } from '@components/buttons';

import FilterCalendar from './FilterCalendar';
import LocationFilter from './LocationFilter';
import LocationSearchScreen from './LocationSearchScreen';
import AccessibilityFilter from './AccessibilityFilter';

type FiltersSheetProps = {};

const FiltersSheet = forwardRef<ActionSheetRef, FiltersSheetProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? top : 16;
  const {
    watch,
    handleSubmit,
    reset,
    getValues,
    formState: { isDirty },
  } = useFormContext();
  const range = watch('range');
  const areas = watch('selectedAreas');
  const selectedAccessibility = watch('selectedAccessibility');
  const hasSelectedParking = watch('hasSelectedParking');
  const hasSelectedSeats = watch('hasSelectedSeats');
  const selectedVenues = watch('selectedVenueIds');
  const hasSelectedNearMe = watch('selectedNearMe');
  const initialValuesRef = useRef(getValues());
  const [isSeaching, setIsSearching] = useState(false);
  const { venues } = useEventStore();

  const handleCancel = () => {
    //In case the user dismisses the sheet undo all the changes made
    isDirty && reset(initialValuesRef.current, { keepDefaultValues: true });
    onDismiss();
  };

  const selectedDates = useMemo(() => getSelectedDates(range), [range]);
  const selectedAreas = getSelectedAreas([...areas, ...selectedVenues], venues);
  const formattedAreas = getFormattedAreas(selectedAreas);
  const formattedAccessibility = getSelectedAccessibility(hasSelectedParking, hasSelectedSeats, selectedAccessibility);

  const onSubmit = useCallback(() => {
    onDismiss();
  }, [range]);

  return (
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
              <FiltersExpandable label={t('When')} selectedValue={selectedDates} defaultValue={'Anytime'}>
                <FilterCalendar />
              </FiltersExpandable>
              <Spacer spacing={8} />
              <FiltersExpandable
                label={t('Where')}
                selectedValue={hasSelectedNearMe ? 'Κοντά μου' : formattedAreas}
                defaultValue={'Anywhere'}
              >
                <LocationFilter onPress={() => setIsSearching(true)} />
              </FiltersExpandable>
              <Spacer spacing={8} />
              <FiltersExpandable
                label={t('Facilities')}
                selectedValue={null}
                defaultValue={formattedAccessibility ?? 'Any'}
              >
                <AccessibilityFilter />
              </FiltersExpandable>
              <Spacer spacing={8} />
              <FiltersExpandable label={t('Sorting')} selectedValue={null} defaultValue={'Default'}></FiltersExpandable>
            </ScrollView>
            <View style={styles.buttonContainer}>
              <PrimaryButton primaryLabel={'Search'} onPress={handleSubmit(onSubmit)} isDisabled={!isDirty} />
            </View>
          </View>
        </>
      ) : (
        <LocationSearchScreen onClose={() => setIsSearching(false)} />
      )}
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  indicator: {
    backgroundColor: 'white',
  },
  buttonContainer: {
    paddingBottom: 32,
    paddingTop: 24,
    alignSelf: 'flex-end',
  },
});

export default FiltersSheet;
