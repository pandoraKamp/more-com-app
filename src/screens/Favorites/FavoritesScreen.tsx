import Spacer from '@components/Spacer';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useFocusEffect } from '@react-navigation/native';
import GenericCard from '@screens/Search/GenericCard';
import { useEventStore, useUserStore } from '@store';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { useCallback, useRef } from 'react';
import { FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FavouritesEmptyState from './FavouritesEmptyState';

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

  const handleNavigation = () => {
    setSelectedCategory('all');
    navigation.navigate('SearchStack', { screen: 'ExploreScreen', params: { fromHome: true } });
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
        event.redirectUrl
      }`;

      return (
        <GenericCard
          imageUrl={event.imageUrl}
          title={event.name}
          dates={event.dates}
          venue={event.venue}
          isFavorite
          isLoading={false}
          style={{ width: '100%' }}
          url={url}
        />
      );
    },
    [favorites, selectedCountry, selectedLanguage],
  );

  return (
    <View style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}>
      <View style={styles.titleContainer}>
        <Text style={styles.title}>{t('Favourites')}</Text>
        <FlatList
          ref={flatListRef}
          data={favorites}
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
