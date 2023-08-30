import React from 'react';
import { BottomTabBarButtonProps } from '@react-navigation/bottom-tabs';
import { Pressable, StyleSheet } from 'react-native';
import { Shadow } from 'react-native-shadow-2';
import { MoreIcons } from '../../components/icons';

export default function SearchTabBarButton(
  props: BottomTabBarButtonProps & { active: boolean; activeColor: string; inactiveColor: string },
) {
  const { onPress, active, activeColor, inactiveColor } = props;

  return (
    <Pressable onPress={onPress}>
      <Shadow style={styles.centralBtn} offset={[0, 3]} startColor="rgba(233, 232, 236, 0.4)" distance={4}>
        <MoreIcons name="search" size={32} color={active ? activeColor : inactiveColor} />
      </Shadow>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centralBtn: {
    backgroundColor: '#fff',
    width: 51,
    height: 51,
    borderRadius: 51 / 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
