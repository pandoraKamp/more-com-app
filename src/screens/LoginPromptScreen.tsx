import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Image, Platform } from 'react-native';
import { useT } from '@transifex/react';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { useAuthStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import ProfileHeader from './Profile/ProfileHeader';

import { Theme } from '@theme';

const gradient = require('../../assets/animations/onboarding.json');

const LoginPromptScreen = ({ tabName }) => {
  const t = useT();
  const { login } = useAuthStore();
  const { top } = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const navigation = useNavigation();
  const UI_MAPPER = {
    ['Favourites']: {
      header: <Text style={styles.header}>{t('Wishlist')}</Text>,
      title: t('Sign in and never lose track of your wishlist!'),
      image: require('../../assets/images/favs_3d.png'),
    },
    ['Orders']: {
      header: <Text style={styles.header}>{t('Orders')}</Text>,
      title: t('Sign in to check your order history and status!'),
      image: require('../../assets/images/orders_3d.png'),
    },
    ['Profile']: {
      header: <ProfileHeader />,
      title: t('Sign in to manage your profile and preferences!'),
      image: require('../../assets/images/profile_3d.png'),
    },
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (tabName === 'Profile') {
        Intercom.setLauncherVisibility(Visibility.VISIBLE);
        Intercom.setBottomPadding(tabBarHeight + 140);
      }
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('blur', () => {
      if (tabName === 'Profile') {
        Intercom.setLauncherVisibility(Visibility.GONE);
      }
    });
    return unsubscribe;
  }, [navigation]);

  return (
    <View style={[styles.container, { paddingTop: top }]}>
      <LottieView
        source={gradient}
        autoPlay
        loop
        renderMode="SOFTWARE"
        style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.2 }] }]}
      />
      {UI_MAPPER?.[tabName]?.header}
      <Spacer spacing={172} />
      <View style={styles.innerContainer}>
        <Image source={UI_MAPPER?.[tabName]?.image} style={styles.image} resizeMode="contain" />
        <Spacer spacing={8} />
        <Text style={styles.subtitle}>{UI_MAPPER?.[tabName]?.title}</Text>
        <Spacer spacing={24} />
        <PrimaryButton primaryLabel={t('Login')} onPress={() => login()} />
      </View>
      <View />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  innerContainer: {
    alignItems: 'center',
    backgroundColor: Theme.colors.white,
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 16,
    borderRadius: 8,
  },
  image: {
    height: 84,
    width: 84,
  },
  header: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    paddingVertical: 24,
    color: Theme.colors.white,
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default LoginPromptScreen;
