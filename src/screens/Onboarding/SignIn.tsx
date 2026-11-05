import { Platform, StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';

import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';
import LoaderOverlay from '@components/LoaderOverlay';

import { useAuthStore, useUserStore } from '@store';

import LottieView from 'lottie-react-native';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const gradient = require('../../../assets/animations/onboarding_gradient.json');
const english_wordings = require('../../../assets/animations/tagline_en.json');
const greek_wordings = require('../../../assets/animations/tagline_gr.json');

const SignIn = () => {
  const t = useT();
  const { top, bottom } = useSafeAreaInsets();
  const { login } = useAuthStore();
  const { isAuthenticated } = useAuthStore();
  const { setHasCompletedOnboarding, selectedLanguage } = useUserStore();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const finishOnboarding = async () => {
    setTimeout(() => setHasCompletedOnboarding(true), 200);
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    const result = await login();

    // If login failed (user dismissed), hide the loader
    if (!result) {
      setIsLoggingIn(false);
    }
    // If login succeeded, keep loader visible - useEffect will handle navigation
  };

  useEffect(() => {
    if (isAuthenticated) {
      // Keep loader visible during onboarding completion
      finishOnboarding();
    }
  }, [isAuthenticated]);

  return (
    <View style={[styles.container, { paddingTop: top }]}>
      <LottieView
        source={gradient}
        autoPlay
        loop
        renderMode={Platform.select({ android: 'SOFTWARE' })}
        style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.2 }] }]}
      />
      <LottieView
        source={selectedLanguage?.code === 'el' ? greek_wordings : english_wordings}
        autoPlay
        loop={false}
        renderMode={Platform.select({ android: 'SOFTWARE' })}
        style={{ position: 'absolute', width: 240, height: 300, top: 88, left: 16 }}
      />
      <View style={[styles.actions, { paddingBottom: Platform.OS === 'ios' ? 48 : 32 }]}>
        <PrimaryButton primaryLabel={t('Sign in')} onPress={handleLogin} />
        <Spacer spacing={16} />
        <SecondaryButton label={t('Continue as guest')} onPress={finishOnboarding} outline />
      </View>
      <LoaderOverlay visible={isLoggingIn} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  actions: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
});

export default SignIn;
