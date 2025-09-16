import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import { useT } from '@transifex/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEventStore, useUserStore } from '@store';

import GenericCard from '@screens/Search/GenericCard';
import FavouritesEmptyState from './FavouritesEmptyState';
import Header from './Header';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const Footer = () => <Spacer spacing={120} />;
const Separator = () => {
  return <Spacer spacing={8} />;
};

const FavouritesScreen = ({ navigation }) => {
  const t = useT();
  const tabBarHeight = useBottomTabBarHeight();
  const { top, bottom } = useSafeAreaInsets();
  const { favorites, events, setSelectedCategory } = useEventStore();
  const { selectedCountry, selectedLanguage } = useUserStore();
  const flatListRef = useRef<FlatList<number>>(null);
  const [isLoading, setIsLoading] = useState(true);
  const skeletonItems = [
    'skeleton-1',
    'skeleton-2',
    'skeleton-3',
    'skeleton-4',
    'skeleton-5',
    'skeleton-6',
    'skeleton-7',
  ];
  const data = isLoading ? skeletonItems : favorites;

  const handleNavigation = () => {
    setSelectedCategory('all');
    navigation.navigate('SearchStack', { screen: 'ExploreScreen', params: { redirectUrl: 'FavouritesStack' } });
  };

  const EmptyState = useCallback(() => <FavouritesEmptyState onPress={handleNavigation} />, []);

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
  });

  const renderEventItem = useCallback(
    ({ item }: { item: number }) => {
      const event = events.byId[item];
      const url = `https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}/tickets${
        event?.redirectUrl
      }`;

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
    [favorites, selectedCountry, selectedLanguage, isLoading],
  );

  useEffect(() => {
    setTimeout(() => setIsLoading(false), 2000);
  }, []);

  return (
    <View style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}>
      <View style={styles.titleContainer}>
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
          ListEmptyComponent={EmptyState}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Theme.colors.grey[200],
  },
  title: {
    color: Theme.colors.grey[1100],
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
  },
  titleContainer: {
    paddingVertical: 24,
  },
});

export default FavouritesScreen;
