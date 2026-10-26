import React, { useMemo, useState } from 'react';
import { SectionList, TextInput, StyleSheet, View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useEventDetailsStore } from '@store';
import { groupByFirstLetter } from '../../helpers/locationUtils';

import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import Container from '@components/Container';
import Spacer from '@components/Spacer';
import SheetItem from '../../screens/Search/SheetItem';

import { Theme } from '@theme';

const EventDatesVenueScreen = () => {
  const navigation = useNavigation();
  const allDates = useEventDetailsStore((s) => s.dates);
  const pending = useEventDetailsStore((s) => s.eventDatesFilterPending);
  const setEventDatesFilterPending = useEventDetailsStore((s) => s.setEventDatesFilterPending);

  const [selectedIds, setSelectedIds] = useState<string[]>(pending.venueIds);
  const [search, setSearch] = useState('');

  const venues = useMemo(() => {
    const seen = new Set<string>();
    return allDates.reduce<{ id: string; name: string }[]>((acc, d) => {
      if (!seen.has(d.venue.id)) { seen.add(d.venue.id); acc.push({ id: d.venue.id, name: d.venue.name }); }
      return acc;
    }, []);
  }, [allDates]);

  const filtered = useMemo(() =>
    search.trim() ? venues.filter(v => v.name.toLowerCase().includes(search.toLowerCase())) : venues,
  [venues, search]);

  const sections = useMemo(() => groupByFirstLetter(filtered), [filtered]);

  const toggle = (id: string) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]);
  };

  const onDone = () => {
    setEventDatesFilterPending({ ...pending, venueIds: selectedIds });
    navigation.goBack();
  };

  const onDismiss = () => {
    navigation.goBack();
  };

  return (
    <Container containerStyle={{ flex: 1, backgroundColor: Theme.colors.white }}>
      <BottomSheetHeader title="Choose venue" hasBackButton={true} onClose={onDismiss} onDone={onDone} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search venues"
          style={styles.searchInput}
          placeholderTextColor={Theme.colors.grey[700]}
        />
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SheetItem
            item={item.name}
            isSelected={selectedIds.includes(item.id)}
            onToggle={() => toggle(item.id)}
            onPress={() => {}}
            hasButton={false}
          />
        )}
        renderSectionHeader={({ section }) => section.title?.trim() ? (
          <View style={{ paddingTop: 16, paddingBottom: 8 }}>
            <Text style={styles.sectionLabel}>{section.title}</Text>
          </View>
        ) : null}
        ItemSeparatorComponent={() => <Spacer spacing={12} />}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={false}
        ListFooterComponent={<Spacer spacing={32} />}
        contentContainerStyle={{ paddingHorizontal: 16 }}
      />
    </Container>
  );
};

const styles = StyleSheet.create({
  searchInput: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  sectionLabel: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default EventDatesVenueScreen;
