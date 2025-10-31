// SplashScreen.js
import React, { forwardRef } from 'react';
import { StyleSheet, View, Platform, StatusBar } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

const SplashScreen = forwardRef((props, ref) => {
  const { onAnimationFinish } = props;
  const handleFinish = (isCancelled?: boolean) => {
    if (isCancelled) return;
    onAnimationFinish?.();
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={'transparent'} translucent />
      <LottieView
        ref={ref}
        source={require('../../assets/animations/splash2.json')}
        autoPlay={false}
        loop={false}
        onAnimationFinish={handleFinish}
        renderMode="SOFTWARE"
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
