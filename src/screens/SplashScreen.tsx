// SplashScreen.js
import React, { useEffect } from 'react';
import { StyleSheet, SafeAreaView, Dimensions } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

import Intercom, { Visibility } from '@intercom/intercom-react-native';

const SplashScreen = ({ onAnimationFinish }) => {
  const animationRef = React.useRef(null);
  const { width, height } = Dimensions.get('window');

  useEffect(() => {
    Intercom.setLauncherVisibility(Visibility.GONE);
  }, []);


  return (
    <SafeAreaView style={styles.container}>
      <LottieView
        ref={animationRef}
        source={require('../../assets/animations/splash2.json')}
        autoPlay
        loop={false}
        onAnimationFinish={onAnimationFinish}
        style={{ height, width }}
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
