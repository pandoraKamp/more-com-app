import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { useT } from '@transifex/react';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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

  const UI_MAPPER = {
    ['Favourites']: {
      title: t('Sign in or create an account to keep all your favourites in one place!'),
      image: require('../../assets/images/favs_3d.png'),
    },
    ['Orders']: {
      title: t('Sign in or create an account to manage all your orders easily!'),
      image: require('../../assets/images/orders_3d.png'),
    },
  };

  if (tabName === 'Profile') {
    return (
      <View style={[styles.container, { paddingTop: top }]}>
        <ProfileHeader />
        <View style={styles.profileContainer}>
          <Image source={require('../../assets/images/profile_3d.png')} style={styles.image} resizeMode="contain" />
          <Spacer spacing={8} />
          <Text style={styles.subtitle}>
            {t('Sign in or create an account to customize your profile and preferences!')}
          </Text>
          <Spacer spacing={24} />
          <PrimaryButton primaryLabel={t('Sign up')} onPress={() => login()} fitContent />
          <View />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: top, justifyContent: 'center' }]}>
      <LottieView
        source={gradient}
        autoPlay
        loop
        renderMode="SOFTWARE"
        style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.2 }] }]}
      />
      <View style={[styles.innerContainer, { backgroundColor: Theme.colors.white }]}>
        <Image source={UI_MAPPER?.[tabName]?.image} style={styles.image} resizeMode="contain" />
        <Spacer spacing={8} />
        <Text style={styles.subtitle}>{UI_MAPPER?.[tabName]?.title}</Text>
        <Spacer spacing={24} />
        <PrimaryButton primaryLabel={t('Sign up')} onPress={() => login()} />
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
