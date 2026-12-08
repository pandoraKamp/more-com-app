import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import { useEventDetailsStore } from '@store';

import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { NATIVE_BOOKING_ROUTES } from '../../constants/routes';
import { useNavigation } from '@react-navigation/native';
import { useEventDatesCities } from './helpers/useEventDatesCities';


const EventDatesLocationFilter: React.FC = () => {
  const t = useT();
  const navigation = useNavigation();
  const allDates = useEventDetailsStore((s) => s.dates);
  const pending = useEventDetailsStore((s) => s.eventDatesFilterPending);
  const setEventDatesFilterPending = useEventDetailsStore((s) => s.setEventDatesFilterPending);

  const selectedVenueIds = pending.venueIds;
  const selectedCityNames = pending.cityNames;
  const hasNearMe = pending.nearMe;
  // No region to pick (e.g. venue-page dates): hide the Regions entry instead of an empty list
  const hasCities = useEventDatesCities().length > 0;

  const PressableSection = ({
    title,
    selectedValue,
    onPress,
  }: {
    title: string;
    selectedValue: string | null;
    onPress: () => void;
  }) => (
    <View>
      <Spacer spacing={16} />
      <Pressable style={[styles.row, { justifyContent: 'space-between' }]} onPress={onPress}>
        <Text style={styles.title}>{title}</Text>
        <View style={styles.row}>
          {selectedValue ? <Text style={styles.title}>{selectedValue}</Text> : null}
          <Spacer spacing={4} horizontal />
          <MoreIcons name="chevron-right" size={24} color={Theme.colors.darkBlue[900]} />
        </View>
      </Pressable>
    </View>
  );

  return (
    <>
      <View>
        <Spacer spacing={12} />
        <Pressable
          style={styles.inputContainer}
          onPress={() => navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES_LOCATION_SEARCH)}
        >
          <MoreIcons name="search" size={24} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.input}>{t('Search location')}</Text>
        </Pressable>
        {hasCities ? (
          <>
            <PressableSection
              title={t("Regions")}
              selectedValue={
                selectedCityNames.length > 0
                  ? selectedCityNames.length === 1
                    ? t('{selected} selected_single', { selected: selectedCityNames.length })
                    : t('{selected} selected_multiple', { selected: selectedCityNames.length })
                  : null
              }
              onPress={() => navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES_CITIES)}
            />
            <Spacer spacing={16} />
            <Divider />
          </>
        ) : null}
        <PressableSection
          title={t("Venues")}
          selectedValue={
            selectedVenueIds.length > 0
              ? selectedVenueIds.length === 1
                ? t('{selected} selected_single', { selected: selectedVenueIds.length })
                : t('{selected} selected_multiple', { selected: selectedVenueIds.length })
              : null
          }
          onPress={() => navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES_VENUES)}
        />
        {hasNearMe || selectedCityNames.length > 0 || selectedVenueIds.length > 0 ? (
          <View>
            <Spacer spacing={16} />
            <View style={styles.chipsContainer}>
              {hasNearMe ? (
                <Pressable
                  style={styles.filterChip}
                  onPress={() => setEventDatesFilterPending({ ...pending, nearMe: false })}
                >
                  <Text style={styles.label}>{t('Near me')}</Text>
                </Pressable>
              ) : null}
              {selectedCityNames.map((city) => (
                <Pressable
                  key={city}
                  style={styles.filterChip}
                  onPress={() =>
                    setEventDatesFilterPending({ ...pending, cityNames: selectedCityNames.filter((c) => c !== city) })
                  }
                >
                  <Text style={styles.label}>{city}</Text>
                  <MoreIcons name="cross" size={16} />
                </Pressable>
              ))}
              {selectedVenueIds.map((id) => {
                const venueName = allDates.find((d) => d.venue.id === id)?.venue.name ?? id;
                return (
                  <Pressable
                    key={id}
                    style={styles.filterChip}
                    onPress={() =>
                      setEventDatesFilterPending({ ...pending, venueIds: selectedVenueIds.filter((v) => v !== id) })
                    }
                  >
                    <Text style={styles.label}>{venueName}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  inputContainer: {
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    height: 40,
  },
  input: {
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap' },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.purple[50],
    borderColor: Theme.colors.purple[500],
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 8,
    marginRight: 8,
    maxWidth: '100%',
  },
  label: {
    flexShrink: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    includeFontPadding: false,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
});

export default EventDatesLocationFilter;
