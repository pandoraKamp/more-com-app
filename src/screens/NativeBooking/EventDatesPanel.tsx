/**
 * EventDatesPanel
 *
 * Native replacement for the BookingPanel WebView's date-list section.
 * Renders the event's upcoming dates; tapping an available date navigates
 * to SectionPickerScreen.
 */

import React, { useCallback, useMemo } from 'react';
import { View, StyleSheet, FlatList, Text } from 'react-native';
import dayjs from 'dayjs';
import { useT } from '@transifex/react';

import { useEventDetailsStore, useEventStore, useUserStore } from '@store';
import { useNearbyEvents } from '../../hooks/useNearbyEvents';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import EventDateRow from './components/EventDateRow';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../types/eventDetails';

type Props = {
  onDateSelected: (date: MappedEventDate) => void;
  filterDate?: string; // YYYY-MM-DD — when set, only shows dates matching this day
};

const EventDatesPanel: React.FC<Props> = ({ onDateSelected, filterDate }) => {
  const t = useT();
  const allDates = useEventDetailsStore((s) => s.dates);
  const appliedFilters = useEventDetailsStore((s) => s.eventDatesAppliedFilters);
  const venues = useEventStore((s) => s.venues);
  const { nearbyEvents } = useNearbyEvents();
  const nearbyVenueIds = useMemo(
    () => (appliedFilters.nearMe ? new Set(nearbyEvents.map((e) => String(e.venueId))) : null),
    [appliedFilters.nearMe, nearbyEvents],
  );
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
  if (nearbyVenueIds) {
    dates = dates.filter((d) => nearbyVenueIds.has(String(parseInt(d.venue.id))));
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
    ({ item }: { item: MappedEventDate }) => (
      <EventDateRow date={item} title={item?.playTitle} selectedLanguage={selectedLanguage} onPress={onDateSelected} />
    ),
    [onDateSelected, content?.title, selectedLanguage],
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
  const renderFooter = useMemo(() => () => <Spacer spacing={42} />, []);

  if (dates.length === 0) {
    return (
      <View style={{ padding: 16 }}>
        <Text style={[styles.title, { lineHeight: 24 }]}>{t('There are no results.')}</Text>
        <Text style={styles.subtitle}>{t('Please try again with different filters or keywords.')}</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      data={dates}
      renderItem={renderDate}
      ItemSeparatorComponent={renderSeparator}
      ListHeaderComponent={renderHeader}
      ListFooterComponent={renderFooter}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    flex: 1,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 18,
    color: Theme.colors.grey[900],
  },
});

export default EventDatesPanel;
