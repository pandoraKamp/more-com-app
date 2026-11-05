import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, Platform } from 'react-native';
import { useT } from '@transifex/react';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore } from '@store';
import { useBottomTabBarHeight } from '../hooks/useBottomTabBarHeight';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import LoaderOverlay from '@components/LoaderOverlay';
import ProfileLoginPromptScreen from './ProfileLoginPromptScreen';

import { Theme } from '@theme';

const gradient = require('../../assets/animations/in_app_gradient.json');

const LoginPromptScreen = ({ tabName }) => {
  const t = useT();
  const { login } = useAuthStore();
  const { top } = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    const result = await login();

    // If login failed (user dismissed), hide the loader
    if (!result) {
      setIsLoggingIn(false);
    }
    // If login succeeded, keep loader visible until navigation happens
  };

  const UI_MAPPER = {
    ['Favourites']: {
      title: (
        <Text style={styles.subtitle}>
          {t('Sign in or create an account to keep all your favourites in one place!')}
        </Text>
      ),
      image: require('../../assets/images/favs_3d.png'),
    },
    ['Orders']: {
      title: <Text style={styles.subtitle}>{t('Sign in or create an account to manage all your orders easily!')}</Text>,
      image: require('../../assets/images/orders_3d.png'),
    },
  };

  if (tabName === 'Profile') {
    return <ProfileLoginPromptScreen />;
  }

  return (
    <>
      <View
        style={[styles.container, { paddingTop: top, paddingBottom: tabBarHeight, justifyContent: 'space-between' }]}
      >
        <LottieView
          source={gradient}
          autoPlay
          loop
          renderMode={Platform.select({ android: 'SOFTWARE' })}
          style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.2 }] }]}
        />
        <View style={{ alignSelf: 'flex-end' }}>{UI_MAPPER?.[tabName]?.header}</View>
        <View style={[styles.innerContainer, tabName === 'Profile' ? { top: -40 } : {}]}>
          <Image source={UI_MAPPER?.[tabName]?.image} style={styles.image} resizeMode="contain" />
          <Spacer spacing={8} />
          {UI_MAPPER?.[tabName]?.title}
          <Spacer spacing={24} />
          <PrimaryButton primaryLabel={t('Sign up')} onPress={handleLogin} fitContent />
        </View>
        <View />
      </View>
      <LoaderOverlay visible={isLoggingIn} />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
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
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default LoginPromptScreen;
