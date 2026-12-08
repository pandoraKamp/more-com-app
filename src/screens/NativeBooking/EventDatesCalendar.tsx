import React, { useCallback, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BottomSheetFlatList } from '@gorhom/bottom-sheet';
import { Calendar } from 'react-native-calendars';
import dayjs from 'dayjs';

import { useEventDetailsStore, useUserStore } from '@store';
import { Theme } from '@theme';
import type { MappedEventDate } from '../../types/eventDetails';
import { formatDateRowTime } from './helpers/dateLabels';

type Props = {
  onDateSelected: (date: MappedEventDate) => void;
};

type MonthHeaderItem  = { type: 'month-header'; month: string; isFirst: boolean };
type MonthBodyItem    = { type: 'month-body';   month: string; isLast: boolean };
type EventRowItem     = { type: 'event-row'; date: MappedEventDate };
type ListItem = MonthHeaderItem | MonthBodyItem | EventRowItem;

const CALENDAR_THEME = {
  calendarBackground: Theme.colors.white,
  textDayFontFamily: Theme.fonts.fontFamily.normal,
  textDayFontSize: Theme.fonts.fontSize.caption,
  textDayFontWeight: '400' as const,
  dayTextColor: Theme.colors.darkBlue[900],
  textDisabledColor: Theme.colors.grey[800],
  todayTextColor: Theme.colors.purple[500],
  selectedDayBackgroundColor: Theme.colors.grey[400],
  selectedDayTextColor: Theme.colors.darkBlue[900],
  'stylesheet.calendar.header': {
    header: { height: 0, overflow: 'hidden' },
    week: { height: 0, overflow: 'hidden' },
    dayHeader: { height: 0, overflow: 'hidden' },
  },
};

const EventDatesCalendar = ({ onDateSelected }: Props) => {
  const allDates = useEventDetailsStore((s) => s.dates);
  const content = useEventDetailsStore((s) => s.content);
  const selectedLanguage = useUserStore((s) => s.selectedLanguage.code);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [stickyMonth, setStickyMonth] = useState<string | null>(null);
  const listRef = useRef<any>(null);

  const { markedDates, months } = useMemo(() => {
    const monthSet = new Set<string>();
    allDates.forEach((d) => monthSet.add(dayjs(d.date).format('YYYY-MM')));
    const sortedMonths = Array.from(monthSet).sort();

    const marked: Record<string, any> = {};
    allDates.forEach((d) => {
      marked[dayjs(d.date).format('YYYY-MM-DD')] = {
        marked: true,
        dotColor: d.soldOut ? Theme.colors.red[500] : Theme.colors.green[500],
      };
    });
    sortedMonths.forEach((month) => {
      const daysInMonth = dayjs(month + '-01').daysInMonth();
      for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = dayjs(`${month}-${String(d).padStart(2, '0')}`).format('YYYY-MM-DD');
        if (!marked[dateStr]) marked[dateStr] = { disabled: true };
      }
    });

    return { markedDates: marked, months: sortedMonths };
  }, [allDates]);

  const markedWithSelected = useMemo(() => {
    if (!selectedDate) return markedDates;
    return { ...markedDates, [selectedDate]: { ...markedDates[selectedDate], selected: true } };
  }, [markedDates, selectedDate]);

  const weekdays = useMemo(() => {
    const base = dayjs().locale(selectedLanguage);
    return [1, 2, 3, 4, 5, 6, 0].map((d) => base.day(d).format('ddd'));
  }, [selectedLanguage]);

  const filteredDates = useMemo(
    () => (selectedDate ? allDates.filter((d) => dayjs(d.date).format('YYYY-MM-DD') === selectedDate) : []),
    [allDates, selectedDate],
  );

  const { data, stickyHeaderIndices } = useMemo(() => {
    const items: ListItem[] = [];
    const sticky: number[] = [];

    months.forEach((month, idx) => {
      sticky.push(items.length);
      items.push({ type: 'month-header', month, isFirst: idx === 0 });
      items.push({ type: 'month-body', month, isLast: idx === months.length - 1 });
    });

    if (selectedDate && filteredDates.length > 0) {
      filteredDates.forEach((date) => items.push({ type: 'event-row', date }));
    }

    return { data: items, stickyHeaderIndices: sticky };
  }, [months, selectedDate, filteredDates]);

  const viewabilityConfig = useRef<any>({ itemVisiblePercentThreshold: 10 });

  const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
    const visibleHeaders = viewableItems
      .filter((v: any) => v.item?.type === 'month-header')
      .map((v: any) => v.item.month as string);

    if (visibleHeaders.length > 0) {
      const idx = months.indexOf(visibleHeaders[0]);
      setStickyMonth(idx > 0 ? months[idx - 1] : null);
    } else {
      const visibleBody = viewableItems.find((v: any) => v.item?.type === 'month-body');
      setStickyMonth(visibleBody ? visibleBody.item.month : null);
    }
  }, [months]);

  const handleDayPress = useCallback(
    (dateString: string) => {
      if (markedDates[dateString]?.disabled) return;
      setSelectedDate(dateString);
      // first event-row index = months.length * 2
      requestAnimationFrame(() => {
        listRef.current?.scrollToIndex({ index: months.length * 2, animated: true });
      });
    },
    [markedDates, months.length],
  );

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.type === 'month-header') {
        const isSticky = item.month === stickyMonth;
        return (
          <View
            style={[
              styles.monthHeader,
              item.isFirst && styles.monthHeaderFirst,
              isSticky && styles.monthHeaderSticky,
            ]}

          >
            <Text style={styles.monthLabel}>
              {dayjs(item.month + '-01').locale(selectedLanguage).format('MMMM YYYY')}
            </Text>
            <View style={styles.weekRow}>
              {weekdays.map((day) => (
                <Text key={day} style={styles.weekDay}>{day}</Text>
              ))}
            </View>
          </View>
        );
      }

      if (item.type === 'month-body') {
        return (
          <View style={[styles.monthBody, item.isLast && styles.monthBodyLast]}>
            <Calendar
              current={item.month + '-01'}
              markedDates={markedWithSelected}
              markingType="dot"
              hideArrows
              disableMonthChange
              hideExtraDays
              disableAllTouchEventsForDisabledDays
              firstDay={1}
              onDayPress={(day) => handleDayPress(day.dateString)}
              theme={CALENDAR_THEME}
            />
          </View>
        );
      }

      const date = item.date;
      const isSoldOut = date.soldOut;
      return (
        <TouchableOpacity
          style={styles.row}
          onPress={() => !isSoldOut && onDateSelected(date)}
          activeOpacity={1}
          disabled={isSoldOut}
        >
          <View style={[styles.dateBox, { borderLeftColor: isSoldOut ? Theme.colors.red[500] : Theme.colors.green[500] }]}>
            <Text style={styles.dateMonth}>{dayjs(date.date).locale(selectedLanguage).format('MMM')}</Text>
            <Text style={styles.dateDay}>{dayjs(date.date).locale(selectedLanguage).format('DD')}</Text>
            <Text style={styles.dateMonth}>{dayjs(date.date).locale(selectedLanguage).format('ddd')}</Text>
          </View>
          <View style={styles.info}>
            <Text style={styles.venueName} numberOfLines={2}>{content?.title || date.playTitle || date.venue.name}</Text>
            <Text style={styles.venueCity} numberOfLines={1}>{date.venue.name}</Text>
            <Text style={styles.venueCity} numberOfLines={1}>
              {formatDateRowTime(date)}{content?.venueAddress ? ` · ${content.venueAddress}` : date.venue.city ? `, ${date.venue.city}` : ''}
            </Text>
          </View>
          {isSoldOut && (
            <View style={styles.soldOutBadge}>
              <Text style={styles.soldOutText}>Sold out</Text>
            </View>
          )}
        </TouchableOpacity>
      );
    },
    [markedWithSelected, handleDayPress, onDateSelected, selectedLanguage, content, weekdays, stickyMonth],
  );

  return (
    <BottomSheetFlatList
      ref={listRef}
      data={data}
      keyExtractor={(item, i) => `${item.type}-${i}`}
      renderItem={renderItem}
      stickyHeaderIndices={stickyHeaderIndices}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={viewabilityConfig.current}
      onScrollToIndexFailed={() => {}}
    />
  );
};

