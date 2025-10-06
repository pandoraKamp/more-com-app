// SplashScreen.js
import React, { useEffect } from 'react';
import { StyleSheet, SafeAreaView, Dimensions, View, Platform } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

const SplashScreen = ({ onAnimationFinish }) => {
  const animationRef = React.useRef(null);
  const { width, height } = Dimensions.get('window');

  const handleFinish = (isCancelled?: boolean) => {
    if (isCancelled) return;
    onAnimationFinish?.();
  };

  return (
    <View style={styles.container}>
      <LottieView
        ref={animationRef}
        source={require('../../assets/animations/splash2.json')}
        autoPlay
        loop={false}
        onAnimationFinish={handleFinish}
        renderMode="SOFTWARE"
        style={[StyleSheet.absoluteFillObject, Platform.OS === 'android' ? { transform: [{ scale: 1.08 }] } : null]}
      />
    </View>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.purple[500],
    justifyContent: 'center',
    alignItems: 'center',
  },
});
