import React from 'react';
import { Pressable, PressableProps } from 'react-native';
import { MoreIcons } from '../icons';
import { IconProps } from 'react-native-vector-icons/Icon';

export type IconButtonProps = PressableProps & IconProps;

export default function IconButton(props: IconButtonProps) {
  const { name, size, color, children, ...touchableProps } = props;

  return (
    <Pressable {...touchableProps}>
      <MoreIcons name={name} size={size} color={color} />
      {children}
    </Pressable>
  );
}
