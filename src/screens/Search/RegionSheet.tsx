import { forwardRef, useCallback, useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useController, useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';
import { groupByFirstLetter } from '../../helpers/locationUtils';

import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import Spacer from '@components/Spacer';
import SheetItem from './SheetItem';

import { Theme } from '@theme';

type RegionSheetProps = {
  region?: string;
  onDismiss: () => void;
};

export const RegionSheet = forwardRef<ActionSheetRef, RegionSheetProps>((props, ref) => {
  const t = useT();
  const { region = null, onDismiss } = props;
  const insets = useSafeAreaInsets();
  const { venueAreas, venueCities, venues, events } = useEventStore();
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const { control } = useFormContext();
  const {
    field: { value: areas, onChange },
  } = useController({ name: 'selectedAreas', control });
  const currentRegion = region ?? selectedRegion;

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

  // Build a Set of cities and areas that have venues with active events
  const citiesWithEvents = useMemo(() => new Set<string>(), []);
  const areasWithEvents = useMemo(() => new Set<string>(), []);

  useMemo(() => {
    citiesWithEvents.clear();
    areasWithEvents.clear();

    venues.ids.forEach((venueId) => {
      if (venuesWithEvents.has(venueId)) {
        const venue = venues.byId[venueId];
        if (venue?.city) {
          citiesWithEvents.add(venue.city);
        }
        if (venue?.area) {
          areasWithEvents.add(venue.area);
        }
      }
    });
  }, [venues, venuesWithEvents, citiesWithEvents, areasWithEvents]);

  const regionList = useMemo(() => {
    return venueAreas.ids
      .filter((id) => areasWithEvents.has(id)) // Only show areas with active events
      .map((id) => {
        const area = venueAreas.byId[id];
        if (!area) return null;
        return { id, name: area.area };
      })
      .filter(Boolean);
  }, [venueAreas, areasWithEvents]);

  const sections = useMemo(() => {
    if (currentRegion && venueAreas.byId[currentRegion]?.cityIds) {
      // Filter cities to only show those with active events
      const cities = venueAreas.byId[currentRegion].cityIds
        .filter((cityId) => citiesWithEvents.has(cityId))
        .map((id) => ({ id, name: id }))
        .filter(Boolean);

      return groupByFirstLetter(cities);
    }

    return groupByFirstLetter(regionList);
  }, [currentRegion, venueAreas, regionList, citiesWithEvents]);

  const toggleSelection = (region: string) => {
    onChange(areas.includes(region) ? areas.filter((r) => r !== region) : [...areas, region]);
  };

  const renderItem = useCallback(
    ({ item }: { item: { id: string; name: string } }) => {
      const isSelected = areas.includes(item.id);
      return (
        <SheetItem
          item={item.name}
          isSelected={isSelected}
          onToggle={() => toggleSelection(item.id)}
          onPress={currentRegion ? undefined : () => setSelectedRegion(item.id)}
          hasButton={!currentRegion}
        />
      );
    },
    [areas, currentRegion],
  );

  const renderSectionHeader = useMemo(
    () =>
      ({ section }: { section: { title: string } }) =>
        (
          <View key={section.title}>
            <Spacer spacing={8} />
            <Text style={styles.label} key={section.title}>
              {section.title}
            </Text>
            <Spacer spacing={8} />
          </View>
        ),
    [],
  );

  const renderSeparator = useMemo(() => () => <Spacer spacing={8} />, []);

  return (
    <ActionSheet
      ref={ref}
      gestureEnabled={false}
      indicatorStyle={styles.indicator}
      closable={false}
      keyboardHandlerEnabled={false}
      safeAreaInsets={{ top: insets?.top, left: 0, right: 0, bottom: 0 }}
    >
      <View style={[{ paddingHorizontal: 16, height: '100%' }]}>
        <BottomSheetHeader
          title={currentRegion ? currentRegion : t('Choose regions')}
          hasBackButton={true}
          onClose={selectedRegion ? () => setSelectedRegion(null) : onDismiss}
          onDone={
            selectedRegion
              ? () => {
                  onDismiss();
                  setSelectedRegion(null);
                }
              : onDismiss
          }
        />
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          ItemSeparatorComponent={renderSeparator}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={false}
          ListFooterComponent={<Spacer spacing={32} />}
        />
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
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

export default RegionSheet;
