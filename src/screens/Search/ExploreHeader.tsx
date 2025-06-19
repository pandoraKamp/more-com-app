import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';
import { useFormContext } from 'react-hook-form';

import { useEventStore } from '@store';

import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

type ExploreHeaderProps = {
  categoryId: number;
  selectedSubCategoryIds: number[];
  isAllEvents: boolean;
  onAddSubCategory: (id: number) => void;
  onRemoveSubCategory: (id: number) => void;
  onPressFilters: () => void;
};
const ExploreHeader = (props: ExploreHeaderProps) => {
  const t = useT();
  const { categoryId, selectedSubCategoryIds, isAllEvents, onAddSubCategory, onRemoveSubCategory, onPressFilters } =
    props;
  const { categories, subCategories } = useEventStore();
  const navigation = useNavigation();
  const {
    formState: { isDirty },
  } = useFormContext();
  const { selectedKeyWord } = useEventStore();

  const subCategoryIds = useMemo(() => categories.byId[categoryId]?.subCategories || [], [categoryId]);

  const orderedSubCategoryIds = useMemo(
    () => [...selectedSubCategoryIds, ...subCategoryIds.filter((id) => !selectedSubCategoryIds.includes(id))],
    [selectedSubCategoryIds, subCategoryIds],
  );

  return (
    <View key={categoryId?.toString()}>
      <View style={styles.titleContainer}>
        <Text style={styles.title}>{selectedKeyWord ?? t(categories.byId[categoryId]?.name)}</Text>
        <TouchableOpacity style={styles.row} onPress={onPressFilters}>
          <Text style={styles.filterButton}>{t('Filters')}</Text>
          <Spacer spacing={4} horizontal />
          <MoreIcons name="filters-horizontal" color={Theme.colors.purple[500]} size={24} />
          {isDirty ? <View style={styles.dotMarker} /> : null}
        </TouchableOpacity>
      </View>
      {!selectedKeyWord ? (
        <>
          <Spacer spacing={16} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tilesContainer}>
            {orderedSubCategoryIds.map((subCategoryId: number) => {
              const isSelected = selectedSubCategoryIds.includes(subCategoryId);
              return !isSelected ? (
                <Pressable
                  key={subCategoryId?.toString()}
                  style={({ pressed }) => [
                    isAllEvents ? styles.categoryTile : styles.subCategoryTile,
                    pressed ? { opacity: 0.6 } : {},
                  ]}
                  onPress={
                    isAllEvents
                      ? () =>
                          navigation.navigate({
                            name: 'ExploreScreen',
                            key: `ExploreScreen-${subCategoryId}`,
                            params: { categoryId: subCategoryId },
                          })
                      : () => onAddSubCategory(subCategoryId)
                  }
                >
                  <Text style={styles.subCategoryText}>
                    {t(isAllEvents ? categories.byId[subCategoryId]?.name : subCategories.byId[subCategoryId]?.name)}
                  </Text>
                </Pressable>
              ) : (
                <View style={[styles.subCategoryTile, styles.selectedTile]} key={subCategoryId.toString()}>
                  <Text style={styles.subCategoryText}>{t(subCategories.byId[subCategoryId]?.name)}</Text>
                  <Spacer spacing={4} horizontal />
                  <IconButton
                    name="cross"
                    size={16}
                    color={Theme.colors.darkBlue[900]}
                    onPress={() => onRemoveSubCategory(subCategoryId)}
                  />
                </View>
              );
            })}
          </ScrollView>
        </>
      ) : null}
      <Spacer spacing={24} />
    </View>
  );
};

const styles = StyleSheet.create({
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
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
  tilesContainer: { alignSelf: 'flex-start', paddingLeft: 16 },
  categoryTile: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  subCategoryTile: {
    borderColor: Theme.colors.darkBlue[900],
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 8,
    marginRight: 8,
  },
  subCategoryText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
  },
  selectedTile: {
    borderColor: Theme.colors.purple[500],
    backgroundColor: Theme.colors.purple[50],
    flexDirection: 'row',
    alignItems: 'center',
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
