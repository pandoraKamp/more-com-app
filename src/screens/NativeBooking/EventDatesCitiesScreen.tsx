import React, { useMemo, useState } from 'react';
import { SectionList, StyleSheet, View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';

import { groupByFirstLetter } from '../../helpers/locationUtils';
import { useEventDetailsStore, useEventStore } from '@store';

import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import Container from '@components/Container';
import Spacer from '@components/Spacer';
import SheetItem from '../../screens/Search/SheetItem';

import { Theme } from '@theme';

const EventDatesCitiesScreen = () => {
  const t = useT();
  const navigation = useNavigation();
  const allDates = useEventDetailsStore((s) => s.dates);
  const venues = useEventStore((s) => s.venues);
  const pending = useEventDetailsStore((s) => s.eventDatesFilterPending);
  const setEventDatesFilterPending = useEventDetailsStore((s) => s.setEventDatesFilterPending);

  const [selectedNames, setSelectedNames] = useState<string[]>(pending.cityNames);

  const cities = useMemo(() => {
    const seen = new Set<string>();
    return allDates.reduce<string[]>((acc, d) => {
      const city = venues.byId[parseInt(d.venue.id)]?.city;
      if (city && !seen.has(city)) { seen.add(city); acc.push(city); }
      return acc;
    }, []);
  }, [allDates, venues]);

  const sections = useMemo(() => groupByFirstLetter(cities.map(c => ({ id: c, name: c }))), [cities]);

  const toggle = (city: string) => {
    setSelectedNames((prev) => prev.includes(city) ? prev.filter((c) => c !== city) : [...prev, city]);
  };

  const onDone = () => {
    setEventDatesFilterPending({ ...pending, cityNames: selectedNames });
    navigation.goBack();
  };

  return (
    <Container containerStyle={{ flex: 1, backgroundColor: Theme.colors.white }}>
      <>
        <BottomSheetHeader title={t("Choose a city")} hasBackButton={true} onClose={() => navigation.goBack()} onDone={onDone} />
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <SheetItem
              item={item.name}
              isSelected={selectedNames.includes(item.id)}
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
        />
      </>
    </Container>
  );
};

const styles = StyleSheet.create({
  sectionLabel: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default EventDatesCitiesScreen;
