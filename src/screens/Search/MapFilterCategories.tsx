import React, { memo, useCallback, useMemo } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { CATEGORIES, CATEGORY_TILE_IMAGES, CATEGORY_TILE_TITLES } from '../../constants/search';

type CategoryChipProps = {
  categoryId: string;
  isSelected: boolean;
  onPress: () => void;
};

const CategoryChip = memo(({ categoryId, isSelected, onPress }: CategoryChipProps) => {
  const t = useT();
  const { fontScale } = useUserStore();
  const tileImage = CATEGORY_TILE_IMAGES[categoryId as keyof typeof CATEGORY_TILE_IMAGES];
  const title = CATEGORY_TILE_TITLES[categoryId as keyof typeof CATEGORY_TILE_TITLES];
  const categories = useEventStore((state) => state.categories);
  const categoryName = categories.byId[categoryId]?.name;

  return (
    <Pressable
      style={({ pressed }) => [styles.chip, isSelected && styles.chipSelected, pressed && { opacity: 0.6 }]}
      onPress={onPress}
    >
      {tileImage ? <Image source={tileImage} style={{ width: 24 * fontScale, height: 24 * fontScale }} /> : null}
      <Spacer spacing={4} horizontal />
      <Text style={styles.chipText}>{t(title) || t(categoryName)}</Text>
    </Pressable>
  );
});

const MapFilterCategories = ({ selectedCategories, setSelectedCategories }: { selectedCategories: string[]; setSelectedCategories: (categories: string[]) => void }) => {
  const categories = useEventStore((state) => state.categories);
  const events = useEventStore((state) => state.events);

  const onCategorySelect = useCallback(
    (categoryId: string) => {
      const next = selectedCategories.includes(categoryId)
        ? selectedCategories.filter((id) => id !== categoryId)
        : [...selectedCategories, categoryId];
      setSelectedCategories(next);
    },
    [selectedCategories, setSelectedCategories],
  );

  // Get categories that have at least one event
  const categoriesWithEvents = useMemo(() => {
    const categorySet = new Set<string>();
    events.ids.forEach((eventId: number) => {
      const event = events.byId[eventId];
      if (event?.categoryId) {
        categorySet.add(event.categoryId.toString());
      }
    });
    return categorySet;
  }, [events]);

  const menuItems = useMemo(() => {
    // Filter to only categories that have events
    const availableCategories = categories.ids.filter(
      (categoryId: string) => categoryId !== 'all' && categoriesWithEvents.has(categoryId),
    );

    const categoriesWithIcon = availableCategories.filter((categoryId: string) =>
      (CATEGORIES as readonly string[]).includes(categoryId),
    );
    const categoriesWithoutIcon = availableCategories.filter(
      (categoryId: string) => !(CATEGORIES as readonly string[]).includes(categoryId),
    );
    const orderedCategoriesWithIcon = categoriesWithIcon.sort(
      (a, b) => CATEGORIES.indexOf(a as any) - CATEGORIES.indexOf(b as any),
    );
    return [...orderedCategoriesWithIcon, ...categoriesWithoutIcon];
  }, [categories, categoriesWithEvents]);

  const menuItemsData = useMemo(
    () => menuItems.map((id) => ({ id, isSelected: selectedCategories.includes(id) })),
    [menuItems, selectedCategories],
  );

  const handlePress = useCallback(
    (categoryId: string) => {
      onCategorySelect(categoryId);
    },
    [onCategorySelect],
  );

  const renderItem = ({ item }: { item: { id: string; isSelected: boolean } }) => {
    return <CategoryChip categoryId={item.id} isSelected={item.isSelected} onPress={() => handlePress(item.id)} />;
  };

  return (
    <>
      <FlatList
        data={menuItemsData}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        ListHeaderComponent={<Spacer spacing={16} horizontal />}
        ListFooterComponent={<Spacer spacing={16} horizontal />}
        ItemSeparatorComponent={() => <Spacer spacing={8} horizontal />}
      />
      <Spacer spacing={16} />
    </>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.white,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
    borderRadius: 8,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 8,
  },
  chipSelected: {
    borderColor: Theme.colors.purple[500],
  },
  chipText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 22,
  },
});

export default memo(MapFilterCategories);
