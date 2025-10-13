import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useT } from '@transifex/react';
import { useCallback, useRef } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import Config from 'react-native-config';

import { useEventStore, useUserStore } from '@store';
import { useFavourites } from '../../hooks/useFavourites';
import { useHeartToggle } from '../../hooks/useHeartToggle';

import GenericCard from '@screens/Search/GenericCard';
import FavouritesEmptyState from './FavouritesEmptyState';
import Header from './Header';
import Spacer from '@components/Spacer';

import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { HomeToastTypes } from '../../constants/toast';
import { Theme } from '@theme';

const Footer = ({ tabBarHeight }: { tabBarHeight: number }) => <Spacer spacing={120 + tabBarHeight + 16} />;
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
  const { top, bottom } = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();

  const { favourites, setSelectedCategory } = useEventStore();
  const { selectedCountry, selectedLanguage } = useUserStore();

  const flatListRef = useRef<FlatList<number>>(null);
  const { onHeartPress } = useHeartToggle({
    onAuthRequired: () => {},
    onError: () => {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });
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
      const event = favourites.byId[item];

      const url = event
        ? `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}/tickets${
            event.redirectUrl
          }`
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
          onHeartPress={onHeartPress}
        />
      );
    },
    [favourites, selectedCountry, selectedLanguage, isLoading],
  );

  const data = isLoading && favourites.ids.length === 0 ? skeletonItems : favourites.ids;

  return (
    <View style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}>
      <Spacer spacing={24} />
      <Header title={t('Favourites')} canGoBack={false} isLoading={isLoading} />
      <Spacer spacing={24} />
      <FlatList
        ref={flatListRef}
        data={data}
        keyExtractor={(item) => item?.toString()}
        renderItem={renderEventItem}
        onEndReachedThreshold={0.5}
        contentContainerStyle={{ paddingHorizontal: 16 }}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={Separator}
        ListFooterComponent={() => <Footer tabBarHeight={tabBarHeight} />}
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
