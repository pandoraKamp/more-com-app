/**
 * EventDatesPanel
 *
 * Native replacement for the BookingPanel WebView's date-list section.
 * Renders the event's upcoming dates; tapping an available date navigates
 * to SectionPickerScreen.
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import { useEventDetailsStore } from '@store';
import { Theme } from '@theme';
import type { MappedEventDate } from '../../api/getEventDetails';

type Props = {
  onDateSelected: (date: MappedEventDate) => void;
};

const MONTH_ABBR: Record<string, string> = {
  '01': 'Ιαν', '02': 'Φεβ', '03': 'Μαρ', '04': 'Απρ',
  '05': 'Μαΐ', '06': 'Ιουν', '07': 'Ιουλ', '08': 'Αυγ',
  '09': 'Σεπ', '10': 'Οκτ', '11': 'Νοε', '12': 'Δεκ',
};

function formatDate(dateStr: string | undefined): { day: string; month: string } {
  if (!dateStr) return { day: '--', month: '--' };
  // dateStr is typically "YYYY-MM-DD" or a locale-formatted date
  const parts = dateStr.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (parts) {
    return { day: parts[3], month: MONTH_ABBR[parts[2]] ?? parts[2] };
  }
  // Fallback: try parsing as a Date object
  const d = new Date(dateStr);
  if (!isNaN(d.getTime())) {
    const day = String(d.getDate()).padStart(2, '0');
    const month = MONTH_ABBR[String(d.getMonth() + 1).padStart(2, '0')] ?? '';
    return { day, month };
  }
  // Last resort: show raw string sliced to fit the box
  const tokens = dateStr.trim().split(/\s+/);
  return { day: tokens[0] ?? '--', month: tokens[1] ?? '' };
}

const EventDatesPanel: React.FC<Props> = ({ onDateSelected }) => {
  const dates = useEventDetailsStore((s) => s.dates);

  const renderDate = useCallback(
    (date: MappedEventDate) => {
      const { day, month } = formatDate(date.date);
      const isSoldOut = date.soldOut;

      return (
        <TouchableOpacity
          key={date.eventId}
          style={[styles.row, isSoldOut && styles.rowSoldOut]}
          onPress={() => !isSoldOut && onDateSelected(date)}
          activeOpacity={isSoldOut ? 1 : 0.7}
          disabled={isSoldOut}
        >
          <View style={styles.dateBox}>
            <Text style={[styles.dateDay, isSoldOut && styles.textMuted]}>{day}</Text>
            <Text style={[styles.dateMonth, isSoldOut && styles.textMuted]}>{month}</Text>
          </View>

          <View style={styles.info}>
            <Text style={[styles.venueName, isSoldOut && styles.textMuted]} numberOfLines={1}>
              {date.venue.name}
            </Text>
            <Text style={[styles.venueCity, isSoldOut && styles.textMuted]}>
              {date.time}
              {date.venue.city ? `, ${date.venue.city}` : ''}
            </Text>
          </View>

          {isSoldOut ? (
            <View style={styles.soldOutBadge}>
              <Text style={styles.soldOutText}>Sold out</Text>
            </View>
          ) : (
            <Text style={styles.arrow}>›</Text>
          )}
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

  return (
    <View style={styles.container}>
      {dates.map(renderDate)}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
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
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.gray?.[200] ?? '#E5E7EB',
  },
  rowSoldOut: {
    opacity: 0.6,
  },
  dateBox: {
    width: 40,
    alignItems: 'center',
    marginRight: 12,
  },
  dateDay: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.darkBlue[800],
  },
  dateMonth: {
    fontSize: 11,
    fontWeight: '500',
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
