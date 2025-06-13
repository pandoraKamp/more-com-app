import React from 'react';
import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';
import RadioButton from '@components/buttons/RadioButton';

import { Theme } from '@theme';
import { FORM_FIELDS, SORTING_VALUES } from '../../constants/search';

const SortingFilter = () => {
  const t = useT();
  const { control } = useFormContext();
  const {
    field: { value: sortingValue, onChange },
  } = useController({ name: FORM_FIELDS.SORTING, control });

  const FilterOption = ({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) => {
    return (
      <Pressable style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]} onPress={onPress}>
        <RadioButton selected={selected} />
        <Spacer spacing={8} horizontal />
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <View>
      <Spacer spacing={8} />
      <FilterOption
        label={t('Random')}
        selected={sortingValue === SORTING_VALUES.DEFAULT}
        onPress={() => onChange(SORTING_VALUES.DEFAULT)}
      />
      <Spacer spacing={8} />
      <FilterOption
        label={t('New')}
        selected={sortingValue === SORTING_VALUES.NEW}
        onPress={() => onChange(SORTING_VALUES.NEW)}
      />
      <Spacer spacing={8} />
      <FilterOption
        label={t('Popularity')}
        selected={sortingValue === SORTING_VALUES.POPULARITY}
        onPress={() => onChange(SORTING_VALUES.POPULARITY)}
      />
      <Spacer spacing={8} />
      <FilterOption
        label={t('Date')}
        selected={sortingValue === SORTING_VALUES.DATE}
        onPress={() => onChange(SORTING_VALUES.DATE)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});
export default SortingFilter;
