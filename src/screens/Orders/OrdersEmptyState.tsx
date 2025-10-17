import { useT } from '@transifex/react';
import { useCallback } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useEventStore } from '@store';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';

import { PrimaryButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const OrdersEmptyState = ({ selected, onPress }: { selected: string; onPress: () => void }) => {
  const t = useT();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation();
  const { setSelectedCategory } = useEventStore();

  const handleNavigation = useCallback(() => {
    setSelectedCategory('all');
    navigation.navigate('SearchStack', {
      screen: 'ExploreScreen',
      params: { redirectUrl: 'FavouritesStack' },
    });
  }, [navigation, setSelectedCategory]);

  return selected === 'active' ? (
    <View style={{ flex: 1, justifyContent: 'center', alignContent: 'center', paddingBottom: tabBarHeight + 16 }}>
      <Spacer spacing={24} />
      <View style={styles.container}>
        <MoreIcons size={64} name="ticket" color={Theme.colors.grey[700]} />
        <Spacer spacing={8} />
        <Text style={styles.title}>{t('Nothing planned?')}</Text>
        <Spacer spacing={8} />
        <Text style={styles.subtitle}>{t('Time to book tickets for your next event.')}</Text>
        <Spacer spacing={16} />
        <PrimaryButton primaryLabel={t('Explore events')} onPress={handleNavigation} fitContent />
      </View>
    </View>
  ) : (
    <View style={{ flex: 1, justifyContent: 'center', alignContent: 'center', paddingBottom: tabBarHeight + 16 }}>
      <Spacer spacing={24} />
      <View style={styles.container}>
        <MoreIcons size={64} name="ticket" color={Theme.colors.grey[700]} />
        <Spacer spacing={8} />
        <Text style={styles.title}>{t('Looks like you haven’t attended any events yet.')}</Text>
        <Spacer spacing={8} />
        <Text style={styles.subtitle}>{t('Check back after your next event!')}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 8,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: 64, height: 64 },
  title: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.grey[900],
  },
});

export default OrdersEmptyState;
