import dayjs from 'dayjs';
import { StyleSheet } from 'react-native';

import { Theme } from '@theme';
import { Entity, VenueEntity } from 'types/events';

export const getDayCellMetrics = (screenWidth: number) => {
  const calendarPadding = 2 * 16;
  const totalDaysInWeek = 7;
  const availableWidth = screenWidth - calendarPadding * 2;
  const dayCellSize = Math.floor(availableWidth / totalDaysInWeek);
  const overlap = Math.ceil((availableWidth % totalDaysInWeek) / (totalDaysInWeek - 1));
  return { dayCellSize, overlap };
};

export const getMarkedDates = (range, screenWidth: number) => {
  const today = dayjs().format('YYYY-MM-DD');
  const marks: Record<string, any> = {};
  const { dayCellSize, overlap } = getDayCellMetrics(screenWidth);

  if (range.startDate) {
    const start = dayjs(range.startDate);
    const end = dayjs(range.endDate);
    const daysDiff = end.diff(start, 'day');

    if (!range.endDate) {
      marks[range.startDate] = {
        customStyles: {
          container: styles.marker,
          text: { color: 'white' },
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
            text: { color: 'white' },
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
        text: { color: Theme.colors.darkBlue[900] },
      },
    };
  }

  return marks;
};

export const onDayPress = (day: { dateString: string }, value, onChange) => {
  const selected = day.dateString;

  if (!value?.startDate || (value?.startDate && value?.endDate)) {
    onChange({ startDate: selected, endDate: null });
  } else if (dayjs(selected).isBefore(dayjs(value.startDate))) {
    onChange({ startDate: selected, endDate: value.startDate });
  } else if (dayjs(selected).isSame(dayjs(value.startDate), 'day')) {
    onChange({ startDate: null, endDate: null });
  } else {
    onChange({ ...value, endDate: selected });
  }
};

export const getSelectedDates = (range) => {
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

export const getSelectedAreas = (selectedAreas: string[], venues: Entity<VenueEntity>) => {
  if (!selectedAreas || selectedAreas.length === 0) return [];
  return selectedAreas.map((area) => (venues.byId[area] ? venues.byId[area].name : area));
};

export const getFormattedAreas = (selectedAreas: string[]) => {
  if (!selectedAreas || selectedAreas.length === 0) return null;
  return selectedAreas.map((area) => area.replace(/_/g, ' ')).join(', ');
};

const styles = StyleSheet.create({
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
