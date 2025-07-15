import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { Theme } from '@theme';
import { useNavigation } from '@react-navigation/native';
import { useEventStore, useUserStore } from '@store';

type Props = {
  title: string;
  type: string;
  value: string[];
  isLoading: boolean;
};

const FilterChip = (props: Props) => {
  const { title, type, value, isLoading } = props;
  const navigation = useNavigation();
  const { selectedCountry, selectedLanguage, setCurrentUrl } = useUserStore();
  const { categories, venueCities, subCategories, addSubCategory, setSelectedKeyWord, setSelectedCity } =
    useEventStore();

  const handlePress = () => {
    if (type === 'link') {
      const url = value[0].includes('https://')
        ? value[0]
        : `https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${value[0]}`;
      setCurrentUrl(url);
      navigation.navigate('EventDetails');
    }
    if (type === 'category' || type === 'city') {
      value.map((categoryId: number) => (subCategories.ids.includes(categoryId) ? addSubCategory(categoryId) : null));
      value.map((city: string) => (venueCities.ids.includes(city) ? setSelectedCity(city) : null));
      setSelectedKeyWord(title);
      navigation.navigate('SearchStack', { screen: 'ExploreScreen', params: { categoryId: 'all', fromHome: true } });
    }
  };

  return isLoading ? (
    <SkeletonContent
      containerStyle={{ paddingLeft: 8, paddingBottom: 24 }}
      boneColor={Theme.colors.grey[600]}
      isLoading={true}
      useNativeDriver={false}
      layout={[{ key: 'chip', width: 77, height: 24, borderRadius: 4 }]}
    />
  ) : (
    <TouchableOpacity style={styles.container} onPress={handlePress}>
      <Text style={styles.title}>{`# ${title}`}</Text>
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
