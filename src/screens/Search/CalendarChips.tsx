import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';

import { Theme } from '@theme';

const CalendarChips = () => {
  const date_chips = [
    {
      label: 'Today',
      value: Date.now(),
    },
    {
      label: 'Tomorrow',
      value: Date.now(),
    },
    {
      label: 'This week',
      value: Date.now(),
    },
    {
      label: 'This weekend',
      value: Date.now(),
    },
    {
      label: 'Next week',
      value: Date.now(),
    },
  ];

  const renderChip = useMemo(
    () => (item: string) => {
      return (
        <TouchableOpacity style={styles.filterChip} key={item}>
          <Text style={styles.label}>{item}</Text>
        </TouchableOpacity>
      );
    },
    [],
  );
  return <View style={styles.chipsContainer}>{date_chips.map((chip: any) => renderChip(chip.label))}</View>;
};

const styles = StyleSheet.create({
  filterChip: {
    borderColor: Theme.colors.darkBlue[900],
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 8,
    marginRight: 8,
  },
  label: {
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    includeFontPadding: false,
  },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap' },
});

export default CalendarChips;
