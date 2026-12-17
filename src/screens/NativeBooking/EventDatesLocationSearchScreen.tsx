import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, TextInput } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { t } from '@transifex/native';

import { useEventDetailsStore } from '@store';
import { requestLocationPermission } from '../../helpers/permissions';

import Container from '@components/Container';
import Divider from '@components/Divider';
import Header from '@screens/Profile/Header';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import SearchBox from '@screens/Search/SearchBox';

import { Theme } from '@theme';
import { useNearMeAvailable } from './helpers/useNearMeAvailable';

const EventDatesLocationSearchScreen = () => {
  const navigation = useNavigation<any>();
  const allDates = useEventDetailsStore((s) => s.dates);
  const pending = useEventDetailsStore((s) => s.eventDatesFilterPending);
  const setEventDatesFilterPending = useEventDetailsStore((s) => s.setEventDatesFilterPending);
  const inputRef = useRef<TextInput>(null);
  const [search, setSearch] = useState('');
  const nearMeAvailable = useNearMeAvailable();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const { cities, venues } = useMemo(() => {
    const seenCities = new Set<string>();
    const seenVenues = new Set<string>();
    const cityList: string[] = [];
    const venueList: { id: string; name: string }[] = [];
    allDates.forEach((d) => {
      if (d.venue.city && !seenCities.has(d.venue.city)) {
        seenCities.add(d.venue.city);
        cityList.push(d.venue.city);
      }
      if (!seenVenues.has(d.venue.id)) {
        seenVenues.add(d.venue.id);
        venueList.push({ id: d.venue.id, name: d.venue.name });
      }
    });
    return { cities: cityList, venues: venueList };
  }, [allDates]);

  const sections = useMemo(() => {
    const q = search.toLowerCase();
    const filteredCities = cities.filter((c) => !q || c.toLowerCase().includes(q));
    const filteredVenues = venues.filter((v) => !q || v.name.toLowerCase().includes(q));
    return [
      ...(filteredCities.length > 0
        ? [
            {
              id: 'cities',
              title: 'Cities',
              data: filteredCities.map((c) => ({ id: c, name: c, type: 'city' as const })),
            },
          ]
        : []),
      ...(filteredVenues.length > 0
        ? [{ id: 'venues', title: 'Venues', data: filteredVenues.map((v) => ({ ...v, type: 'venue' as const })) }]
        : []),
    ];
  }, [cities, venues, search]);

  const onSelect = (item: { id: string; name: string; type: 'city' | 'venue' }) => {
    if (item.type === 'city') {
      const next = pending.cityNames.includes(item.name) ? pending.cityNames : [...pending.cityNames, item.name];
      setEventDatesFilterPending({ ...pending, cityNames: next });
    } else {
      const next = pending.venueIds.includes(item.id) ? pending.venueIds : [...pending.venueIds, item.id];
      setEventDatesFilterPending({ ...pending, venueIds: next });
    }
    navigation.goBack();
  };

  const onSelectNearMe = () => {
    // Read fresh state: the permission prompt may have been open for a while
    const latestPending = useEventDetailsStore.getState().eventDatesFilterPending;
    setEventDatesFilterPending({ ...latestPending, nearMe: true });
    navigation.goBack();
  };

  return (
    <Container containerStyle={styles.container}>
      <Header title={t('Filters')} canGoBack={true} />
      <Text style={styles.header}>{t('Where')}</Text>
      <Spacer spacing={24} />
      <SearchBox searchPhrase={search} setSearchPhrase={setSearch} hasBackButton={false} />
      <Spacer spacing={16} />
      {nearMeAvailable ? (
        <Pressable
          onPress={() => requestLocationPermission(onSelectNearMe, undefined, true)}
          style={({ pressed }) => [styles.locationContainer, pressed && { opacity: 0.6 }]}
        >
          <MoreIcons name="gps-1" size={24} color={Theme.colors.darkBlue[900]} />
          <Text style={styles.title}>{t('Your current location')}</Text>
        </Pressable>
      ) : null}
      <SectionList
        sections={sections}
        keyExtractor={(item) => `${item.type}-${item.id}`}
        renderItem={({ item }) => (
          <Pressable style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]} onPress={() => onSelect(item)}>
            <MoreIcons
              name={item.type === 'venue' ? 'hotel' : 'location-marker'}
              size={24}
              color={Theme.colors.darkBlue[900]}
            />
            <Spacer spacing={8} horizontal />
            <Text style={styles.itemLabel}>{item.name}</Text>
          </Pressable>
        )}
        renderSectionHeader={({ section }) => (
          <>
            <Divider />
            <Spacer spacing={8} />
            <Text style={styles.sectionHeader}>{section.title}</Text>
            <Spacer spacing={4} />
          </>
        )}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListFooterComponent={<Spacer spacing={32} />}
      />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.white },
  header: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  input: {
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  locationContainer: { flexDirection: 'row', alignItems: 'center', paddingTop: 4, paddingBottom: 8 },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    paddingLeft: 2,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  itemLabel: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  sectionHeader: {
    paddingHorizontal: 16,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.grey[700],
  },
});

export default EventDatesLocationSearchScreen;
