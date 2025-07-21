import React, { useCallback, useMemo } from 'react';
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
import { CATEGORIES, CATEGORY_TILE_IMAGES, CATEGORY_TILE_TITLES } from '../../constants/search';

const SearchLandingScreen = (props) => {
  const { loading } = props;
  const t = useT();
  const navigation = useNavigation();
  const { homeVenues: venues, setSelectedCategory } = useEventStore();
  const categories = useEventStore((state) => state.categories.ids);
  const { selectedLanguage, selectedCountry, setCurrentUrl } = useUserStore();
  const tabBarHeight = useBottomTabBarHeight();
  const isLoading = useMemo(() => loading && categories.ids.length === 0, [categories, loading]);
  const menuItems = useMemo(
    () => categories.ids.filter((categoryId: string) => CATEGORIES.includes(categoryId)),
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
    setSelectedCategory(categoryId);
    navigation.navigate('ExploreScreen');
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

  const renderVenue = useMemo(
    () => (item: string) => {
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

  const TileSkeleton = useMemo(
    () => () => {
      return (
        <View style={[styles.tile, { maxWidth: screenWidth / 2 - 16 - 4, height: 66 }]}>
          <SkeletonContent
            containerStyle={{ flex: 1 }}
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[{ key: 'title', width: 73, height: 18, borderRadius: 4 }]}
          />
        </View>
      );
    },
    [],
  );

  return (
    <Container>
      {isLoading ? (
        <FlatList
          data={Array.from({ length: 12 }).map((_, i) => i.toString())}
          keyExtractor={(item) => item}
          numColumns={2}
          renderItem={() => <TileSkeleton />}
          columnWrapperStyle={{ justifyContent: 'space-between' }}
          ListHeaderComponent={() => (
            <SkeletonContent
              containerStyle={{ flex: 1 }}
              boneColor={Theme.colors.grey[600]}
              isLoading={true}
              layout={[
                { key: 'spacer_1', width: 0, height: 32, borderRadius: 4 },
                { key: 'title', width: screenWidth - 32, height: 32, borderRadius: 4 },
                { key: 'spacer_2', width: 0, height: 24, borderRadius: 4 },
                { key: 'subtitle', width: 134, height: 20, borderRadius: 4 },
                { key: 'spacer_3', width: 0, height: 24, borderRadius: 4 },
              ]}
            />
          )}
        />
      ) : (
        <>
          <SearchHeader onPress={() => navigation.navigate('SearchScreen')} />
          <FlatList
            data={menuItems}
            renderItem={renderCategory}
            keyExtractor={(item) => item.toString()}
            numColumns={2}
            ListHeaderComponent={Header}
            ListFooterComponent={Footer}
            showsVerticalScrollIndicator={false}
            columnWrapperStyle={{ justifyContent: 'space-between' }}
          />
        </>
      )}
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
