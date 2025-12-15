// SplashScreen.js
import React, { forwardRef, useEffect, useRef } from 'react';
import { StyleSheet, View, Platform, StatusBar, Animated, Easing } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

const SplashScreen = forwardRef((props, ref) => {
  const { onAnimationFinish } = props;
  const fadeOpacity = useRef(new Animated.Value(0)).current;
  const lottieRef = useRef<LottieView>(null);
  const handleFinish = (isCancelled?: boolean) => {
    if (isCancelled) return;
    onAnimationFinish?.();
  };

  useEffect(() => {
    const fadeInTimeout = setTimeout(() => {
      Animated.timing(fadeOpacity, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        if (lottieRef && typeof lottieRef !== 'function') {
          const anim = lottieRef.current as LottieView;

          // Start playing animation
          anim?.play();

          // get animation duration
          const duration = anim?.getDuration?.() || 2000;

          // Start fade-out BEFORE animation finishes
          setTimeout(() => {
            Animated.timing(fadeOpacity, {
              toValue: 0,
              duration: 300,
              easing: Easing.in(Easing.cubic),
              useNativeDriver: true,
            }).start();
          }, duration - 300);
        }
      });
    }, 300);

    return () => clearTimeout(fadeInTimeout);
  }, [lottieRef]);

  // Show festive splash screen only for existing customers
  return (
    <Animated.View style={[styles.container, { opacity: fadeOpacity }]}>
      <StatusBar barStyle="dark-content" backgroundColor={'transparent'} translucent />
      <LottieView
        ref={ref as any}
        source={require('../../assets/animations/Christmas_Splash_Screen.json')}
        autoPlay={false}
        loop={false}
        onAnimationFinish={handleFinish}
        speed={1}
        renderMode={Platform.OS === 'android' ? 'HARDWARE' : 'AUTOMATIC'}
        style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.08 }] }]}
      />
      <LottieView
        ref={lottieRef as any}
        source={require('../../assets/animations/Snowing.json')}
        autoPlay={false}
        loop={false}
        onAnimationFinish={handleFinish}
        renderMode="SOFTWARE"
        duration={2000}
        style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.08 }] }]}
      />
    </Animated.View>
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
