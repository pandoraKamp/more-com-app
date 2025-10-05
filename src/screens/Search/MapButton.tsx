import Spacer from '@components/Spacer';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MapButton = () => {
  const t = useT();
  const navigation = useNavigation();
  const tabBarHeight = useBottomTabBarHeight();
  const { bottom } = useSafeAreaInsets();

  return (
    <TouchableOpacity
      style={[{ bottom: tabBarHeight + 18 }, styles.mapButton]}
      onPress={() => navigation.navigate('MapScreen' as never)}
    >
      <MoreIcons name="location-marker" color={Theme.colors.white} size={24} />
      <Spacer spacing={2} horizontal />
      <Text style={[styles.subCategoryText, styles.mapButtonText]}>{t('View map')}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  mapButton: {
    position: 'absolute',
    right: 16,
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 24,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  mapButtonText: { color: Theme.colors.white, fontFamily: Theme.fonts.fontFamily.semibold, includeFontPadding: false },
  subCategoryText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
  },
});

export default MapButton;
