import React from 'react';
import { StyleSheet, Text, TouchableOpacityProps, TouchableOpacity, View } from 'react-native';
import { IconProps } from 'react-native-vector-icons/Icon';

import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';
import Spacer from '@components/Spacer';

export type ProfileButtonProps = TouchableOpacityProps & {
  title: string;
  value?: string;
  leftIconProps?: IconProps;
  rightIconProps?: IconProps;
};

export default function ProfileButton(props: ProfileButtonProps) {
  const { title, value, leftIconProps, rightIconProps, ...touchableProps } = props;

  return (
    <TouchableOpacity {...touchableProps}>
      <View style={styles.buttonContainer}>
        <View style={styles.innerContainer}>
          {leftIconProps && (
            <>
              <MoreIcons
                name={leftIconProps.name}
                color={leftIconProps.color}
                size={leftIconProps.size}
                style={styles.iconStyle}
              />
              <Spacer spacing={4} horizontal />
            </>
          )}
          <Text style={styles.buttonText}>{title}</Text>
        </View>
        <View style={styles.row}>
          {value ? <Text style={styles.buttonText}>{value}</Text> : null}
          <Spacer spacing={4} horizontal />
          <MoreIcons
            name={rightIconProps?.name ?? 'chevron-bold'}
            size={rightIconProps?.size ?? 24}
            color={rightIconProps?.color ?? Theme.colors.darkBlue[900]}
          />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  buttonContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  buttonText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  innerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
