import { useT } from '@transifex/react';
import { useCallback } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { useEventStore, useUserStore } from '@store';
import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { TAB_ROUTES, SEARCH_ROUTES } from '../../constants/routes';

const emptyStateImage = require('../../../assets/images/ticket_empty_state.png');

const OrdersEmptyState = ({ selected, onPress }: { selected: string; onPress: () => void }) => {
  const t = useT();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation();
  const { setSelectedCategory } = useEventStore();
  const { fontScale } = useUserStore();
  const OFFSET = 32;
  const BUTTON_HEIGHT = 40;
  const BUTTON_SPACING = 16;

  const handleNavigation = useCallback(() => {
    setSelectedCategory('all');
    navigation.navigate(TAB_ROUTES.SEARCH_STACK, {
      screen: SEARCH_ROUTES.EXPLORE_SCREEN,
      params: { redirectUrl: TAB_ROUTES.ORDERS_STACK },
    });
  }, [navigation, setSelectedCategory]);

  return selected === 'active' ? (
    <View style={[styles.wrapper, { marginBottom: tabBarHeight + OFFSET }]}>
      <Image source={emptyStateImage} style={{ width: 64 * fontScale, height: 64 * fontScale }} resizeMode="contain" />
      <Spacer spacing={8} />
      <Text style={styles.title}>{t('Nothing planned?')}</Text>
      <Text style={styles.subtitle}>{t('Time to book tickets for your next event.')}</Text>
      <Spacer spacing={16} />
      <PrimaryButton primaryLabel={t('Explore events')} onPress={handleNavigation} fitContent />
    </View>
  ) : (
    <View style={[styles.wrapper, { paddingBottom: tabBarHeight + OFFSET + BUTTON_HEIGHT + BUTTON_SPACING }]}>
      <Image source={emptyStateImage} style={{ width: 64 * fontScale, height: 64 * fontScale }} resizeMode="contain" />
      <Spacer spacing={8} />
      <Text style={styles.title}>{t('Looks like you haven’t attended any events yet.')}</Text>
      <Text style={styles.subtitle}>{t('Check back after your next event!')}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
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
