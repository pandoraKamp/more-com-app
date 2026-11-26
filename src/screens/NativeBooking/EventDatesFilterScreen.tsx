import React, { useState, useMemo, useCallback } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import dayjs from 'dayjs';
import { useNavigation } from '@react-navigation/native';

import { useEventDetailsStore } from '@store';
import FiltersExpandable from '../../screens/Search/FiltersExpandable';
import CustomCalendarHeader from '../../screens/Search/CustomCalendarHeader';
import ButtonPair from '@components/buttons/ButtonPair';
import Spacer from '@components/Spacer';
import Header from '@screens/Profile/Header';
import { Theme } from '@theme';
import EventDatesLocationFilter from './EventDatesLocationFilter';
import { useT } from '@transifex/react';
import Container from '@components/Container';
import Divider from '@components/Divider';

const CALENDAR_THEME = {
  calendarBackground: Theme.colors.white,
  textDayFontFamily: Theme.fonts.fontFamily.normal,
  textDayFontSize: Theme.fonts.fontSize.body2,
  textDayFontWeight: '400' as const,
  dayTextColor: Theme.colors.darkBlue[900],
  textDisabledColor: Theme.colors.darkBlue[100],
  todayTextColor: Theme.colors.purple[500],
  selectedDayBackgroundColor: Theme.colors.purple[500],
  selectedDayTextColor: Theme.colors.white,
  'stylesheet.day.basic': {
    today: {
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: Theme.colors.darkBlue[900],
      borderRadius: 16,
    },
  },
  'stylesheet.dot': {
    dot: {
      width: 4,
      height: 4,
      marginTop: 10,
      marginHorizontal: 1,
      borderRadius: 2,
      opacity: 0,
    },
  },
  'stylesheet.calendar.header': {
    header: { height: 0, overflow: 'hidden' },
    week: { height: 0, overflow: 'hidden' },
    dayHeader: { height: 0, overflow: 'hidden' },
  },
};

