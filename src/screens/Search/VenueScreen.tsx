import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';
import { useNavigation } from '@react-navigation/native';

import { useEventStore } from '@store';
import { groupByFirstLetter } from '../../helpers/locationUtils';

import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import Container from '@components/Container';
import Spacer from '@components/Spacer';
import SheetItem from './SheetItem';

import { Theme } from '@theme';

export const VenueScreen = () => {
  const t = useT();
  const navigation = useNavigation();
  const { venues, events } = useEventStore();
  const { control } = useFormContext();
  const {
    field: { value: selectedVenuesForm, onChange },
  } = useController({ name: 'selectedVenueIds', control });
  const [selectedVenues, setSelectedVenues] = useState<string[]>(selectedVenuesForm);

  // Build a Set of venue IDs that have active events
  const venuesWithEvents = useMemo(() => {
    const venueIds = new Set<number>();
    events.ids.forEach((eventId) => {
      const event = events.byId[eventId];
      if (event?.venueId) {
        venueIds.add(event.venueId);
      }
    });
    return venueIds;
  }, [events]);

  const venuesList = useMemo(() => {
    return venues.ids
      .filter((id) => venuesWithEvents.has(id)) // Only show venues with active events
      .map((id) => {
        const venue = venues.byId[id];
        return venue.name ? { id, name: venue.name } : null;
      })
      .filter(Boolean);
  }, [venues, venuesWithEvents]);

  const sections = useMemo(() => groupByFirstLetter(venuesList), [venuesList]);

  const toggleSelection = (region: string) => {
    const next = selectedVenues.includes(region)
      ? selectedVenues.filter((r) => r !== region)
      : [...selectedVenues, region];
    setSelectedVenues(next);
  };

  const renderItem = useMemo(
    () =>
      ({ item }: { item: { id: string; name: string } }) => {
        const isSelected = selectedVenues.includes(item.id);
        return (
          <SheetItem
            key={item.id}
            item={item.name}
            isSelected={isSelected}
            onToggle={() => toggleSelection(item.id)}
            onPress={() => {}}
            hasButton={false}
          />
        );
      },
    [selectedVenues, sections],
  );

  const renderSectionHeader = useMemo(
    () =>
      ({ section, index }: { section: { title: string }; index: number }) =>
        (
          <>
            {section?.title && section?.title?.trim() !== '' ? (
              <View key={section.title}>
                {index !== 0 ? <Spacer spacing={16} /> : null}
                <Text style={styles.label}>{section.title}</Text>
                <Spacer spacing={8} />
              </View>
            ) : null}
          </>
        ),
    [],
  );

  const renderSeparator = useMemo(() => () => <Spacer spacing={12} />, []);

  const onDone = () => {
    onChange(selectedVenues);
    navigation.goBack();
  };

  const onDismiss = () => {
    navigation.goBack();
  };

  return (
    <Container containerStyle={styles.container}>
      <BottomSheetHeader title={t('Choose venue')} hasBackButton={true} onClose={onDismiss} onDone={onDone} />
      <SectionList
        sections={sections}
        initialNumToRender={100}
        removeClippedSubviews={false}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        ItemSeparatorComponent={renderSeparator}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={<Spacer spacing={32} />}
      />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.white },
  indicator: {
    backgroundColor: 'white',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default VenueScreen;