const styles = StyleSheet.create({
  content: { paddingBottom: 24 },
  monthHeader: {
    backgroundColor: Theme.colors.white,
    marginHorizontal: 16,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Theme.colors.grey[600],
    paddingTop: 16,
  },
  monthHeaderFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    overflow: 'hidden',
    backgroundColor: Theme.colors.white,
  },
  monthHeaderSticky: {
    borderTopWidth: 1,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  // Month bodies: left + right border only; last gets bottom + rounded bottom corners
  monthBody: {
    marginHorizontal: 16,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: Theme.colors.grey[600],
    overflow: 'hidden',
  },
  monthBodyLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  },
  monthLabel: {
    fontSize: 16,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.grey[600],
    paddingHorizontal: 4,
  },
  weekDay: {
    flex: 1,
    textAlign: 'center',
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  row: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 14 },
  dateBox: { alignItems: 'center', marginRight: 12, paddingHorizontal: 8, borderLeftWidth: 2 },
  dateDay: { fontSize: Theme.fonts.fontSize.h56, fontFamily: Theme.fonts.fontFamily.semibold, color: Theme.colors.darkBlue[800] },
  dateMonth: { fontSize: Theme.fonts.fontSize.overline, fontFamily: Theme.fonts.fontWeight.regular, color: Theme.colors.darkBlue[500], lineHeight: 21 },
  info: { flex: 1, marginRight: 8 },
  venueName: { fontSize: Theme.fonts.fontSize.caption, fontWeight: '600', color: Theme.colors.darkBlue[800] },
  venueCity: { fontSize: Theme.fonts.fontSize.overline, color: Theme.colors.darkBlue[500], marginTop: 2 },
  soldOutBadge: { backgroundColor: Theme.colors.red[500], borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start' },
  soldOutText: { fontSize: Theme.fonts.fontSize.overline, fontFamily: Theme.fonts.fontFamily.semibold, color: Theme.colors.white },
});

export default EventDatesCalendar;
