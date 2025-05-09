import { forwardRef, useCallback, useMemo, useState } from 'react';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { Dimensions, Platform, StyleSheet, View } from 'react-native';
import dayjs, { Dayjs } from 'dayjs';
import { useFormContext } from 'react-hook-form';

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
    formState: { isDirty },
  } = useFormContext();
  const range = watch('range');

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

  const getSelectedDates = (range: Range) => {
    if (!range) return null;
    if (!range.startDate) return null;

    const start = dayjs(range.startDate);
    if (!range.endDate) return `${start.format('D MMM YYYY')}`;

    const end = dayjs(range.endDate);
    const sameMonth = start.month() === end.month() && start.year() === end.year();

    if (sameMonth) {
      return `${start.format('D')} - ${end.format('D MMM YYYY')}`;
    } else {
      if (start.format('D') === '1') return `${start.format('MMM')} - ${end.format('D MMM YYYY')}`;
      return `${start.format('D MMM')} - ${end.format('D MMM YYYY')}`;
    }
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
      onClose={onDismiss}
      containerStyle={styles.container}
    >
      <View style={[{ height: screenHeight - extraHeight, paddingHorizontal: 16 }]}>
        <BottomSheetHeader title={t('Filters')} />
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
