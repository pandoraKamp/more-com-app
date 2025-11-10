import React, { useState } from 'react';
import { View, Text, StyleSheet, Image, Platform, ScrollView } from 'react-native';
import { useT } from '@transifex/react';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore } from '@store';
import { useBottomTabBarHeight } from '../hooks/useBottomTabBarHeight';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import ProfileHeader from './Profile/ProfileHeader';
import LoaderOverlay from '@components/LoaderOverlay';

import { Theme } from '@theme';
import Divider from '@components/Divider';
import GeneralSettings from './Profile/Settings/GeneralSettings';

const gradient = require('../../assets/images/Gradients_homepage.png');

const ProfileLoginPromptScreen = () => {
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

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: top, paddingBottom: tabBarHeight }]}
        showsVerticalScrollIndicator={false}
      >
        <Image source={gradient} style={styles.gradient} resizeMode="contain" />
        <View style={styles.profileContainer}>
          <ProfileHeader />
        </View>
        <View style={styles.innerContainer}>
          <Image source={require('../../assets/images/profile_3d.png')} style={styles.image} resizeMode="contain" />
          <Spacer spacing={8} />
          <Text style={styles.subtitle}>
            {t('Sign in or create an account to customize your profile and preferences!')}
          </Text>
          <Spacer spacing={24} />
          <PrimaryButton primaryLabel={t('Sign up')} onPress={handleLogin} fitContent />
        </View>
        <Spacer spacing={8} />
        <Spacer spacing={16} />
        <Divider />
        <Spacer spacing={16} />
        <Spacer spacing={8} />
        <GeneralSettings />
        <Spacer spacing={24} />
      </ScrollView>
      <LoaderOverlay visible={isLoggingIn} />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.grey[300],
  },
  profileContainer: { alignSelf: 'flex-end', paddingTop: 20 },
  innerContainer: {
    alignItems: 'center',
    padding: 16,
  },
  image: {
    height: 84,
    width: 84,
  },
  gradient: {
    width: 1215,
    height: 1079,
    top: Platform.OS === 'android' ? -750 : -700,
    left: -550,
    position: 'absolute',
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default ProfileLoginPromptScreen;
