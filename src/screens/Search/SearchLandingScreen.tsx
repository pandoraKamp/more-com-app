import React, { useCallback, useEffect, useMemo } from 'react';
import { StyleSheet, Text, FlatList, Pressable, View, ScrollView } from 'react-native';
import { useT } from '@transifex/react';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Config from 'react-native-config';

import useEventStore from '../../store/useEventsStore';
import { useEventDetailsStore, useUserStore } from '@store';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';
import useViewportImpressions from '../../hooks/useViewportImpressions';

import Spacer from '@components/Spacer';
import SearchHeader from './SearchHeader';
import SearchTile from './SearchTile';
import CategoryTile from './CategoryTile';
import MapButton from './MapButton';
import FilterChips from '@screens/Search/FilterChips';

import { Theme } from '@theme';
import { SearchTileEntity } from '../../types/events';
import { CATEGORIES } from '../../constants/search';
import { COMMON_ROUTES, SEARCH_ROUTES } from '../../constants/routes';
import { logTilePress } from '../../helpers/analyticsHelper';

const SEARCH_TILES_SECTION_NAME = 'search_tiles';

const SearchLandingScreen = () => {
  const t = useT();
  const navigation = useNavigation();
  const setSelectedVenueCode = useEventDetailsStore((state) => state.setSelectedVenueCode);
  const venues = useEventStore()?.homeVenues;
  const setSelectedCategory = useEventStore()?.setSelectedCategory;
  const searchTiles = useEventStore()?.searchTiles;
  const setSelectedKeyWord = useEventStore()?.setSelectedKeyWord;
  const setSelectedTags = useEventStore()?.setSelectedTags;
  const setSelectedCities = useEventStore()?.setSelectedCities;
  const setSelectedSubCategoryIds = useEventStore()?.setSelectedSubCategoryIds;

  const categories = useEventStore((state) => state.categories.ids);
  const { selectedLanguage, selectedCountry } = useUserStore();
  const { setSelectedEventGroupCode } = useEventStore();
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();

  // banner_view for the "Special categories" tiles, once each when at least half of the tile is on screen
  const { registerItem: registerTile, checkVisibility: checkTilesVisibility } = useViewportImpressions({
    sectionName: SEARCH_TILES_SECTION_NAME,
    enabled: isFocused,
    bottomInset: tabBarHeight,
  });

  useEffect(() => {
    if (isFocused) checkTilesVisibility();
  }, [isFocused, checkTilesVisibility]);

  const menuItems = useMemo(() => {
    const filteredCategories = categories.filter((categoryId: string) => CATEGORIES.includes(categoryId));
    // Sort by CATEGORIES array order
    return filteredCategories.sort((a, b) => CATEGORIES.indexOf(a) - CATEGORIES.indexOf(b));
  }, [categories]);

  const handleNavigateToVenue = useCallback((venueCode?: string, isVenue?: boolean) => {
    if (isVenue) {
      setSelectedVenueCode(venueCode);
    } else {
      setSelectedEventGroupCode(venueCode);
    }
    navigation.navigate(COMMON_ROUTES.EVENT_DETAILS, { isVenue: isVenue ?? true });
  }, []);

  const handleNavigateToCategory = useCallback((categoryId: string) => {
    navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN, { redirectUrl: SEARCH_ROUTES.SEARCH });
    setSelectedCategory(categoryId);
  }, []);

  const handleNavigateToTile = useCallback(
    (tile: SearchTileEntity) => {
      const { tags, areaIds, categoryId, subCategoryIds } = tile.filters;
      logTilePress('search_tile_press', tile.title);
      setSelectedKeyWord(tile?.title);

      if (tags.length > 0) {
        setSelectedTags(tags);
        setSelectedCategory('all');
        navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN, { redirectUrl: SEARCH_ROUTES.SEARCH });
      } else if (areaIds.length > 0) {
        setSelectedCities(areaIds);
        setSelectedCategory('all');
        navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN, { redirectUrl: SEARCH_ROUTES.SEARCH });
      } else if (categoryId) {
        setSelectedCategory(categoryId);
        if (subCategoryIds.length > 0) {
          setSelectedSubCategoryIds(subCategoryIds);
        }
        navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN, { redirectUrl: SEARCH_ROUTES.SEARCH });
      } else if (subCategoryIds.length > 0) {
        setSelectedSubCategoryIds(subCategoryIds);
        setSelectedCategory('all');
        navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN, { redirectUrl: SEARCH_ROUTES.SEARCH });
      }
    },
    [navigation, setSelectedCategory, setSelectedTags, setSelectedCities, setSelectedSubCategoryIds],
  );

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
          <View style={{ paddingHorizontal: 16 }}>
            <SearchHeader onPress={() => navigation.navigate(SEARCH_ROUTES.SEARCH_SCREEN)} hasBackButton={false} />
          </View>
          {selectedCountry === 'GR' && (
            <>
              <Text style={styles.title}>{t('Trending now')}</Text>
              <Spacer spacing={12} />
              <FilterChips />
            </>
          )}
          <Text style={styles.title}>{t('Browse categories')}</Text>
          <Spacer spacing={12} />
        </>
      );
    },
    [navigation, selectedCountry, t],
  );

  const venueRows = useMemo(() => {
    const rows: string[][] = [[], [], []];
    const rowWidths = [0, 0, 0];

    venues.ids.forEach((venueId: string) => {
      const venue = venues.byId[venueId];
      const nameLength = venue?.name?.length || 0;

      // Add to the row with the smallest total width for visual balance
      const minRowIndex = rowWidths.indexOf(Math.min(...rowWidths));
      rows[minRowIndex].push(venueId);
      rowWidths[minRowIndex] += nameLength;
    });

    return rows;
  }, [venues.ids, venues.byId]);

  const renderVenue = useCallback(
    (venueId: string) => {
      const venue = venues.byId[venueId];
      return venue.redirectUrl ? (
        <Pressable
          style={({ pressed }) => [styles.vanueTile, pressed && { opacity: 0.5 }]}
          key={venueId}
          onPress={() => handleNavigateToVenue(venue.venueCode, venue.isVenue)}
        >
          <Text style={styles.venueTileTitle} numberOfLines={1}>
            {venue.name}
          </Text>
        </Pressable>
      ) : null;
    },
    [venues.byId, selectedCountry, selectedLanguage, handleNavigateToVenue],
  );

  const Footer = useMemo(
    () => () => {
      return selectedCountry === 'GR' ? (
        <>
          {searchTiles.ids.length > 0 ? (
            <>
              <Spacer spacing={16} />
              <Text style={styles.title}>{t('Special categories')}</Text>
              <Spacer spacing={12} />
              <View style={styles.tilesGrid} onLayout={checkTilesVisibility}>
                {searchTiles.ids.map((tileId, index) => {
                  const tile = searchTiles.byId[tileId];
                  return (
                    <View key={tileId} ref={registerTile(String(tileId), tile?.title || 'unknown', index)} collapsable={false}>
                      <SearchTile tile={tile} onPress={() => handleNavigateToTile(tile)} />
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}
          <Spacer spacing={24} />
          <Text style={styles.title}>{t('Browse venues')}</Text>
          <Spacer spacing={12} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.venuesScrollContent}
          >
            <View style={styles.venuesContainer}>
              {venueRows.map((row, rowIndex) => (
                <View key={rowIndex} style={styles.venueRow}>
                  {row.map((venueId) => renderVenue(venueId))}
                </View>
              ))}
            </View>
          </ScrollView>
          <Spacer spacing={tabBarHeight + 74} />
        </>
      ) : null;
    },
    [
      venueRows,
      renderVenue,
      searchTiles,
      handleNavigateToTile,
      t,
      tabBarHeight,
      selectedCountry,
      registerTile,
      checkTilesVisibility,
    ],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <FlatList
        data={menuItems}
        renderItem={renderCategory}
        keyExtractor={(item) => item}
        numColumns={2}
        ListHeaderComponent={Header}
        ListFooterComponent={Footer}
        showsVerticalScrollIndicator={false}
        // Count tiles where the list comes to rest, not ones flicked past
        onScrollEndDrag={checkTilesVisibility}
        onMomentumScrollEnd={checkTilesVisibility}
        columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 16 }}
      />
      <MapButton />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  title: {
    paddingLeft: 16,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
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
  tilesScrollContent: {
    paddingHorizontal: 16,
  },
  tilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
  },
  venuesScrollContent: {
    paddingHorizontal: 16,
  },
  venuesContainer: {
    flexDirection: 'column',
  },
  venueRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  vanueTile: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  venueTileTitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default SearchLandingScreen;
