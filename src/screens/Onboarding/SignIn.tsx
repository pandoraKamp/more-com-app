import { Platform, StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';

import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';

import { useAuthStore, useUserStore } from '@store';

import LottieView from 'lottie-react-native';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const gradient = require('../../../assets/animations/onboarding.json');
const wordings = require('../../../assets/animations/Text.json');

const SignIn = () => {
  const t = useT();
  const { top, bottom } = useSafeAreaInsets();
  const { login } = useAuthStore();
  const { tokens } = useAuthStore();
  const { hasCompletedOnboarding, setHasCompletedOnboarding } = useUserStore();

  const finishOnboarding = async () => {
    setTimeout(() => setHasCompletedOnboarding(true), 200);
  };

  useEffect(() => {
    if (tokens?.accessToken) {
      finishOnboarding();
    }
  }, [tokens?.accessToken, hasCompletedOnboarding]);

  return (
    <View style={[styles.container, { paddingBottom: bottom, paddingTop: top }]}>
      <LottieView
        source={gradient}
        autoPlay
        loop
        renderMode="SOFTWARE" // Android-safe
        style={[StyleSheet.absoluteFillObject, Platform.OS === 'android' ? { transform: [{ scale: 1.08 }] } : null]}
      />
      <LottieView
        source={wordings}
        autoPlay
        loop
        renderMode="SOFTWARE"
        style={{ position: 'absolute', width: 214, height: 240, top: 88, left: 16 }}
      />
      <View style={[styles.actions, { paddingBottom: bottom + 32 }]}>
        <PrimaryButton primaryLabel={t('Sign in')} onPress={login} />
        <Spacer spacing={16} />
        <SecondaryButton label={t('Continue as guest')} onPress={finishOnboarding} outline />
      </View>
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
    zIndex: 1000,
  },
});

export default SignIn;
