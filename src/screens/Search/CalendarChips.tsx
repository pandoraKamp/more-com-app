import dayjs, { Dayjs } from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import React, { Dispatch, SetStateAction, useCallback, useEffect, useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useController, useFormContext } from 'react-hook-form';
import { useT } from '@transifex/react';

import { Theme } from '@theme';

type CalendarChipsProps = {
  setVisibleMonth: Dispatch<SetStateAction<Dayjs>>;
};

dayjs.extend(isoWeek);

const CalendarChips = (props: CalendarChipsProps) => {
  const { setVisibleMonth } = props;
  const { control, setValue } = useFormContext();
  const {
    field: { value, onChange },
  } = useController({ name: 'selectedChipId', control });
  const {
    field: { value: rangeValue },
  } = useController({ name: 'range', control });
  const t = useT();

  const date_chips = useMemo(
    () => [
      {
        id: 1,
        label: 'Today',
        range: { startDate: dayjs().format('YYYY-MM-DD'), endDate: null },
      },
      {
        id: 2,
        label: 'Tomorrow',
        range: { startDate: dayjs().add(1, 'day').format('YYYY-MM-DD'), endDate: null },
      },
      {
        id: 3,
        label: 'This week',
        range: {
          startDate: dayjs().format('YYYY-MM-DD'),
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

  useEffect(() => {
    const match = date_chips.find(
      chip =>
        chip.range.startDate === rangeValue?.startDate &&
        chip.range.endDate === rangeValue?.endDate,
    );
    onChange(match ? match.id : null);
  }, [rangeValue]);

  const onPressChip = useCallback((item: any, isSelected: boolean) => {
    onChange(isSelected ? null : item.id);
    !isSelected ? setVisibleMonth(dayjs()) : null;
    setValue('range', isSelected ? { startDate: null, endDate: null } : item.range);
  }, []);

  const renderChip = useMemo(
    () => (item: any) => {
      const isSelected = value === item.id;

      return (
        <TouchableOpacity
          style={[styles.filterChip, isSelected ? styles.selectedChip : null]}
          key={item.label}
          onPress={() => {
            onPressChip(item, isSelected);
          }}
        >
          <Text style={styles.label}>{t(item.label)}</Text>
        </TouchableOpacity>
      );
    },
    [value],
  );

  return <View style={styles.chipsContainer}>{date_chips.map((chip: any) => renderChip(chip))}</View>;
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
