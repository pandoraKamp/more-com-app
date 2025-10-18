import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { useNavigation } from '@react-navigation/native';
import { useEventStore } from '@store';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { CATEGORIES, CATEGORY_TILE_IMAGES, CATEGORY_TILE_TITLES } from '../../constants/search';
import { memo, useCallback, useMemo, useRef } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';

const CategoryChips = (props) => {
  const t = useT();
  const flatlistRef = useRef();
  const { isAllEvents, categoryId } = props;
  const navigation = useNavigation();
  const selectedKeyWord = useEventStore((state) => state.selectedKeyWord);
  const categories = useEventStore((state) => state.categories);
  const subCategories = useEventStore((state) => state.subCategories);
  const selectedSubCategoryIds = useEventStore((state) => state.selectedSubCategoryIds);
  const addSubCategory = useEventStore((state) => state.addSubCategory);
  const removeSubCategory = useEventStore((state) => state.removeSubCategory);
  const setSelectedCategory = useEventStore((state) => state.setSelectedCategory);
  const subCategoryIds = useMemo(() => categories.byId[categoryId]?.subCategories || [], [categoryId]);

  const orderedSubCategoryIds = useMemo(
    () => [...selectedSubCategoryIds, ...subCategoryIds.filter((id: string) => !selectedSubCategoryIds.includes(id))],
    [selectedSubCategoryIds, subCategoryIds],
  );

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

  const handleAdd = useCallback(
    (id: string) => {
      addSubCategory(id);
      flatlistRef.current?.scrollToOffset({ offset: 0, animated: true });
    },
    [addSubCategory],
  );

  const handleRemove = useCallback(
    (id: string) => {
      removeSubCategory(id);
    },
    [removeSubCategory],
  );

  const handleCategoryPress = useCallback(
    (subCategoryId: string) => {
      const currentCategory = useEventStore.getState().selectedCategory;

      // Update category immediately (not deferred)
      setSelectedCategory(subCategoryId);

      // Push navigation with the previous category stored
      (navigation as any).push('ExploreScreen', {
        previousCategory: currentCategory,
        newCategory: subCategoryId,
      });
    },
    [setSelectedCategory, navigation],
  );

  const renderItem = useCallback(
    ({ item: subCategoryId }) => {
      const isSelected = selectedSubCategoryIds.includes(subCategoryId);
      const name = subCategories.byId[subCategoryId]?.name;
      const categoryName = categories.byId[subCategoryId]?.name;

      if (isSelected) {
        return (
          <View style={[styles.subCategoryTile, styles.selectedTile]}>
            <Text style={styles.subCategoryText}>{t(name)}</Text>
            <Spacer spacing={4} horizontal />
            <IconButton
              name="cross"
              size={16}
              color={Theme.colors.darkBlue[900]}
              onPress={() => handleRemove(subCategoryId)}
              hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
            />
          </View>
        );
      }
      const tileImage = CATEGORY_TILE_IMAGES[subCategoryId];

      return (
        <Pressable
          style={({ pressed }) => [
            isAllEvents ? styles.categoryTile : styles.subCategoryTile,
            pressed ? { opacity: 0.6 } : {},
          ]}
          onPress={isAllEvents ? () => handleCategoryPress(subCategoryId) : () => handleAdd(subCategoryId)}
        >
          {isAllEvents && tileImage ? (
            <>
              <Image source={tileImage} style={styles.image} />
              <Spacer spacing={4} horizontal />
            </>
          ) : null}
          <Text style={isAllEvents ? styles.categoryText : styles.subCategoryText}>
            {t(isAllEvents ? t(CATEGORY_TILE_TITLES[subCategoryId]) || categoryName : name)}
          </Text>
        </Pressable>
      );
    },
    [selectedSubCategoryIds, subCategories, categories, isAllEvents, t, handleAdd, handleRemove, handleCategoryPress],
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
    paddingRight: 4,
    borderRadius: 8,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  image: { width: 24, height: 24 },
  subCategoryTile: {
    borderColor: Theme.colors.darkBlue[900],
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginTop: 8,
    marginRight: 8,
    height: 26,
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
