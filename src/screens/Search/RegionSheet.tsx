import { forwardRef, useCallback, useMemo, useState } from 'react';
import { Dimensions, Platform, SectionList, StyleSheet, Text, View } from 'react-native';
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
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? top : 32;
  const { venueAreas } = useEventStore();
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const { control } = useFormContext();
  const {
    field: { value: areas, onChange },
  } = useController({ name: 'selectedAreas', control });
  const currentRegion = region ?? selectedRegion;

  const regionList = useMemo(() => {
    return venueAreas.ids
      .map((id) => {
        const area = venueAreas.byId[id];
        if (!area) return null;
        return { id, name: area.area };
      })
      .filter(Boolean);
  }, [venueAreas]);

  const sections = useMemo(() => {
    if (currentRegion && venueAreas.byId[currentRegion]?.cityIds) {
      const cities = venueAreas.byId[currentRegion].cityIds.map((id) => ({ id, name: id })).filter(Boolean);

      return groupByFirstLetter(cities);
    }

    return groupByFirstLetter(regionList);
  }, [currentRegion, venueAreas]);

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
    >
      <View style={[{ height: screenHeight - extraHeight, paddingHorizontal: 16 }]}>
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
