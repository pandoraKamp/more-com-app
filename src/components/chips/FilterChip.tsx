import React from 'react';
import { StyleSheet, Text, Pressable } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useNavigation } from '@react-navigation/native';

import { useEventStore, useUserStore } from '@store';
import { logTilePress } from '../../helpers/analyticsHelper';

import { Theme } from '@theme';
import { COMMON_ROUTES, SEARCH_ROUTES } from '../../constants/routes';

type Props = {
  title: string;
  type?: string;
  value: string;
  url: string;
  filters: { areaId: number; subCategoryIds: string[]; categoryId: string; tags: string[] };
  isLoading: boolean;
};

const FilterChip = (props: Props) => {
  const { title, type, url, filters, isLoading } = props;
  const navigation = useNavigation<any>();
  const { setCurrentUrl } = useUserStore();
  const {
    categories,
    setSelectedCategory,
    setSelectedSubCategoryIds,
    setSelectedKeyWord,
    setSelectedCities,
    setSelectedTags,
  } = useEventStore();

  const handlePress = () => {
    const { categoryId, subCategoryIds, tags, areaId } = filters || {};
    logTilePress('hashtag_tile_press', title);

    if (type === 'event' || type === 'link') {
      navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
      setCurrentUrl(url);
    }
    if (tags.length > 0) {
      setSelectedKeyWord(title);
      setSelectedTags(tags);
      setSelectedCategory('all');
      navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN);
    }
    if (categoryId) {
      navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN);
      setSelectedKeyWord(title);
      // Ensure selected category is valid given subcategories
      if (categories.byId[categoryId]?.subCategories.some((subCatId) => subCategoryIds.includes(subCatId.toString()))) {
        setSelectedCategory(categoryId);
        setSelectedSubCategoryIds(subCategoryIds);
      } else {
        setSelectedCategory(categoryId);
      }
    }
    if (areaId) {
      navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN);
      setSelectedKeyWord(title);
      setSelectedCategory('all');
      setSelectedCities([areaId]);
    }
  };

  return isLoading ? (
    <SkeletonContent
      containerStyle={{ paddingLeft: 8, paddingBottom: 8 }}
      boneColor={Theme.colors.grey[600]}
      isLoading={true}
      layout={[{ key: 'chip', width: 77, height: 24, borderRadius: 4 }]}
    />
  ) : (
    <Pressable style={styles.container} onPress={handlePress}>
      <Text style={styles.title} textBreakStrategy="simple">
        {title}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    justifyContent: 'center',
    flexShrink: 0,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[500],
    letterSpacing: -0.1,
  },
});

export default FilterChip;
