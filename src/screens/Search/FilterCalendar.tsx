import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { Calendar } from 'react-native-calendars';
import dayjs from 'dayjs';

import Spacer from '@components/Spacer';
import CustomCalendarHeader from './CustomCalendarHeader';
import CalendarChips from './CalendarChips';

import { Theme } from '@theme';

type FilterCalendarProps = {};

const FilterCalendar = (props: FilterCalendarProps) => {
  const { range, setRange } = props;
  const [visibleMonth, setVisibleMonth] = useState(dayjs());

  const onMonthChange = (month) => {
    const newDate = dayjs(`${month.year}-${month.month}-01`);
    setVisibleMonth(newDate);
  };

  const CustomHeader = useMemo(
    () => () => <CustomCalendarHeader visibleMonth={visibleMonth} setVisibleMonth={setVisibleMonth} />,
    [visibleMonth],
  );

  const getDayCellMetrics = useCallback(() => {
    const screenWidth = useWindowDimensions().width;
    const calendarPadding = 2 * 16;
    const totalDaysInWeek = 7;

    const availableWidth = screenWidth - calendarPadding * 2;
    const dayCellSize = Math.floor(availableWidth / totalDaysInWeek);
    const overlap = Math.ceil((availableWidth % totalDaysInWeek) / (totalDaysInWeek - 1));

    return { dayCellSize, overlap };
  }, []);

  const getMarkedDates = useCallback(() => {
    const today = dayjs().format('YYYY-MM-DD');
    const marks = {};
    const { dayCellSize, overlap } = getDayCellMetrics();

    if (range.startDate) {
      const start = dayjs(range.startDate);
      const end = dayjs(range.endDate);
      const daysDiff = end.diff(start, 'day');

      if (!range.endDate) {
        marks[range.startDate] = {
          customStyles: {
            container: styles.marker,
            text: {
              color: 'white',
            },
          },
        };
      } else {
        for (let i = 0; i <= daysDiff; i++) {
          const date = start.add(i, 'day').format('YYYY-MM-DD');
          const isStart = i === 0;
          const isEnd = i === daysDiff;

          marks[date] = {
            customStyles: {
              container: {
                backgroundColor: Theme.colors.purple[500],
                borderTopLeftRadius: isStart ? 16 : 0,
                borderBottomLeftRadius: isStart ? 16 : 0,
                borderTopRightRadius: isEnd ? 16 : 0,
                borderBottomRightRadius: isEnd ? 16 : 0,
                alignItems: 'center',
                justifyContent: 'center',
                width: range.endDate ? dayCellSize + overlap : 32,
              },
              text: {
                color: 'white',
              },
            },
          };
        }
      }
    }

    const isTodayInRange =
      range.startDate &&
      (!range.endDate
        ? dayjs(today).isSame(range.startDate, 'day')
        : (dayjs(today).isSame(range.startDate, 'day') || dayjs(today).isAfter(range.startDate, 'day')) &&
          (dayjs(today).isSame(range.endDate, 'day') || dayjs(today).isBefore(range.endDate, 'day')));

    if (!isTodayInRange) {
      marks[today] = {
        customStyles: {
          container: styles.currentMarker,
          text: {
            color: Theme.colors.darkBlue[900],
          },
        },
      };
    }

    return marks;
  }, [range]);

  const onDayPress = useCallback(
    (day) => {
      const selected = day.dateString;
      if (!range.startDate || (range.startDate && range.endDate)) {
        setRange({ startDate: selected, endDate: undefined });
      } else if (dayjs(selected).isBefore(dayjs(range.startDate))) {
        setRange({ startDate: selected, endDate: range.startDate });
      } else if (dayjs(selected).isSame(dayjs(range.startDate), 'day')) {
        setRange({ startDate: undefined, endDate: undefined });
      } else {
        setRange({ ...range, endDate: selected });
      }
    },
    [range],
  );

  return (
    <>
      <CalendarChips />
      <Spacer spacing={12} />
      <Calendar
        key={visibleMonth.format('YYYY-MM')}
        onMonthChange={onMonthChange}
        current={visibleMonth.format('YYYY-MM-DD')}
        minDate={dayjs().format('YYYY-MM-DD')}
        style={styles.calendar}
        markingType={'custom'}
        customHeader={CustomHeader}
        hideExtraDays
        markedDates={getMarkedDates()}
        theme={{
          weekVerticalMargin: 4,
          textDayFontWeight: '400',
          textDayFontFamily: Theme.fonts.fontFamily.normal,
          textDayFontSize: 14,
          calendarBackground: Theme.colors.grey[100],
        }}
        firstDay={1}
        onDayPress={onDayPress}
      />
    </>
  );
};

const styles = StyleSheet.create({
  calendar: { backgroundColor: Theme.colors.grey[100], borderRadius: 8, padding: 8 },
  marker: {
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
  },
  currentMarker: {
    borderWidth: 1,
    borderColor: Theme.colors.darkBlue[900],
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default FilterCalendar;
