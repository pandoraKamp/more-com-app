import React, { useCallback, useMemo, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, useWindowDimensions, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import dayjs from 'dayjs';

import type { MappedEventDate } from '../../mappings/getEventDetails';
import { useEventDetailsStore, useUserStore } from '@store';

import EventDatesPanel from './EventDatesPanel';
import EventDatesCalendar from './EventDatesCalendar';
import { IconButton } from '@components/buttons';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { NATIVE_BOOKING_ROUTES } from '../../constants/routes';

type Props = {
  navigation: any;
};

const EventDatesScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const calendarSheetRef = useRef<BottomSheetModal>(null);
  const selectedLanguage = useUserStore((s) => s.selectedLanguage.code);
  const allDates = useEventDetailsStore((s) => s.dates);
  const appliedFilters = useEventDetailsStore((s) => s.eventDatesAppliedFilters);
  const setEventDatesAppliedFilters = useEventDetailsStore((s) => s.setEventDatesAppliedFilters);
  const setEventDatesFilterPending = useEventDetailsStore((s) => s.setEventDatesFilterPending);
  const headerPadding = useMemo(() => (Platform.OS === 'ios' ? insets.top : insets.top + 16), [insets.top]);
  const hasMultipleVenues = useMemo(() => {
    const ids = new Set(allDates.map((d) => d.venue.id));
    return ids.size > 1;
  }, [allDates]);

  const icon = useMemo(() => (hasMultipleVenues ? 'filters-horizontal' : 'calendar'), [hasMultipleVenues]);

  const hasActiveFilters =
    appliedFilters.venueIds.length > 0 || appliedFilters.cityNames.length > 0 || appliedFilters.dateRange.start != null;

  const filterPills = useMemo(() => {
    const pills: { key: string; label: string; onRemove: () => void }[] = [];

    if (appliedFilters.dateRange.start) {
      const label = dayjs(appliedFilters.dateRange.start).locale(selectedLanguage).format('D MMM');
      pills.push({
        key: 'date',
        label,
        onRemove: () => {
          setEventDatesAppliedFilters({ ...appliedFilters, dateRange: { start: null, end: null } });
          setEventDatesFilterPending({ venueIds: appliedFilters.venueIds, cityNames: appliedFilters.cityNames });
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
          setEventDatesFilterPending({ venueIds: appliedFilters.venueIds, cityNames: nextCities });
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
          setEventDatesFilterPending({ venueIds: next, cityNames: appliedFilters.cityNames });
        },
      });
    });

    return pills;
  }, [appliedFilters, allDates]);

  const handleCalendarPress = () =>
    hasMultipleVenues
      ? navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES_FILTER)
      : calendarSheetRef.current?.present();

  const onDateSelected = (date: MappedEventDate) => {
    calendarSheetRef.current?.dismiss();
    navigation.navigate(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date });
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} pressBehavior="close" />
    ),
    [],
  );

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <View style={[styles.header, { paddingTop: insets.top + headerPadding }]}>
        <IconButton
          name={'chevron-left'}
          onPress={() => navigation.goBack()}
          size={24}
          color={Theme.colors.darkBlue[900]}
        />
        <View style={styles.iconWrapper}>
          <IconButton name={icon} onPress={handleCalendarPress} size={24} color={Theme.colors.darkBlue[900]} />
          {hasActiveFilters ? <View style={styles.dot} /> : null}
        </View>
      </View>
      {filterPills.length > 0 ? (
        <View style={styles.pillsRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsContainer}>
            {filterPills.map((pill) => (
              <TouchableOpacity key={pill.key} style={styles.pill} onPress={pill.onRemove} activeOpacity={0.7}>
                <Text style={styles.pillText}>{pill.label}</Text>
                <MoreIcons name={'cross'} size={18} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}
      <Divider color={Theme.colors.grey[600]} fullWidth />
      <EventDatesPanel onDateSelected={onDateSelected} />
      <BottomSheetModal
        ref={calendarSheetRef}
        snapPoints={[screenHeight - 64]}
        enableDynamicSizing={false}
        backdropComponent={renderBackdrop}
        enablePanDownToClose
        handleComponent={null}
      >
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>Select a date</Text>
        </View>
        <EventDatesCalendar onDateSelected={onDateSelected} />
      </BottomSheetModal>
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
    gap: 16,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.darkBlue[900],
    borderRadius: 4,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 6,
    backgroundColor: Theme.colors.purple[50],
    gap: 2,
  },
  pillText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  pillRemove: {
    fontSize: 16,
    color: Theme.colors.darkBlue[500],
    lineHeight: 18,
  },
});

export default EventDatesScreen;
