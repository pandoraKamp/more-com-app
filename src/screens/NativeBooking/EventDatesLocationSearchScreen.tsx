import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useEventDetailsStore } from '@store';

import Container from '@components/Container';
import Divider from '@components/Divider';
import Header from '@screens/Profile/Header';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

const EventDatesLocationSearchScreen = () => {
  const navigation = useNavigation<any>();
  const allDates = useEventDetailsStore((s) => s.dates);
  const pending = useEventDetailsStore((s) => s.eventDatesFilterPending);
  const setEventDatesFilterPending = useEventDetailsStore((s) => s.setEventDatesFilterPending);
  const inputRef = useRef<TextInput>(null);
  const [search, setSearch] = useState('');

  useEffect(() => { inputRef.current?.focus(); }, []);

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
      ...(filteredCities.length > 0 ? [{ id: 'cities', title: 'Cities', data: filteredCities.map((c) => ({ id: c, name: c, type: 'city' as const })) }] : []),
      ...(filteredVenues.length > 0 ? [{ id: 'venues', title: 'Venues', data: filteredVenues.map((v) => ({ ...v, type: 'venue' as const })) }] : []),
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

  return (
    <Container containerStyle={styles.container}>
      <Header title="Search location" canGoBack={true} />
      <TextInput
        ref={inputRef}
        value={search}
        onChangeText={setSearch}
        placeholder="Search cities or venues"
        style={styles.input}
        placeholderTextColor={Theme.colors.grey[700]}
      />
      <Spacer spacing={8} />
      <SectionList
        sections={sections}
        keyExtractor={(item) => `${item.type}-${item.id}`}
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
            onPress={() => onSelect(item)}
          >
            <MoreIcons name={item.type === 'venue' ? 'hotel' : 'location-marker'} size={24} color={Theme.colors.darkBlue[900]} />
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
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  itemLabel: { flex: 1, fontFamily: Theme.fonts.fontFamily.normal, fontSize: Theme.fonts.fontSize.body2, color: Theme.colors.darkBlue[900] },
  sectionHeader: { paddingHorizontal: 16, fontFamily: Theme.fonts.fontFamily.normal, fontSize: Theme.fonts.fontSize.caption, color: Theme.colors.grey[700] },
});

export default EventDatesLocationSearchScreen;
