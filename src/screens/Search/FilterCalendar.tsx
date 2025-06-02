import dayjs, { Dayjs } from 'dayjs';
import { Calendar } from 'react-native-calendars';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useFormContext, useController } from 'react-hook-form';

import { getMarkedDates, onDayPress } from '../../helpers/calendarUtils';

import Spacer from '@components/Spacer';
import CustomCalendarHeader from './CustomCalendarHeader';
import CalendarChips from './CalendarChips';

import { Theme } from '@theme';

type FilterCalendarProps = {};

const FilterCalendar = (props: FilterCalendarProps) => {
  const [visibleMonth, setVisibleMonth] = useState(dayjs());
  const { width: screenWidth } = useWindowDimensions();
  const { control, setValue } = useFormContext();
  const {
    field: { value, onChange },
  } = useController({ name: 'range', control });

  const onMonthChange = useCallback((month: Dayjs) => {
    const newDate = dayjs(`${month.year}-${month.month}-01`);
    setVisibleMonth(newDate);
  }, []);

  const CustomHeader = useMemo(
    () => () => <CustomCalendarHeader visibleMonth={visibleMonth} setVisibleMonth={setVisibleMonth} />,
    [visibleMonth],
  );

  const markedDates = useMemo(() => getMarkedDates(value, screenWidth), [value, screenWidth]);

  const onDayPressHandler = useCallback(
    (day: { dateString: string }) => {
      setValue('selectedChipId', null, { shouldDirty: true });
      onDayPress(day, value, onChange);
    },
    [value, onChange],
  );

  return (
    <>
      <CalendarChips setVisibleMonth={setVisibleMonth}/>
      <Spacer spacing={12} />
      <Calendar
        key={visibleMonth.format('YYYY-MM')}
        onMonthChange={onMonthChange}
        current={visibleMonth.format('YYYY-MM-DD')}
        style={styles.calendar}
        markingType={'custom'}
        customHeader={CustomHeader}
        hideExtraDays
        markedDates={markedDates}
        theme={{
          weekVerticalMargin: 4,
          textDayFontWeight: '400',
          textDayFontFamily: Theme.fonts.fontFamily.normal,
          textDayFontSize: 14,
          calendarBackground: Theme.colors.grey[100],
        }}
        firstDay={1}
        onDayPress={onDayPressHandler}
      />
    </>
  );
};

const styles = StyleSheet.create({
  calendar: { backgroundColor: Theme.colors.grey[100], borderRadius: 8, padding: 8 },
});

export default FilterCalendar;
