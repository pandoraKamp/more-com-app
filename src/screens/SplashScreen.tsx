// SplashScreen.js
import React, { useEffect } from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';
import { useFocusEffect } from '@react-navigation/native';
import Intercom, { Visibility } from '@intercom/intercom-react-native';

const SplashScreen = ({ onAnimationFinish }) => {
  
  useEffect(() => {
    Intercom.setLauncherVisibility(Visibility.GONE);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <LottieView
        source={require('../../assets/animations/splash2.json')}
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
