import BottomSheetHeader from '@screens/Profile/MyProfile/components/BottomSheetHeader';
import { useEventStore } from '@store';
import { useT } from '@transifex/react';
import { forwardRef, useMemo, useRef, useState } from 'react';
import { Dimensions, Platform, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Entity } from '../../types/events';
import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useController, useFormContext } from 'react-hook-form';

type RegionSheetProps = {
  region?: string;
  onDismiss: () => void;
};

const groupByFirstLetter = (items: string[]) => {
  const grouped = items.reduce((acc, item) => {
    const letter = item.charAt(0).toUpperCase();
    if (!acc[letter]) acc[letter] = [];
    acc[letter].push(item);
    return acc;
  }, {} as Record<string, string[]>);

  return Object.entries(grouped)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, data]) => ({
      title,
      data: data.sort((a, b) => a.localeCompare(b)),
    }));
};

export const RegionSheet = forwardRef<ActionSheetRef, RegionSheetProps>((props, ref) => {
  const t = useT();
  const { region = null, onDismiss } = props;
  const { height: screenHeight } = Dimensions.get('window');
  const { top, bottom } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? top + bottom : 32;
  const { venueAreas } = useEventStore();
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const { control } = useFormContext();
  const {
    field: { value: areas, onChange },
  } = useController({ name: 'selectedAreas', control });
  const currentRegion = region ?? selectedRegion;

  const regionList = useMemo(() => {
    return venueAreas.ids.map((id) => venueAreas.byId[id]?.id).filter(Boolean);
  }, [venueAreas]);

  const sections = useMemo(() => {
    if (currentRegion && venueAreas.byId[currentRegion]?.cityIds) {
      return groupByFirstLetter(venueAreas.byId[currentRegion].cityIds);
    }
    return groupByFirstLetter(regionList);
  }, [currentRegion, venueAreas]);

  const toggleSelection = (region: string) => {
    onChange(areas.includes(region) ? areas.filter((r) => r !== region) : [...areas, region]);
  };

  const renderItem = useMemo(
    () =>
      ({ item }: { item: string }) => {
        const isSelected = areas.includes(item);
        return (
          <View style={styles.row} key={item}>
            <View style={styles.row}>
              <IconButton
                name={isSelected ? 'checkbox-true' : 'checkbox-false'}
                size={24}
                onPress={() => toggleSelection(item)}
                color={Theme.colors.purple[500]}
              />
              <Spacer spacing={13} horizontal />
              <Text style={styles.label}>{item}</Text>
            </View>
            <View style={{ flex: 1, alignItems: 'flex-end' }}>
              {currentRegion ? null : (
                <IconButton
                  name={'chevron-right'}
                  size={24}
                  onPress={() => {
                    setSelectedRegion(item);
                  }}
                  color={Theme.colors.darkBlue[900]}
                />
              )}
            </View>
          </View>
        );
      },
    [currentRegion, areas],
  );

  const renderSectionHeader = useMemo(
    () =>
      ({ section }: { section: { title: string } }) =>
        (
          <>
            <Spacer spacing={8} />
            <Text style={styles.label}>{section.title}</Text>
            <Spacer spacing={8} />
          </>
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
          onDone={onDismiss}
        />
        <SectionList
          sections={sections}
          keyExtractor={(item) => item}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          ItemSeparatorComponent={renderSeparator}
          stickySectionHeadersEnabled={false}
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
