/**
 * EventDatesPanel
 *
 * Native replacement for the BookingPanel WebView's date-list section.
 * Renders the event's upcoming dates; tapping an available date navigates
 * to SectionPickerScreen.
 */

import React, { useCallback, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, FlatList } from 'react-native';
import { useT } from '@transifex/react';
import dayjs from 'dayjs';

import { useEventDetailsStore, useEventStore, useUserStore } from '@store';
import type { MappedEventDate } from '../../api/getEventDetails';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

import { Theme } from '@theme';

type Props = {
  onDateSelected: (date: MappedEventDate) => void;
  filterDate?: string; // YYYY-MM-DD — when set, only shows dates matching this day
};

const EventDatesPanel: React.FC<Props> = ({ onDateSelected, filterDate }) => {
  const t = useT();
  const allDates = useEventDetailsStore((s) => s.dates);
  const appliedFilters = useEventDetailsStore((s) => s.eventDatesAppliedFilters);
  const venues = useEventStore((s) => s.venues);
  let dates = filterDate ? allDates.filter((d) => dayjs(d.date).format('YYYY-MM-DD') === filterDate) : allDates;
  if (appliedFilters.venueIds.length > 0) {
    dates = dates.filter((d) => appliedFilters.venueIds.includes(d.venue.id));
  }
  if (appliedFilters.cityNames.length > 0) {
    dates = dates.filter((d) => {
      const city = venues.byId[parseInt(d.venue.id)]?.city;
      return appliedFilters.cityNames.includes(city);
    });
  }
  if (appliedFilters.dateRange.start) {
    dates = dates.filter((d) => d.date >= appliedFilters.dateRange.start!);
  }
  if (appliedFilters.dateRange.end) {
    dates = dates.filter((d) => d.date <= appliedFilters.dateRange.end!);
  }
  const content = useEventDetailsStore((s) => s.content);
  const selectedLanguage = useUserStore((s) => s.selectedLanguage.code);

  const renderDate = useCallback(
    (date: MappedEventDate) => {
      const isSoldOut = date.soldOut;

      return (
        <TouchableOpacity
          key={date.eventId}
          style={styles.row}
          onPress={() => !isSoldOut && onDateSelected(date)}
          activeOpacity={1}
          disabled={isSoldOut}
        >
          <View
            style={[styles.dateBox, { borderLeftColor: isSoldOut ? Theme.colors.red[500] : Theme.colors.green[500] }]}
          >
            <Text style={styles.dateMonth}>{dayjs(date.date).locale(selectedLanguage).format('MMM')}</Text>
            <Text style={styles.dateDay}>{dayjs(date.date).locale(selectedLanguage).format('DD')}</Text>
            <Text style={styles.dateMonth}>{dayjs(date.date).locale(selectedLanguage).format('ddd')}</Text>
          </View>

          <View style={styles.info}>
            <Text style={styles.venueName} numberOfLines={2}>
              {content?.title || date.venue.name}
            </Text>
            <Text style={styles.venueCity} numberOfLines={1}>
              {date.venue.name}
            </Text>
            <Text style={styles.venueCity} numberOfLines={1}>
              {date.time}
              {content?.venueAddress ? ` · ${content.venueAddress}` : date.venue.city ? `, ${date.venue.city}` : ''}
            </Text>
          </View>

          {isSoldOut ? (
            <View style={styles.soldOutBadge}>
              <Text style={styles.soldOutText}>{t('Sold out')}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      );
    },
    [onDateSelected],
  );

  const renderSeparator = useCallback(
    () => (
      <View style={{ paddingHorizontal: 16 }}>
        <Spacer spacing={12} />
        <Divider color={Theme.colors.grey[600]} />
        <Spacer spacing={12} />
      </View>
    ),
    [],
  );

  const renderHeader = useMemo(() => () => <Spacer spacing={24} />, []);

  if (dates.length === 0) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={Theme.colors.purple[500]} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      data={dates}
      renderItem={({ item }) => renderDate(item)}
      ItemSeparatorComponent={renderSeparator}
      ListHeaderComponent={renderHeader}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    flex: 1,
  },
  loading: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    paddingHorizontal: 16,
  },
  rowSoldOut: {
    opacity: 0.6,
  },
  dateBox: {
    alignItems: 'center',
    marginRight: 12,
    paddingHorizontal: 8,
    borderLeftWidth: 2,
  },
  dateDay: {
    fontSize: Theme.fonts.fontSize.h56,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[800],
  },
  dateMonth: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontWeight.regular,
    color: Theme.colors.darkBlue[500],
    lineHeight: 21,
  },
  info: {
    flex: 1,
    marginRight: 8,
  },
  venueName: {
    fontSize: Theme.fonts.fontSize.caption,
    fontWeight: '600',
    color: Theme.colors.darkBlue[800],
  },
  venueCity: {
    fontSize: Theme.fonts.fontSize.overline,
    color: Theme.colors.darkBlue[500],
    marginTop: 2,
  },
  textMuted: {
    color: Theme.colors.darkBlue[400],
  },
  soldOutBadge: {
    backgroundColor: Theme.colors.red[500],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  soldOutText: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.white,
  },
  arrow: {
    fontSize: 20,
    color: Theme.colors.darkBlue[400],
  },
});

export default EventDatesPanel;