const EventDatesFilterScreen: React.FC = () => {
  const t = useT();
  const navigation = useNavigation<any>();

  const allDates = useEventDetailsStore((s) => s.dates);
  const pending = useEventDetailsStore((s) => s.eventDatesFilterPending);
  const appliedFilters = useEventDetailsStore((s) => s.eventDatesAppliedFilters);
  const setEventDatesFilterPending = useEventDetailsStore((s) => s.setEventDatesFilterPending);
  const setEventDatesAppliedFilters = useEventDetailsStore((s) => s.setEventDatesAppliedFilters);
  const [selectedDate, setSelectedDate] = useState<string | null>(appliedFilters.dateRange.start);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    if (appliedFilters.dateRange.start) return dayjs(appliedFilters.dateRange.start);
    if (allDates.length === 0) return dayjs();
    const firstEventDate = allDates.reduce(
      (earliest, d) => (dayjs(d.date).isBefore(earliest) ? dayjs(d.date) : earliest),
      dayjs(allDates[0].date),
    );
    return firstEventDate;
  });
  const [expandedFilter, setExpandedFilter] = useState<string | null>(null);
  const hasMultipleVenues = useMemo(() => {
    const ids = new Set(allDates.map((d) => d.venue.id));
    return ids.size > 1;
  }, [allDates]);

  const markedDates = useMemo(() => {
    const marked: Record<string, any> = {};
    allDates.forEach((d) => {
      const dateStr = dayjs(d.date).format('YYYY-MM-DD');
      marked[dateStr] = {
        marked: true,
        dotColor: d.availabilityColor,
      };
    });
    // Mark all days in visible month that have no event as disabled
    const daysInMonth = visibleMonth.daysInMonth();
    const monthStr = visibleMonth.format('YYYY-MM');
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${monthStr}-${String(day).padStart(2, '0')}`;
      if (!marked[dateStr]) marked[dateStr] = { disabled: true };
    }
    if (selectedDate) {
      marked[selectedDate] = { ...marked[selectedDate], selected: true };
    }
    return marked;
  }, [allDates, visibleMonth, selectedDate]);

  const onDayPress = useCallback(
    (day: { dateString: string }) => {
      if (markedDates[day.dateString]?.disabled) return;
      setSelectedDate((prev) => (prev === day.dateString ? null : day.dateString));
    },
    [markedDates],
  );

  const whenSelectedValue = selectedDate ? dayjs(selectedDate).format('D MMM') : null;

  const whereSelectedCount = pending.venueIds.length + pending.cityNames.length + (pending.nearMe ? 1 : 0);
  const whereSelectedValue =
    whereSelectedCount > 0
      ? whereSelectedCount === 1
        ? t('{selected} selected_single', { selected: whereSelectedCount })
        : t('{selected} selected_multiple', { selected: whereSelectedCount })
      : null;

  const hasActiveFilters =
    pending.venueIds.length > 0 || pending.cityNames.length > 0 || pending.nearMe || selectedDate != null;

  const onApply = () => {
    setEventDatesAppliedFilters({
      venueIds: pending.venueIds,
      cityNames: pending.cityNames,
      nearMe: pending.nearMe,
      dateRange: { start: selectedDate, end: selectedDate },
    });
    navigation.goBack();
  };

  const onClearAll = () => {
    setEventDatesFilterPending({ venueIds: [], cityNames: [], nearMe: false });
    setEventDatesAppliedFilters({ venueIds: [], cityNames: [], nearMe: false, dateRange: { start: null, end: null } });
    setSelectedDate(null);
    navigation.goBack();
  };

  return (
    <Container containerStyle={styles.container}>
      <Header title={t('Filters')} canGoBack={true} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <FiltersExpandable
          label={t('When')}
          selectedValue={whenSelectedValue}
          defaultValue={t('Anytime')}
          expanded={expandedFilter === 'when'}
          onToggle={() => setExpandedFilter(expandedFilter === 'when' ? null : 'when')}
        >
          <Spacer spacing={16} />
          <Divider color={Theme.colors.grey[500]} />
          <Spacer spacing={16} />
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <CustomCalendarHeader visibleMonth={visibleMonth} setVisibleMonth={setVisibleMonth} showDivider />
            </View>
            <Calendar
              key={visibleMonth.format('YYYY-MM')}
              current={visibleMonth.format('YYYY-MM-DD')}
              markingType="dot"
              markedDates={markedDates}
              onDayPress={onDayPress}
              hideExtraDays
              hideArrows
              disableMonthChange
              disableAllTouchEventsForDisabledDays
              firstDay={1}
              theme={CALENDAR_THEME}
              style={styles.calendar}
            />
          </View>
        </FiltersExpandable>
        <Spacer spacing={8} />
        {hasMultipleVenues ? (
          <FiltersExpandable
            label={t('Where')}
            selectedValue={whereSelectedValue}
            defaultValue={t('Anywhere')}
            expanded={expandedFilter === 'where'}
            onToggle={() => setExpandedFilter(expandedFilter === 'where' ? null : 'where')}
          >
            <EventDatesLocationFilter navigation={navigation} />
          </FiltersExpandable>
        ) : null}
      </ScrollView>
      <View style={styles.buttons}>
        <ButtonPair
          horizontal
          outline={false}
          secondaryLabel="Clear all"
          isSecondaryDisabled={!hasActiveFilters}
          onSecondaryPress={onClearAll}
          primaryLabel="Search"
          onPrimaryPress={onApply}
        />
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.white },
  content: { paddingBottom: 24 },
  buttons: {
    paddingTop: 16,
    marginBottom: Platform.OS === 'ios' ? 48 : 32,
  },
  calendarCard: {
    backgroundColor: Theme.colors.white,
  },
  calendarHeader: {
    paddingTop: 16,
    backgroundColor: Theme.colors.white,
  },
  calendar: { backgroundColor: Theme.colors.white, marginHorizontal: -8 },
});

export default EventDatesFilterScreen;
