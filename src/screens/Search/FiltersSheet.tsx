import { forwardRef, useCallback, useMemo, useRef } from 'react';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { Dimensions, Platform, StyleSheet, View } from 'react-native';
import { Dayjs } from 'dayjs';
import { useFormContext } from 'react-hook-form';

import { getSelectedDates } from '../../helpers/calendarUtils';

import Spacer from '@components/Spacer';
import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import FiltersExpandable from './FiltersExpandable';
import { PrimaryButton } from '@components/buttons';

import FilterCalendar from './FilterCalendar';
import { useEventStore } from '@store';

type FiltersSheetProps = {};

type Range = {
  startDate: Dayjs;
  endDate: Dayjs;
};

const FiltersSheet = forwardRef<ActionSheetRef, FiltersSheetProps>((props, ref) => {
  const t = useT();
  const { onDismiss, filteredEvents, setFilteredEvents } = props;
  const { events } = useEventStore();
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? 100 + top + bottom : 32;
  const {
    watch,
    handleSubmit,
    reset,
    getValues,
    formState: { isDirty, dirtyFields },
  } = useFormContext();
  const range = watch('range');
  const initialValuesRef = useRef(getValues());

  const handleCancel = () => {
    //In case the user dismisses the sheet undo all the changes made
    isDirty && reset(initialValuesRef.current, { keepDefaultValues: true });
    onDismiss();
  };

  const filterEvents = (range: Range) => {
    const newEvents = filteredEvents.filter((eventId: number) => {
      const eventDates = events.byId[eventId]?.dates;
      if (!eventDates || eventDates.length === 0) return false;

      return eventDates.some(
        (date: Dayjs) =>
          date.isSame(range.startDate, 'day') ||
          date.isSame(range.endDate, 'day') ||
          (date.isAfter(range.startDate, 'day') && date.isBefore(range.endDate, 'day')),
      );
    });
    setFilteredEvents(newEvents);
  };

  const selectedDates = useMemo(() => getSelectedDates(range), [range]);

  const onSubmit = useCallback(() => {
    filterEvents(range);
    onDismiss();
  }, [range]);

  return (
    <ActionSheet
      ref={ref}
      gestureEnabled
      indicatorStyle={styles.indicator}
      closable={false}
      containerStyle={styles.container}
    >
      <View style={[{ height: screenHeight - extraHeight, paddingHorizontal: 16 }]}>
        <BottomSheetHeader title={t('Filters')} onClose={handleCancel} />
        <FiltersExpandable label={t('When')} selectedValue={selectedDates} defaultValue={'Anytime'}>
          <FilterCalendar />
        </FiltersExpandable>
        <Spacer spacing={8} />
        <FiltersExpandable label={t('Where')} selectedValue={null} defaultValue={'Anywhere'}></FiltersExpandable>
        <Spacer spacing={8} />
        <FiltersExpandable label={t('Facilities')} selectedValue={null} defaultValue={'Any'}></FiltersExpandable>
        <Spacer spacing={8} />
        <FiltersExpandable label={t('Sorting')} selectedValue={null} defaultValue={'Default'}></FiltersExpandable>
      </View>
      <View style={styles.buttonContainer}>
        <PrimaryButton primaryLabel={'Search'} onPress={handleSubmit(onSubmit)} isDisabled={!isDirty} />
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  container: {
    justifyContent: 'space-between',
  },
  indicator: {
    backgroundColor: 'white',
  },
  buttonContainer: {
    paddingBottom: 32,
    paddingHorizontal: 16,
    paddingTop: 24,
  },
});

export default FiltersSheet;
