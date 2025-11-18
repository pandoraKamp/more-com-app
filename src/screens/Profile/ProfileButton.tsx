import React from 'react';
import { StyleSheet, Text, TouchableOpacityProps, TouchableOpacity, View } from 'react-native';
import { IconProps } from 'react-native-vector-icons/Icon';

import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { useUserStore } from '@store';

export type ProfileButtonProps = TouchableOpacityProps & {
  title: string;
  value?: string;
  leftIconProps?: IconProps;
  rightIconProps?: IconProps;
};

export default function ProfileButton(props: ProfileButtonProps) {
  const { title, value, leftIconProps, rightIconProps, style, ...touchableProps } = props;
  const { fontScale } = useUserStore();

  return (
    <TouchableOpacity {...touchableProps} style={[styles.touchableContainer, style]}>
      <View style={styles.innerContainer}>
        {leftIconProps && (
          <>
            <MoreIcons
              name={leftIconProps.name}
              color={leftIconProps.color}
              size={(leftIconProps.size ?? 24) * fontScale}
            />
            <Spacer spacing={8} horizontal />
          </>
        )}
        <Text style={styles.buttonText} numberOfLines={1}>
          {title}
        </Text>
      </View>
      <View style={styles.row}>
        {value ? <Text style={styles.valueText} numberOfLines={1}>{value}</Text> : null}
        {value ? <Spacer spacing={8} horizontal /> : null}
        <MoreIcons
          name={rightIconProps?.name ?? 'chevron-bold'}
          size={(rightIconProps?.size ?? 24) * fontScale}
          color={rightIconProps?.color ?? Theme.colors.darkBlue[900]}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  touchableContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  buttonText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    flexShrink: 1,
  },
  valueText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    flexShrink: 1,
  },
  innerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
});
