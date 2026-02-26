import React from 'react';
import { requireNativeComponent, StyleProp, ViewStyle } from 'react-native';

interface MarkerImageProps {
  source: string;
  style?: StyleProp<ViewStyle>;
}

const NativeMarkerImage = requireNativeComponent<MarkerImageProps>('MarkerImageView');

export const MarkerImage: React.FC<MarkerImageProps> = ({ source, style }) => {
  return <NativeMarkerImage source={source} style={style} />;
};
