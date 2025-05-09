import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import React, { useCallback, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableOpacity } from 'react-native-gesture-handler';
import { Controller, useFormContext } from 'react-hook-form';

import { Theme } from '@theme';

type CalendarChipsProps = {};

dayjs.extend(isoWeek);

const CalendarChips = (props: CalendarChipsProps) => {
  const { control, setValue } = useFormContext();

  const date_chips = useMemo(
    () => [
      {
        id: 1,
        label: 'Today',
        range: { startDate: dayjs().format('YYYY-MM-DD'), endDate: undefined },
      },
      {
        id: 2,
        label: 'Tomorrow',
        range: { startDate: dayjs().add(1, 'day').format('YYYY-MM-DD'), endDate: undefined },
      },
      {
        id: 3,
        label: 'This week',
        range: {
          startDate: dayjs().startOf('isoWeek').format('YYYY-MM-DD'),
          endDate: dayjs().endOf('isoWeek').format('YYYY-MM-DD'),
        },
      },
      {
        id: 4,
        label: 'This weekend',
        range: {
          startDate: dayjs().day(6).format('YYYY-MM-DD'),
          endDate: dayjs().day(7).format('YYYY-MM-DD'),
        },
      },
      {
        id: 5,
        label: 'Next week',
        range: {
          startDate: dayjs().add(1, 'week').startOf('isoWeek').format('YYYY-MM-DD'),
          endDate: dayjs().add(1, 'week').endOf('isoWeek').format('YYYY-MM-DD'),
        },
      },
    ],
    [],
  );

  return (
    <Controller
      control={control}
      name={'selectedChipId'}
      render={({ field: { value, onChange } }) => {
        
        const onPressChip = useCallback((item: any, isSelected: boolean) => {
          onChange(isSelected ? undefined : item.id);
          setValue('range', isSelected ? { startDate: undefined, endDate: undefined } : item.range, {
            shouldDirty: true,
          });
        }, []);

        const renderChip = useMemo(
          () => (item: any) => {
            const isSelected = value === item.id;
            return (
              <TouchableOpacity
                style={[styles.filterChip, isSelected ? styles.selectedChip : {}]}
                key={item.label}
                onPress={() => {
                  onPressChip(item, isSelected);
                }}
              >
                <Text style={styles.label}>{item.label}</Text>
              </TouchableOpacity>
            );
          },
          [value],
        );

        return <View style={styles.chipsContainer}>{date_chips.map((chip: any) => renderChip(chip))}</View>;
      }}
    />
  );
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
  selectedChip: { backgroundColor: Theme.colors.purple[50], borderColor: Theme.colors.purple[500] },
  label: {
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    includeFontPadding: false,
  },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap' },
});

export default CalendarChips;
