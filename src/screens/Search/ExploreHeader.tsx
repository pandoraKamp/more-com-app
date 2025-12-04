import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import CategoryChips from './CategoryChips';

import { Theme } from '@theme';
import { CATEGORY_TILE_TITLES, KEYWORD_TITLES } from '../../constants/search';

type ExploreHeaderProps = {
  categoryId: string;
  isAllEvents: boolean;
  onPressFilters: () => void;
};
const ExploreHeader = React.memo((props: ExploreHeaderProps) => {
  const t = useT();
  const { categoryId, isAllEvents, onPressFilters } = props;
  const { selectedKeyWord, categories } = useEventStore();
  const categoryName = categories.byId[categoryId]?.name;

  const { formState } = useFormContext();

  return (
    <View key={categoryId}>
      <View style={styles.titleContainer}>
        <Text style={styles.title} numberOfLines={1}>
          {selectedKeyWord
            ? t(KEYWORD_TITLES[selectedKeyWord]) || t(selectedKeyWord)
            : t(CATEGORY_TILE_TITLES[categoryId]) || t(categoryName)}
        </Text>
        <TouchableOpacity style={styles.row} onPress={onPressFilters}>
          <Text style={styles.filterButton}>{t('Filters')}</Text>
          <Spacer spacing={4} horizontal />
          <MoreIcons name="filters-horizontal" color={Theme.colors.purple[500]} size={24} />
          {formState?.isSubmitted ? <View style={styles.dotMarker} /> : null}
        </TouchableOpacity>
      </View>
      <CategoryChips isAllEvents={isAllEvents} categoryId={categoryId} />
      <Spacer spacing={24} />
    </View>
  );
});

const styles = StyleSheet.create({
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    maxWidth: '70%',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  filterButton: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[500],
  },
  dotMarker: {
    height: 4,
    width: 4,
    borderRadius: 2,
    backgroundColor: Theme.colors.purple[500],
    position: 'absolute',
    top: 0,
    right: 0,
  },
});

export default ExploreHeader;
