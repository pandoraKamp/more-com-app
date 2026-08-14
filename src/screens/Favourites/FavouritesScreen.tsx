import { useT } from '@transifex/react';
import { useCallback, useRef } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import Config from 'react-native-config';
import { useMutation } from '@tanstack/react-query';

import { useAuthStore, useEventStore, useUserStore } from '@store';
import { useHeartToggle } from '../../hooks/useHeartToggle';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';
import { getFavourites } from '@api';
import { mapFavourites } from '../../mappings/getFavourites';

import GenericCard from '@screens/Search/GenericCard';
import FavouritesEmptyState from './FavouritesEmptyState';
import Spacer from '@components/Spacer';

import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { HomeToastTypes } from '../../constants/toast';
import { Theme } from '@theme';
import { SEARCH_ROUTES } from '../../constants/routes';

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
  const { authCookie } = useAuthStore();

  const { favourites, setFavourites, setSelectedCategory } = useEventStore();
  const { selectedCountry, selectedLanguage } = useUserStore();

  const flatListRef = useRef<FlatList<number>>(null);
  const { onHeartPress } = useHeartToggle({
    onAuthRequired: () => {},
    onError: () => {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });
  const { mutate: fetchFavourites, isLoading } = useMutation({
    mutationFn: getFavourites,
    onSuccess: (favourites: number[]) => {
      setFavourites(mapFavourites(favourites));
    },
  });
  const showSkeleton = isLoading && favourites.ids.length === 0;

  // Fetch favourites every time the tab is focused
  useFocusEffect(
    useCallback(() => {
      fetchFavourites();
    }, []),
  );

  const handleNavigation = useCallback(() => {
    setSelectedCategory('all');
    navigation.navigate(SEARCH_ROUTES.EXPLORE_SCREEN);
  }, [navigation, setSelectedCategory]);

  const EmptyState = useCallback(() => <FavouritesEmptyState onPress={handleNavigation} />, [handleNavigation]);

  const Footer = () => <Spacer spacing={tabBarHeight + 74} />;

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
          code={event?.code}
          imageUrl={event?.imageUrl}
          title={event?.name}
          dates={event?.dates}
          venue={event?.venue}
          isFavorite
          isLoading={showSkeleton}
          style={{ width: '100%' }}
          url={url}
          onHeartPress={onHeartPress}
        />
      );
    },
    [favourites, selectedCountry, selectedLanguage, showSkeleton],
  );

  const data = showSkeleton ? (skeletonItems as any) : favourites.ids;

  if (!isLoading && favourites.ids.length === 0) {
    return <EmptyState />;
  }

  return (
    <View style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}>
      <Spacer spacing={24} />
      <Text style={styles.title} numberOfLines={1}>
        {t('Favourites')}
      </Text>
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
        ListFooterComponent={Footer}
        initialNumToRender={20}
        maxToRenderPerBatch={20}
        windowSize={12}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Theme.colors.grey[200] },
  title: {
    paddingLeft: 16,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
});

export default FavouritesScreen;
