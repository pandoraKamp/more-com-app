import React, { memo } from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { FORM_FIELDS, SORTING_VALUES } from '../../constants/search';

type FiltersButtonProps = {
  onPress: () => void;
  style?: ViewStyle;
  dotStyle?: ViewStyle;
  /** Also checks selectedMapCategories from store (for MapScreen) */
  includeMapCategories?: boolean;
};

const FiltersButton = ({ onPress, style, dotStyle, includeMapCategories }: FiltersButtonProps) => {
  const t = useT();
  const { watch } = useFormContext();
  const selectedMapCategories = useEventStore((state) => state.selectedMapCategories);

  const [range, selectedAreas, selectedVenueIds, selectedNearMe, selectedTags, selectedAccessibility, hasSelectedParking, hasSelectedSeats, sorting] = watch([
    FORM_FIELDS.RANGE,
    FORM_FIELDS.SELCTED_AREAS,
    FORM_FIELDS.SELECTED_VENUE_IDS,
    FORM_FIELDS.SELECTED_NEAR_ME,
    FORM_FIELDS.SELECTED_TAGS,
    FORM_FIELDS.SELECTED_ACCESSIBILITY,
    FORM_FIELDS.HAS_SELECTED_PARKING,
    FORM_FIELDS.HAS_SELECTED_SEATS,
    FORM_FIELDS.SORTING,
  ]);

  const hasActiveFilters =
    range?.startDate != null ||
    range?.endDate != null ||
    selectedAreas?.length > 0 ||
    selectedVenueIds?.length > 0 ||
    selectedNearMe === true ||
    selectedTags?.length > 0 ||
    (selectedAccessibility != null && Object.values(selectedAccessibility).some(Boolean)) ||
    hasSelectedParking != null ||
    hasSelectedSeats != null ||
    (sorting != null && sorting !== SORTING_VALUES.POPULARITY) ||
    (includeMapCategories && selectedMapCategories.length > 0);

  return (
    <TouchableOpacity style={[styles.button, style]} onPress={onPress}>
      <Text style={styles.label}>{t('Filters')}</Text>
      <Spacer spacing={4} horizontal />
      <MoreIcons name="filters-horizontal" color={Theme.colors.purple[500]} size={24} />
      {hasActiveFilters ? <View style={[styles.dot, dotStyle]} /> : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  dot: {
    height: 4,
    width: 4,
    borderRadius: 2,
    backgroundColor: Theme.colors.purple[500],
    position: 'absolute',
    top: 0,
    right: 0,
  },
});

export default memo(FiltersButton);
