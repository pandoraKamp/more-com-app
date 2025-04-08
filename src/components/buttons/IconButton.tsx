import React from 'react';
import { TouchableOpacity, TouchableOpacityProps } from 'react-native';
import { MoreIcons } from '../icons';
import { IconProps } from 'react-native-vector-icons/Icon';

export type IconButtonProps = TouchableOpacityProps & IconProps;

export default function IconButton(props: IconButtonProps) {
  const { name, size, color, children, ...touchableProps } = props;

  return (
    <TouchableOpacity {...touchableProps}>
      <MoreIcons name={name} size={size} color={color} />
      {children}
    </TouchableOpacity>
  );
}
