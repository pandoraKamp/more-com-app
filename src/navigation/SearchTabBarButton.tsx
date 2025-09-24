import React from 'react';
import { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { Platform, StyleSheet, TouchableOpacity } from 'react-native';
import { Shadow } from 'react-native-shadow-2';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SearchTabBarButton(
  props: BottomTabBarButtonProps & { active: boolean; activeColor: string; inactiveColor: string },
) {
  const { onPress, active, activeColor, inactiveColor } = props;
  const { bottom } = useSafeAreaInsets();

  return (
    <TouchableOpacity
      onPress={onPress}
      style={{ position: 'absolute', alignSelf: 'center', bottom: Platform.OS === 'ios' ? bottom + 4 : 30 }}
    >
      <Shadow
        style={styles.centralBtn}
        startColor={Theme.colors.darkBlue[50]}
        distance={4}
        containerStyle={styles.centralBtnContainer}
      >
        <MoreIcons name="main-search" size={16} color={active ? activeColor : inactiveColor} />
      </Shadow>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  centralBtn: {
    backgroundColor: Theme.colors.white,
    width: 51,
    height: 51,
    borderRadius: 51 / 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centralBtnContainer: {
    bottom: 12,
  },
});
