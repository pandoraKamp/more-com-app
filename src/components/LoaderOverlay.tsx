import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Portal } from 'react-native-portalize';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

interface LoaderOverlayProps {
  visible?: boolean;
}

const LoaderOverlay: React.FC<LoaderOverlayProps> = ({ visible = true }) => {
  if (!visible) return null;

  return (
    <Portal>
      <View style={styles.container} pointerEvents="auto">
        <View style={styles.background} />
        <View style={styles.overlay}>
          <LottieView source={require('../../assets/animations/loader.json')} autoPlay loop style={styles.lottie} />
        </View>
      </View>
    </Portal>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Theme.colors.grey[300],
    opacity: 0.8,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lottie: {
    width: 40,
    height: 40,
  },
});

export default LoaderOverlay;
