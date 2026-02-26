// SplashScreen.js
import React, { forwardRef, useEffect, useRef } from 'react';
import { StyleSheet, View, Platform, StatusBar } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

interface SplashScreenProps {
  onAnimationFinish?: () => void;
  onReady?: () => void;
}

const SplashScreen = forwardRef<LottieView, SplashScreenProps>((props, ref) => {
  const { onAnimationFinish, onReady } = props;
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasFinishedRef = useRef(false);

  const handleFinish = () => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;

    // Clear timeout if animation finished successfully
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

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

  useEffect(() => {
    // Safety timeout: Force finish after 5 seconds if Lottie animation fails
    // This prevents users from being stuck on splash screen on devices where
    // Lottie rendering fails (e.g., Redmi 12, budget Android devices)
    timeoutRef.current = setTimeout(() => {
      if (!hasFinishedRef.current) {
        handleFinish();
      }
    }, 5000);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <StatusBar barStyle="dark-content" backgroundColor={'transparent'} translucent />
      <LottieView
        ref={ref}
        source={require('../../assets/animations/Splash_screen_confetti.json')}
        autoPlay={false}
        loop={false}
        renderMode="AUTOMATIC"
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
