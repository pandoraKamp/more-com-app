import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import { useT } from '@transifex/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Platform, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CookieManager from '@react-native-cookies/cookies';

import { useEventStore, useUserStore } from '@store';
import GenericCard from '@screens/Search/GenericCard';
import FavouritesEmptyState from './FavouritesEmptyState';
import Header from './Header';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useFavourites } from '../../hooks/useFavourites';

const Footer = () => <Spacer spacing={120} />;
const Separator = () => <Spacer spacing={8} />;

const skeletonItems = [
  'skeleton-1',
  'skeleton-2',
  'skeleton-3',
  'skeleton-4',
  'skeleton-5',
  'skeleton-6',
  'skeleton-7',
];

const FavouritesScreen = ({ navigation }) => {
  const t = useT();
  const tabBarHeight = useBottomTabBarHeight();
  const { top, bottom } = useSafeAreaInsets();

  const { events, favourites, setSelectedCategory } = useEventStore();
  const { selectedCountry, selectedLanguage } = useUserStore();

  const flatListRef = useRef<FlatList<number>>(null);

  const { isLoading, refreshing, refresh } = useFavourites({ autoLoad: true });

  const handleNavigation = useCallback(() => {
    setSelectedCategory('all');
    navigation.navigate('SearchStack', {
      screen: 'ExploreScreen',
      params: { redirectUrl: 'FavouritesStack' },
    });
  }, [navigation, setSelectedCategory]);

  const EmptyState = useCallback(() => <FavouritesEmptyState onPress={handleNavigation} />, [handleNavigation]);

  const renderEventItem = useCallback(
    ({ item }: { item: number }) => {
      const event = events.byId[item];

      const url = event
        ? `https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}/tickets${event.redirectUrl}`
        : undefined;

      return (
        <GenericCard
          id={item}
          imageUrl={event?.imageUrl}
          title={event?.name}
          dates={event?.dates}
          venue={event?.venue}
          isFavorite
          isLoading={isLoading}
          style={{ width: '100%' }}
          url={url}
        />
      );
    },
    [events.ids, events.byId, selectedCountry, selectedLanguage, isLoading],
  );

  const data = isLoading ? skeletonItems : favourites;

  useFocusEffect(
    useCallback(() => {
      Intercom.setLauncherVisibility(Visibility.VISIBLE);
      Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
    }, [tabBarHeight]),
  );

  return (
    <View style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}>
      <Spacer spacing={24} />
      <Header title={t('Favourites')} canGoBack={false} isLoading={isLoading} />
      <Spacer spacing={24} />
      <FlatList
        ref={flatListRef}
        data={data}
        keyExtractor={(item) => item.toString()}
        renderItem={renderEventItem}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={Footer}
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={12}
        ListEmptyComponent={!isLoading ? EmptyState : undefined}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flexGrow: 1, backgroundColor: Theme.colors.grey[200] },
});

export default FavouritesScreen;
