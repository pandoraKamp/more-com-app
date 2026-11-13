import React, { useContext, useEffect } from 'react';
import { View, Text, StyleSheet, Image, Platform } from 'react-native';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Spacer from '@components/Spacer';
import { SplashContext } from '../../InitializationWrapper';

import { Theme } from '@theme';
import LottieView from 'lottie-react-native';

const gradient = require('../../assets/animations/in_app_gradient.json');

const NoInternetScreen = () => {
  const t = useT();
  const { top, bottom } = useSafeAreaInsets();
  // The splash overlay fades only after the content under it reports ready, as RootNavigator does from onReady.
  const { onNavReady, onNavUnready } = useContext(SplashContext);
  useEffect(() => {
    onNavReady();
    return onNavUnready;
  }, [onNavReady, onNavUnready]);

  return (
    <>
      <View style={[styles.container, { paddingTop: top, paddingBottom: bottom }]}>
        <LottieView
          source={gradient}
          autoPlay
          loop
          renderMode={Platform.select({ android: 'SOFTWARE' })}
          style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.2 }] }]}
        />
        <View style={styles.innerContainer}>
          <Image source={require('../../assets/images/offline_3d.png')} style={styles.image} resizeMode="contain" />
          <Spacer spacing={8} />
          <Text style={styles.title}>{t('Looks like you’re offline')}</Text>
          <Text style={styles.subtitle}>{t('Please check your internet connection to continue.')}</Text>
        </View>
        <View />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  profileContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  innerContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 16,
    borderRadius: 8,
  },
  image: {
    height: 84,
    width: 84,
  },
  title: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default NoInternetScreen;
