import { useCallback, useMemo } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { useController, useFormContext } from 'react-hook-form';
import { useT } from '@transifex/react';

import SheetItem from './SheetItem';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import { ACCESSIBILITY_OPTIONS } from '../../constants/search';

// Map ACCESSIBILITY_OPTIONS to accessibilityOptions object keys
const ACCESSIBILITY_KEY_MAP: Record<number, keyof typeof ACCESSIBILITY_OPTIONS> = {
  1: 'hasWheelchair',
  2: 'hasRestroom',
  3: 'hasRamps',
  4: 'hasEmergencyExits',
  5: 'hasElevator',
  6: 'hasParking',
  7: 'hasHearingAid',
  8: 'hasVisualAid',
  9: 'hasCompanion',
  10: 'hasServiceDogsAllowed',
  11: 'hasSubtitles',
};

const AccessibilityFilter = () => {
  const t = useT();
  const { control } = useFormContext();
  const {
    field: { value: selectedAccessibility, onChange: onChangeAccessibility },
  } = useController({ name: 'selectedAccessibility', control });

  const {
    field: { value: hasSelectedParking, onChange: onChangeParking },
  } = useController({ name: 'hasSelectedParking', control });

  const {
    field: { value: hasSelectedSeats, onChange: onChangeSeats },
  } = useController({ name: 'hasSelectedSeats', control });

  const toggleAccessibility = (key: string) => {
    onChangeAccessibility({
      ...selectedAccessibility,
      [key]: !selectedAccessibility[key],
    });
  };

  const sections = useMemo(
    () => [
      {
        id: 1,
        title: 'Accessibility',
        data: Object.values(ACCESSIBILITY_OPTIONS),
        type: 'accessibility',
      },
      {
        id: 2,
        title: 'Parking',
        data: [
          { id: 1, text: 'Yes' },
          { id: 0, text: 'No' },
        ],
        type: 'parking',
      },
      {
        id: 3,
        title: 'Available seats',
        data: [
          { id: 1, text: 'Yes' },
          { id: 0, text: 'No' },
        ],
        type: 'seats',
      },
    ],
    [],
  );

  const renderItem = useCallback(
    ({ item, section }: { item: { id: number; text: string }; section: { type: string } }) => {
      let isSelected = false;
      let onToggle = () => {};

      if (section.type === 'accessibility') {
        const accessKey = ACCESSIBILITY_KEY_MAP[item.id];
        isSelected = selectedAccessibility[accessKey] === true;
        onToggle = () => toggleAccessibility(accessKey);
      } else if (section.type === 'parking') {
        // Determine isSelected only if hasSelectedParking is not null
        isSelected =
          hasSelectedParking !== null &&
          ((item.id === 1 && hasSelectedParking === true) || (item.id === 0 && hasSelectedParking === false));

        onToggle = () => {
          if (item.id === 1) {
            // Toggle Yes selection
            if (hasSelectedParking === true) {
              onChangeParking(null);
            } else {
              onChangeParking(true);
            }
          } else {
            // Toggle No selection
            if (hasSelectedParking === false) {
              onChangeParking(null);
            } else {
              onChangeParking(false);
            }
          }
        };
      } else if (section.type === 'seats') {
        isSelected =
          hasSelectedSeats !== null &&
          ((item.id === 1 && hasSelectedSeats === true) || (item.id === 0 && hasSelectedSeats === false));
        onToggle = () => {
          if (item.id === 1) {
            if (hasSelectedSeats === true) {
              onChangeSeats(null);
            } else {
              onChangeSeats(true);
            }
          } else {
            if (hasSelectedSeats === false) {
              onChangeSeats(null);
            } else {
              onChangeSeats(false);
            }
          }
        };
      }

      return <SheetItem key={item.id} item={item.text} isSelected={isSelected} onToggle={onToggle} hasButton={false} />;
    },
    [selectedAccessibility, hasSelectedParking, hasSelectedSeats],
  );

  const SectionSeparator = () => (
    <>
      <Spacer spacing={16} />
      <Divider />
      <Spacer spacing={16} />
    </>
  );

  const renderSectionHeader = useMemo(
    () =>
      ({ section }: { section: { id: number; title: string } }) =>
        (
          <View key={section.title}>
            {section.id === 1 ? null : <SectionSeparator />}
            <Text style={styles.title} key={section.title}>
              {t(section.title)}
            </Text>
            <Spacer spacing={12} />
          </View>
        ),
    [],
  );

  const renderSeparator = useMemo(() => () => <Spacer spacing={12} />, []);

  return (
    <View style={{ flex: 1 }}>
      <Spacer spacing={16} />
      <SectionList
        contentContainerStyle={{ flex: 1 }}
        scrollEnabled={false}
        sections={sections}
        initialNumToRender={100}
        removeClippedSubviews={false}
        keyExtractor={(item, index) => item.id.toString()}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        ItemSeparatorComponent={renderSeparator}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  indicator: {
    backgroundColor: 'white',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default AccessibilityFilter;
