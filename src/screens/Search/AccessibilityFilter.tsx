import { useCallback, useMemo } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { useController, useFormContext } from 'react-hook-form';

import SheetItem from './SheetItem';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import { ACCESSIBILITY_OPTIONS } from '../../constants/search';

const AccessibilityFilter = () => {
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

  const toggleSelection = (acc: string) => {
    onChangeAccessibility(
      selectedAccessibility.includes(acc)
        ? selectedAccessibility.filter((r) => r !== acc)
        : [...selectedAccessibility, acc],
    );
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
        data: ['Yes', 'No'].map((value) => ({
          id: value,
          text: value,
        })),
        type: 'parking',
      },
      {
        id: 3,
        title: 'Available seats',
        data: ['Yes', 'No'].map((value) => ({
          id: value,
          text: value,
        })),
        type: 'seats',
      },
    ],
    [],
  );

  const renderItem = useCallback(
    ({ item, section }: { item: { id: string; text: string }; section: { type: string } }) => {
      let isSelected = false;
      let onToggle = () => {};

      if (section.type === 'accessibility') {
        isSelected = selectedAccessibility.includes(item.id);
        onToggle = () => toggleSelection(item.id);
      } else if (section.type === 'parking') {
        // Determine isSelected only if hasSelectedParking is not null
        isSelected =
          hasSelectedParking !== null &&
          ((item.id === 'Yes' && hasSelectedParking === true) || (item.id === 'No' && hasSelectedParking === false));

        onToggle = () => {
          if (item.id === 'Yes') {
            // Toggle Yes selection
            if (hasSelectedParking === true) {
              onChangeParking(null); // Deselect
            } else {
              onChangeParking(true); // Select Yes
            }
          } else {
            // Toggle No selection
            if (hasSelectedParking === false) {
              onChangeParking(null); // Deselect
            } else {
              onChangeParking(false); // Select No
            }
          }
        };
      } else if (section.type === 'seats') {
        isSelected =
          hasSelectedSeats !== null &&
          ((item.id === 'Yes' && hasSelectedSeats === true) || (item.id === 'No' && hasSelectedSeats === false));
        onToggle = () => {
          if (item.id === 'Yes') {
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
              {section.title}
            </Text>
            <Spacer spacing={12} />
          </View>
        ),
    [],
  );

  const renderSeparator = useMemo(() => () => <Spacer spacing={8} />, []);

  return (
    <View>
      <Spacer spacing={16} />
      <SectionList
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontWeight: Theme.fonts.fontWeight.semibold,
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
