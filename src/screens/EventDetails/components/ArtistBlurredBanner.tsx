import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';

type Props = {
  imageUrl: string;
  height: number;
};

/** Blurred background behind the artist header — same as the event case. */
const ArtistBlurredBanner: React.FC<Props> = ({ imageUrl, height }) => (
  <View style={[styles.container, { height }]} pointerEvents="none">
    <FastImage
      source={{ uri: imageUrl }}
      style={StyleSheet.absoluteFillObject}
      resizeMode={FastImage.resizeMode.cover}
    />
    <BlurView
      blurType={Platform.OS === 'ios' ? 'regular' : 'light'}
      blurAmount={10}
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

export default ArtistBlurredBanner;
