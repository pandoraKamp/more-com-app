import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useEventStore } from '@store';

import Spacer from '@components/Spacer';
import CategoryChips from './CategoryChips';
import FiltersButton from './FiltersButton';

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

  return (
    <View key={categoryId}>
      <View style={styles.titleContainer}>
        <Text style={styles.title} numberOfLines={1}>
          {selectedKeyWord
            ? t(KEYWORD_TITLES[selectedKeyWord]) || t(selectedKeyWord)
            : t(CATEGORY_TILE_TITLES[categoryId]) || t(categoryName)}
        </Text>
        <FiltersButton onPress={onPressFilters} style={styles.row} dotStyle={styles.dotMarker} />
      </View>
      <Spacer spacing={20} />
      <CategoryChips isAllEvents={isAllEvents} categoryId={categoryId} />
      <Spacer spacing={24} />
    </View>
  );
});

const styles = StyleSheet.create({
  title: {
    fontFamily: Theme.fonts.fontFamily.extrabold,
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
