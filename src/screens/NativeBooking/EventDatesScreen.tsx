import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';
import dayjs from 'dayjs';

import { useQueueGate } from '../../hooks/useQueueGate';
import { useEventDetailsStore, useUserStore } from '@store';

import EventDatesPanel from './EventDatesPanel';
import { IconButton } from '@components/buttons';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import { NATIVE_BOOKING_ROUTES } from '../../constants/routes';
import type { MappedEventDate } from '../../types/eventDetails';
import { getFindReservationUrl } from '../../helpers/reservationUrlUtils';

export type EventDatesParams = {
  /**
   * 'renew' (season tickets): same list, but a date opens its find-reservation page instead of
   * the seat picker. Defaults to 'book'.
   */
  mode?: 'book' | 'renew';
};

type Props = {
  navigation: any;
  route?: { params?: EventDatesParams };
};

const EventDatesScreen: React.FC<Props> = ({ navigation, route }) => {
  const isRenew = route?.params?.mode === 'renew';
  const insets = useSafeAreaInsets();
  const t = useT();
  const selectedLanguage = useUserStore((s) => s.selectedLanguage.code);
  const allDates = useEventDetailsStore((s) => s.dates);
  const appliedFilters = useEventDetailsStore((s) => s.eventDatesAppliedFilters);
  const setEventDatesAppliedFilters = useEventDetailsStore((s) => s.setEventDatesAppliedFilters);
  const setEventDatesFilterPending = useEventDetailsStore((s) => s.setEventDatesFilterPending);
  const headerPadding = useMemo(() => insets.top + 16, [insets.top]);
  const { openBooking } = useQueueGate();

  const hasActiveFilters =
    appliedFilters.venueIds.length > 0 ||
    appliedFilters.cityNames.length > 0 ||
    appliedFilters.nearMe ||
    appliedFilters.dateRange.start != null;

  const filterPills = useMemo(() => {
    const pills: { key: string; label: string; onRemove: () => void }[] = [];

    if (appliedFilters.dateRange.start) {
      const label = dayjs(appliedFilters.dateRange.start).locale(selectedLanguage).format('D MMM');
      pills.push({
        key: 'date',
        label,
        onRemove: () => {
          setEventDatesAppliedFilters({ ...appliedFilters, dateRange: { start: null, end: null } });
          setEventDatesFilterPending({
            venueIds: appliedFilters.venueIds,
            cityNames: appliedFilters.cityNames,
            nearMe: appliedFilters.nearMe,
          });
        },
      });
    }

    if (appliedFilters.nearMe) {
      pills.push({
        key: 'near-me',
        label: t('Near me'),
        onRemove: () => {
          setEventDatesAppliedFilters({ ...appliedFilters, nearMe: false });
          setEventDatesFilterPending({
            venueIds: appliedFilters.venueIds,
            cityNames: appliedFilters.cityNames,
            nearMe: false,
          });
        },
      });
    }

    appliedFilters.cityNames.forEach((city) => {
      pills.push({
        key: `city-${city}`,
        label: city,
        onRemove: () => {
          const nextCities = appliedFilters.cityNames.filter((c) => c !== city);
          setEventDatesAppliedFilters({ ...appliedFilters, cityNames: nextCities });
          setEventDatesFilterPending({
            venueIds: appliedFilters.venueIds,
            cityNames: nextCities,
            nearMe: appliedFilters.nearMe,
          });
        },
      });
    });

    appliedFilters.venueIds.forEach((id) => {
      const venueName = allDates.find((d) => d.venue.id === id)?.venue.name ?? id;
      pills.push({
        key: `venue-${id}`,
        label: venueName,
        onRemove: () => {
          const next = appliedFilters.venueIds.filter((v) => v !== id);
          setEventDatesAppliedFilters({ ...appliedFilters, venueIds: next });
          setEventDatesFilterPending({
            venueIds: next,
            cityNames: appliedFilters.cityNames,
            nearMe: appliedFilters.nearMe,
          });
        },
      });
    });

    return pills;
  }, [appliedFilters, allDates, t]);

  const handleCalendarPress = () => navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES_FILTER);

  const onDateSelected = (date: MappedEventDate) => {
    if (isRenew) {
      Linking.openURL(getFindReservationUrl(date.eventGuid));
      return;
    }
    // openBooking(date.eventId, { name: NATIVE_BOOKING_ROUTES.SECTION_PICKER, params: { date } });
    navigation.navigate(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date });
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: headerPadding }]}>
        <IconButton
          name={'chevron-left'}
          onPress={() => navigation.goBack()}
          size={24}
          color={Theme.colors.darkBlue[900]}
        />
        <View style={styles.iconWrapper}>
          <IconButton
            name={'filters-horizontal'}
            onPress={handleCalendarPress}
            size={24}
            color={Theme.colors.darkBlue[900]}
          />
          {hasActiveFilters ? <View style={styles.dot} /> : null}
        </View>
      </View>
      {filterPills.length > 0 ? (
        <View style={styles.pillsRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsContainer}>
            {filterPills.map((pill) => (
              <Pressable style={styles.pill} onPress={pill.onRemove} key={pill.key}>
                <Text style={styles.pillText}>{pill.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
      <Divider color={Theme.colors.grey[600]} fullWidth />
      <EventDatesPanel onDateSelected={onDateSelected} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Theme.colors.white,
  },
  sheetHeader: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 12,
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  sheetTitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  iconWrapper: {
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 5,
    height: 5,
    borderRadius: 2,
    backgroundColor: Theme.colors.purple[500],
  },
  pillsRow: {
    flexShrink: 0,
    height: 55,
  },
  pillsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    alignItems: 'center',
  },
  pill: {
    borderColor: Theme.colors.purple[500],
    backgroundColor: Theme.colors.purple[50],
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 16,
  },
  pillText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
});

export default EventDatesScreen;
