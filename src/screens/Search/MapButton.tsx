import Spacer from '@components/Spacer';
import { StackActions, useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';
import { StyleSheet, Text, Pressable, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBottomTabBarHeight } from '../../hooks/useBottomTabBarHeight';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { useUserStore } from '@store';
import { SEARCH_ROUTES } from '../../constants/routes';

const MapButton = () => {
  const t = useT();
  const navigation = useNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const { isHuaweiDevice, fontScale } = useUserStore();
  const { bottom } = useSafeAreaInsets();
  const bottomInset = tabBarHeight + Platform.select({ ios: 18, android: bottom || 18 });

  return !isHuaweiDevice ? (
    <Pressable
      style={({ pressed }) => [
        {
          bottom: bottomInset,
          backgroundColor: pressed ? Theme.colors.purple[900] : Theme.colors.purple[500],
        },
        styles.mapButton,
      ]}
      onPress={() => navigation.dispatch(StackActions.push(SEARCH_ROUTES.MAP_SCREEN as never))}
    >
      <MoreIcons name="location-marker" color={Theme.colors.white} size={24 * fontScale} />
      <Spacer spacing={2} horizontal />
      <Text style={[styles.subCategoryText, styles.mapButtonText]}>{t('View map')}</Text>
    </Pressable>
  ) : null;
};

const styles = StyleSheet.create({
  mapButton: {
    position: 'absolute',
    right: 16,
    borderRadius: 24,
    paddingTop: 6,
    paddingBottom: 8,
    paddingLeft: 8,
    paddingRight: 16,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10000,
    elevation: 2,
  },
  mapButtonText: {
    color: Theme.colors.white,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
    top: Platform.select({ ios: 2, android: 0 }),
  },
  subCategoryText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
  },
});

export default MapButton;
