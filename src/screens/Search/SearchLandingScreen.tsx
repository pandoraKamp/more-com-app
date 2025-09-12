import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, FlatList, Dimensions, ScrollView, Image, Platform, Pressable } from 'react-native';
import { useT } from '@transifex/react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

import useEventStore from '../../store/useEventsStore';
import { useUserStore } from '@store';

import Spacer from '@components/Spacer';
import SearchHeader from './SearchHeader';
import Container from '@components/Container';

import { Theme } from '@theme';
import { CATEGORIES } from '../../constants/search';
import CategoryTile from './CategoryTile';

const { width: screenWidth } = Dimensions.get('window');

const SearchLandingScreen = () => {
  const t = useT();
  const navigation = useNavigation();
  const { homeVenues: venues, setSelectedCategory } = useEventStore();
  const categories = useEventStore((state) => state.categories.ids);
  const { selectedLanguage, selectedCountry, setCurrentUrl } = useUserStore();
  const tabBarHeight = useBottomTabBarHeight();

  const menuItems = useMemo(
    () => categories.filter((categoryId: string) => CATEGORIES.includes(categoryId)),
    [categories],
  );

  useFocusEffect(
    useCallback(() => {
      Intercom.setLauncherVisibility(Visibility.VISIBLE);
      Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    }, []),
  );

  const handleNavigateToVenue = useCallback((url: string) => {
    setCurrentUrl(url);
    navigation.navigate('EventDetails');
  }, []);

  const handleNavigateToCategory = useCallback((categoryId: string) => {
    navigation.navigate('ExploreScreen', { redirectUrl: 'Search' });
    setSelectedCategory(categoryId);
  }, []);

  const renderCategory = useCallback(
    ({ item }: { item: string }) => {
      const onPress = () => handleNavigateToCategory(item);
      return <CategoryTile categoryId={item} onPress={onPress} />;
    },
    [handleNavigateToCategory],
  );

  const Header = useMemo(
    () => () => {
      return (
        <>
          <Text style={styles.title}>{t('Browse categories')}</Text>
          <Spacer spacing={8} />
        </>
      );
    },
    [navigation],
  );

  const renderVenue = useCallback(
    (item: string) => {
      const venue = venues.byId[item];
      return venue.redirectUrl ? (
        <Pressable
          style={({ pressed }) => [styles.vanueTile, pressed && { opacity: 0.5 }]}
          key={item}
          onPress={() => handleNavigateToVenue(venue.redirectUrl)}
        >
          <Text
            style={{ fontFamily: Theme.fonts.fontFamily.normal, color: Theme.colors.darkBlue[900] }}
            numberOfLines={1}
          >
            {venue.name}
          </Text>
        </Pressable>
      ) : null;
    },
    [venues, selectedCountry, selectedLanguage],
  );

  const Footer = useMemo(
    () => () => {
      return (
        <>
          <Spacer spacing={24} />
          <Text style={styles.title}>{t('Browse venues')}</Text>
          <Spacer spacing={8} />
          <ScrollView
            showsHorizontalScrollIndicator={false}
            horizontal
            contentContainerStyle={[{ maxWidth: screenWidth - 32 }, styles.venueContainer]}
          >
            {venues.ids.map((venueId: string) => renderVenue(venueId))}
          </ScrollView>
          <Spacer spacing={300} />
        </>
      );
    },
    [navigation, venues],
  );

  return (
    <Container>
      <SearchHeader onPress={() => navigation.navigate('SearchScreen')} />
      <FlatList
        data={menuItems}
        renderItem={renderCategory}
        keyExtractor={(item) => item}
        numColumns={2}
        ListHeaderComponent={Header}
        ListFooterComponent={Footer}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={{ justifyContent: 'space-between' }}
      />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { backgroundColor: Theme.colors.grey[300], flex: 1 },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 24,
  },
  tile: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tileTitle: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
  tileSubtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.purple[500],
  },
  venueContainer: { flexWrap: 'wrap' },
  vanueTile: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    marginRight: 8,
    marginBottom: 8,
  },
});

export default SearchLandingScreen;
