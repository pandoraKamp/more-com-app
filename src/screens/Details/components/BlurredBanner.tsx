import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { BlurView, BlurViewProps } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';

type Props = {
  imageUrl: string;
  height: number;
  blurType?: BlurViewProps['blurType'];
  blurAmount?: number;
};

/** Blurred image behind the top of a details view, fading to white at the bottom. */
const BlurredBanner: React.FC<Props> = ({
  imageUrl,
  height,
  blurType = Platform.OS === 'ios' ? 'regular' : 'light',
  blurAmount = 10,
}) => (
  <View style={[styles.container, { height }]} pointerEvents="none">
    <FastImage
      source={{ uri: imageUrl }}
      style={StyleSheet.absoluteFillObject}
      resizeMode={FastImage.resizeMode.cover}
    />
    <BlurView
      blurType={blurType}
      blurAmount={blurAmount}
      reducedTransparencyFallbackColor="white"
      style={StyleSheet.absoluteFillObject}
    />
    <LinearGradient colors={['transparent', 'white']} style={styles.gradient} />
  </View>
);

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 220 : 110,
  },
});

export default BlurredBanner;
