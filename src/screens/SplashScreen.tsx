// SplashScreen.js
import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

const SplashScreen = ({ onAnimationFinish }) => {
  return (
    <SafeAreaView style={styles.container}>
      <LottieView
        source={require('../../assets/animations/splash1.json')} 
        autoPlay
        loop={false}
        onAnimationFinish={onAnimationFinish}
        style={StyleSheet.absoluteFillObject}
      />
    </SafeAreaView>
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
