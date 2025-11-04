import React from 'react';
import { useT } from '@transifex/react';
import { useController, useFormContext } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';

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
      <Pressable
        style={({ pressed }) => [styles.container, pressed && { opacity: 0.6 }, selected && styles.selectedTile]}
        onPress={onPress}
      >
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <View>
      <Spacer spacing={8} />
      <View style={styles.row}>
        {/* <FilterOption
          label={t('Default')}
          selected={sortingValue === SORTING_VALUES.DEFAULT}
          onPress={() => onChange(SORTING_VALUES.DEFAULT)}
        /> */}
        {/* <FilterOption
          label={t('New')}
          selected={sortingValue === SORTING_VALUES.NEW}
          onPress={() => onChange(SORTING_VALUES.NEW)}
        /> */}
        <FilterOption
          label={t('Popularity')}
          selected={sortingValue === SORTING_VALUES.POPULARITY}
          onPress={() => onChange(SORTING_VALUES.POPULARITY)}
        />
        <FilterOption
          label={t('Date')}
          selected={sortingValue === SORTING_VALUES.DATE}
          onPress={() => onChange(SORTING_VALUES.DATE)}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexWrap: 'wrap',
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  container: {
    borderColor: Theme.colors.darkBlue[900],
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  selectedTile: {
    borderColor: Theme.colors.purple[500],
    backgroundColor: Theme.colors.purple[50],
  },
});
export default SortingFilter;
