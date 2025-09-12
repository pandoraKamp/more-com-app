import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { Theme } from '@theme';
import { useNavigation } from '@react-navigation/native';
import { useEventStore, useUserStore } from '@store';

type Props = {
  title: string;
  type?: string;
  value: string;
  url: string;
  filters: { areaId: number; subCategoryIds: string[]; categoryId: string; tags: string[] };
  isLoading: boolean;
};

const FilterChip = (props: Props) => {
  const { title, type, url, value, filters, isLoading } = props;
  const navigation = useNavigation<any>();
  const { setCurrentUrl } = useUserStore();
  const {
    subCategories,
    setSelectedCategory,
    setSelectedSubCategoryIds,
    setSelectedKeyWord,
    setSelectedCity,
    setSelectedTags,
  } = useEventStore();

  const handlePress = () => {
    if (type === 'event' || type === 'link') {
      navigation.navigate('EventDetails');
      setCurrentUrl(url);
    }
    if (filters && filters.tags.length > 0) {
      setSelectedKeyWord(title);
      setSelectedTags(filters.tags);
      setSelectedCategory('all');
      navigation.navigate('SearchStack', { screen: 'ExploreScreen', params: { redirectUrl: 'HomeStack' } });
    }
    if ((filters && filters.subCategoryIds.length > 0) || filters.areaId) {
      navigation.navigate('SearchStack', { screen: 'ExploreScreen', params: { redirectUrl: 'HomeStack' } });
      setSelectedKeyWord(title);
      setSelectedCategory('all');
      setSelectedSubCategoryIds(filters.subCategoryIds);
      setSelectedCity(filters.areaId);
    }
    if (filters && filters.areaId) {
      navigation.navigate('SearchStack', { screen: 'ExploreScreen', params: { redirectUrl: 'HomeStack' } });
      setSelectedKeyWord(title);
      setSelectedCategory('all');
      setSelectedCity(filters.areaId);
    }
    if (filters && filters.categoryId && filters.subCategoryIds.length === 0) {
      navigation.navigate('SearchStack', { screen: 'ExploreScreen', params: { redirectUrl: 'HomeStack' } });
      setSelectedKeyWord(title);
      setSelectedCategory(filters.categoryId);
    }
  };

  return isLoading ? (
    <SkeletonContent
      containerStyle={{ paddingLeft: 8, paddingBottom: 24 }}
      boneColor={Theme.colors.grey[600]}
      isLoading={true}
      layout={[{ key: 'chip', width: 77, height: 24, borderRadius: 4 }]}
    />
  ) : (
    <TouchableOpacity style={styles.container} onPress={handlePress}>
      <Text style={styles.title}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    height: 32,
    justifyContent: 'center',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
});

export default FilterChip;
