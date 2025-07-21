import { forwardRef, useEffect, useMemo } from 'react';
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

type VenueSheetProps = {
  onDismiss: () => void;
};

export const VenueSheet = forwardRef<ActionSheetRef, VenueSheetProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;
  const { height: screenHeight } = Dimensions.get('window');
  const { top } = useSafeAreaInsets();
  const extraHeight = Platform.OS === 'ios' ? top : 16;
  const { venues } = useEventStore();
  const { control } = useFormContext();
  const {
    field: { value: selectedVenues, onChange },
  } = useController({ name: 'selectedVenueIds', control });

  const venuesList = useMemo(() => {
    return venues.ids
      .map((id) => {
    const venue = venues.byId[id];
        return venue.name ? { id, name: venue.name } : null;
      })
      .filter(Boolean);
  }, [venues]);

  const sections = useMemo(() => groupByFirstLetter(venuesList), [venuesList]);

  const toggleSelection = (region: string) => {
    onChange(
      selectedVenues.includes(region) ? selectedVenues.filter((r) => r !== region) : [...selectedVenues, region],
    );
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
      ({ section }: { section: { title: string } }) =>
        (
      <View key={section.title} key={section.title}>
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
        <BottomSheetHeader title={t('Choose venue')} hasBackButton={true} onClose={onDismiss} onDone={onDismiss} />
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

export default VenueSheet;
