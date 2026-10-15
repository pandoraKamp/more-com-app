/**
 * EventDatesPanel
 *
 * Native replacement for the BookingPanel WebView's date-list section.
 * Renders the event's upcoming dates; tapping an available date navigates
 * to SectionPickerScreen.
 */

import React, { useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, FlatList } from 'react-native';

import { useEventDetailsStore, useUserStore } from '@store';
import { Theme } from '@theme';
import type { MappedEventDate } from '../../api/getEventDetails';
import dayjs from 'dayjs';

type Props = {
  onDateSelected: (date: MappedEventDate) => void;
};

const EventDatesPanel: React.FC<Props> = ({ onDateSelected }) => {
  const dates = useEventDetailsStore((s) => s.dates);
  const content = useEventDetailsStore((s) => s.content);
  const selectedLanguage = useUserStore((s) => s.selectedLanguage.code);

  const renderDate = useCallback(
    (date: MappedEventDate) => {
      const isSoldOut = date.soldOut;

      return (
        <TouchableOpacity
          key={date.eventId}
          style={[styles.row, isSoldOut && styles.rowSoldOut]}
          onPress={() => !isSoldOut && onDateSelected(date)}
          activeOpacity={isSoldOut ? 1 : 0.7}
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
              <Text style={styles.soldOutText}>Sold out</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      );
    },
    [onDateSelected],
  );

  if (dates.length === 0) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={Theme.colors.purple[500]} />
      </View>
    );
  }

  return <FlatList style={styles.container} data={dates} renderItem={({ item }) => renderDate(item)} />;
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
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowSoldOut: {
    opacity: 0.6,
  },
  dateBox: {
    alignItems: 'center',
    marginRight: 12,
    paddingHorizontal: 8,
    borderLeftWidth: 1,
  },
  dateDay: {
    fontSize: Theme.fonts.fontSize.h56,
    fontFamily: Theme.fonts.fontWeight.semibold,
    color: Theme.colors.darkBlue[800],
  },
  dateMonth: {
    fontSize: 11,
    fontFamily: Theme.fonts.fontWeight.regular,
    color: Theme.colors.darkBlue[500],
    textTransform: 'uppercase',
  },
  info: {
    flex: 1,
    marginRight: 8,
  },
  venueName: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.darkBlue[800],
  },
  venueCity: {
    fontSize: 12,
    color: Theme.colors.darkBlue[500],
    marginTop: 2,
  },
  textMuted: {
    color: Theme.colors.darkBlue[400],
  },
  soldOutBadge: {
    backgroundColor: Theme.colors.darkBlue[200],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  soldOutText: {
    fontSize: 11,
    fontWeight: '600',
    color: Theme.colors.darkBlue[600],
  },
  arrow: {
    fontSize: 20,
    color: Theme.colors.darkBlue[400],
  },
});

export default EventDatesPanel;
