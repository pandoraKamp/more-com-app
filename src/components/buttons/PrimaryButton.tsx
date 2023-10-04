import React from 'react';
import { Theme } from '@theme';
import { ColorValue, Pressable, PressableProps, StyleSheet, Text } from 'react-native';

export type PrimaryButtonProps = {
  text: string;
  highlightColor?: ColorValue | string;
  activeOpacity?: number;
};

export default function PrimaryButton(props: PressableProps & PrimaryButtonProps) {
  const { disabled, text, highlightColor, activeOpacity, style, ...otherProps } = props;
  return (
    <Pressable
      {...otherProps}
      style={StyleSheet.flatten([
        styles.button,
        style,
        ({ pressed }) => [pressed && { backgroundColor: highlightColor, opacity: activeOpacity }],
      ])}
      disabled={disabled}
      aria-disabled={disabled ?? false}
    >
      <Text style={styles.text}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'center',
    width: '100%',
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: Theme.colors.purple[500],
    justifyContent: 'center',
    borderRadius: 24,
  },
  text: {
    fontSize: 16,
    lineHeight: 16,
    fontWeight: '600',
    fontFamily: 'AvertaPE-Regular',
    color: '#fff',
    textAlign: 'center',
  },
});
