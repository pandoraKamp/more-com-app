import React, { memo, useCallback, useMemo, useRef, useState, useEffect } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';
import { useNavigation } from '@react-navigation/native';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { CATEGORIES, CATEGORY_TILE_IMAGES, CATEGORY_TILE_TITLES } from '../../constants/search';
import { SEARCH_ROUTES } from '../../constants/routes';

// Memoized chip component to prevent unnecessary re-renders
const ChipItem = memo(({ subCategoryId, isSelected, isAllEvents, name, categoryName, onPress }: any) => {
  const t = useT();
  const tileImage = CATEGORY_TILE_IMAGES[subCategoryId as keyof typeof CATEGORY_TILE_IMAGES];
  const { fontScale } = useUserStore();

  if (isSelected) {
    return (
      <Pressable style={[styles.subCategoryTile, styles.selectedTile]} onPress={onPress}>
        <Text style={styles.subCategoryText}>{t(name)}</Text>
        <Spacer spacing={4} horizontal />
        <MoreIcons name="cross" size={16} color={Theme.colors.darkBlue[900]} />
      </Pressable>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [
        isAllEvents ? styles.categoryTile : styles.subCategoryTile,
        pressed ? { opacity: 0.6 } : {},
      ]}
      onPress={onPress}
    >
      {isAllEvents && tileImage ? (
        <>
          <Image source={tileImage} style={{ width: 24 * fontScale, height: 24 * fontScale }} />
          <Spacer spacing={4} horizontal />
        </>
      ) : (
        <Spacer spacing={4} horizontal />
      )}
      <Text style={isAllEvents ? styles.categoryText : styles.subCategoryText}>
        {t(
          isAllEvents ? CATEGORY_TILE_TITLES[subCategoryId as keyof typeof CATEGORY_TILE_TITLES] || categoryName : name,
        )}
      </Text>
    </Pressable>
  );
});

const CategoryChips = (props) => {
  const flatlistRef = useRef<any>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const latestIdsRef = useRef<string[]>([]);
  const { isAllEvents, categoryId } = props;
  const navigation = useNavigation();
  const selectedKeyWord = useEventStore((state) => state.selectedKeyWord);
  const categories = useEventStore((state) => state.categories);
  const subCategories = useEventStore((state) => state.subCategories);
  const selectedSubCategoryIds = useEventStore((state) => state.selectedSubCategoryIds);
  const setSelectedSubCategoryIds = useEventStore((state) => state.setSelectedSubCategoryIds);
  const setSelectedCategory = useEventStore((state) => state.setSelectedCategory);
  const setIsCategoryFiltering = useEventStore((state) => state.setIsCategoryFiltering);
  const subCategoryIds = useMemo(() => categories.byId[categoryId]?.subCategories || [], [categoryId, categories.byId]);

  // Optimistic UI state - updates instantly
  const [optimisticIds, setOptimisticIds] = useState(selectedSubCategoryIds);

  // Sync optimistic state when store updates from elsewhere
  useEffect(() => {
    setOptimisticIds(selectedSubCategoryIds);
    latestIdsRef.current = selectedSubCategoryIds;
  }, [selectedSubCategoryIds]);

  const orderedSubCategoryIds = useMemo(() => {
    const selectedSet = new Set(optimisticIds);
    const unselected = subCategoryIds.filter((id: string) => !selectedSet.has(id));
    return [...optimisticIds, ...unselected];
  }, [optimisticIds, subCategoryIds]);

  const menuItems = useMemo(() => {
    const categoriesWithIcon = categories.ids.filter(
      (categoryId: string) => (CATEGORIES as readonly string[]).includes(categoryId) && categoryId !== 'all',
    );
    const categoriesWithoutIcon = categories.ids.filter(
      (categoryId: string) => !(CATEGORIES as readonly string[]).includes(categoryId),
    );
    // Sort by CATEGORIES array order
    const orderedCategoriesWithIcon = categoriesWithIcon.sort(
      (a, b) => CATEGORIES.indexOf(a as any) - CATEGORIES.indexOf(b as any),
    );
    //show the categories with icon image first, then the rest
    //exclude all events category
    return [...orderedCategoriesWithIcon, ...categoriesWithoutIcon];
  }, [categories]);

  const handleAdd = (id: string) => {
    // Update UI instantly
    setOptimisticIds((prev) => {
      if (prev.includes(id)) return prev;
      const newIds = [id, ...prev];
      latestIdsRef.current = newIds;
      return newIds;
    });
    flatlistRef.current?.scrollToOffset({ offset: 0, animated: true });

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Debounce store update significantly - only update after user is clearly done.
    // Show loading state right before the store update so the skeleton appears while
    // the deferred filtering runs, and isn't immediately cleared by stale paginatedEvents.
    timeoutRef.current = setTimeout(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsCategoryFiltering(true);
          setSelectedSubCategoryIds(latestIdsRef.current);
        });
      });
    }, 800);
  };

  const handleRemove = (id: string) => {
    // Update UI instantly
    setOptimisticIds((prev) => {
      const newIds = prev.filter((sid) => sid !== id);
      latestIdsRef.current = newIds;
      return newIds;
    });

    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Debounce store update significantly - only update after user is clearly done.
    // Show loading state right before the store update so the skeleton appears while
    // the deferred filtering runs, and isn't immediately cleared by stale paginatedEvents.
    timeoutRef.current = setTimeout(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsCategoryFiltering(true);
          setSelectedSubCategoryIds(latestIdsRef.current);
        });
      });
    }, 800);
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleCategoryPress = useCallback(
    (subCategoryId: string) => {
      const currentCategory = useEventStore.getState().selectedCategory;

      // Update category immediately (not deferred)
      setSelectedCategory(subCategoryId);

      // Push navigation with the previous category stored
      (navigation as any).push(SEARCH_ROUTES.EXPLORE_SCREEN, {
        previousCategory: currentCategory,
        newCategory: subCategoryId,
      });
    },
    [setSelectedCategory, navigation],
  );

  const renderItem = useCallback(
    ({ item: subCategoryId }) => {
      const isSelected = optimisticIds.includes(subCategoryId);
      const name = subCategories.byId[subCategoryId]?.name;
      const categoryName = categories.byId[subCategoryId]?.name;
      const onPress = isSelected
        ? () => handleRemove(subCategoryId)
        : isAllEvents
        ? () => handleCategoryPress(subCategoryId)
        : () => handleAdd(subCategoryId);

      return (
        <ChipItem
          subCategoryId={subCategoryId}
          isSelected={isSelected}
          isAllEvents={isAllEvents}
          name={name}
          categoryName={categoryName}
          onPress={onPress}
        />
      );
    },
    [optimisticIds, subCategories.byId, categories.byId, isAllEvents, handleAdd, handleRemove, handleCategoryPress],
  );

  if (selectedKeyWord) return null;

  return orderedSubCategoryIds.length > 0 ? (
    <>
      <Spacer spacing={16} />
      <FlatList
        ref={flatlistRef}
        data={isAllEvents ? menuItems : orderedSubCategoryIds}
        horizontal
        keyExtractor={(item) => item.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.tilesContainer}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={3}
        removeClippedSubviews
      />
    </>
  ) : null;
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  tilesContainer: { alignSelf: 'flex-start', paddingLeft: 16 },
  categoryTile: {
    backgroundColor: Theme.colors.white,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 8,
    borderRadius: 8,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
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
  categoryText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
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
});

export default memo(CategoryChips, (prev, next) => prev.categoryId === next.categoryId);
