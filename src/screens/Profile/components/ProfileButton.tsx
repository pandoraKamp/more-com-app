import React from 'react';
import { StyleSheet, Text, TouchableHighlight, TouchableHighlightProps, View } from 'react-native';
import { IconProps } from 'react-native-vector-icons/Icon';
import { MoreIcons } from '@components/icons';
import { Theme } from '@theme';

export type ProfileButtonProps = TouchableHighlightProps & {
  title: string;
  leftIconProps?: IconProps;
  rightIconProps?: IconProps;
};

export default function ProfileButton(props: ProfileButtonProps) {
  const { title, leftIconProps, rightIconProps, ...touchableProps } = props;

  return (
    <TouchableHighlight {...touchableProps}>
      <View style={styles.buttonContainer}>
        <View style={styles.innerContainer}>
          {leftIconProps && (
            <MoreIcons
              name={leftIconProps.name}
              color={leftIconProps.color}
              size={leftIconProps.size}
              style={styles.iconStyle}
            />
          )}
          <Text style={styles.buttonText}>{title}</Text>
        </View>
        <MoreIcons
          name={rightIconProps?.name ?? 'chevron-right'}
          size={rightIconProps?.size ?? 24}
          color={rightIconProps?.color ?? Theme.colors.darkBlue[900]}
        />
      </View>
    </TouchableHighlight>
  );
}

const styles = StyleSheet.create({
  buttonContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  buttonText: {
    fontFamily: 'AvertaPE-Regular',
    lineHeight: 24,
    fontSize: 16,
    fontWeight: '400',
    color: Theme.colors.darkBlue[900],
  },
  innerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconStyle: {
    marginRight: 4,
  },
});
