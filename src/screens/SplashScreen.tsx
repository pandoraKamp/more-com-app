// SplashScreen.js
import React, { forwardRef } from 'react';
import { StyleSheet, View, Platform, StatusBar } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

interface SplashScreenProps {
  onAnimationFinish?: () => void;
  onReady?: () => void;
}

const SplashScreen = forwardRef<LottieView, SplashScreenProps>((props, ref) => {
  const { onAnimationFinish, onReady } = props;
  const handleFinish = () => {
    onAnimationFinish?.();
  };

  const handleLayout = () => {
    // Notify parent that splash screen is rendered and painted
    // Add small delay to ensure the purple background is actually painted
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        onReady?.();
      });
    });
  };

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <StatusBar barStyle="dark-content" backgroundColor={'transparent'} translucent />
      <LottieView
        ref={ref}
        source={require('../../assets/animations/Splash_screen_confetti.json')}
        autoPlay={false}
        loop={false}
        renderMode="SOFTWARE"
        onAnimationFinish={handleFinish}
        style={[StyleSheet.absoluteFillObject, Platform.OS === 'android' ? { transform: [{ scale: 1.08 }] } : null]}
      />
    </View>
  );
});

export default SplashScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.purple[500],
    justifyContent: 'center',
    alignItems: 'center',
  },
});
