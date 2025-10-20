import React from 'react';
import { View, StyleSheet } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

interface LoaderOverlayProps {
  visible?: boolean;
}

const LoaderOverlay: React.FC<LoaderOverlayProps> = ({ visible = true }) => {
  if (!visible) return null;

  return (
    <>
      <View style={styles.background} />
      <View style={styles.overlay}>
        <LottieView
          source={require('../../assets/animations/loader.json')}
          autoPlay
          loop
          style={styles.lottie}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  background: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Theme.colors.darkBlue[900],
    opacity: 0.8,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lottie: {
    width: 40,
    height: 40,
  },
});

export default LoaderOverlay;
