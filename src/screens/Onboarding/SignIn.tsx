import { Image, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';

import { useAuthStore, useUserStore } from '@store';

import { Theme } from '@theme';

type LoginProps = {
  onGuestPress: () => void;
};

const SignIn = (props: LoginProps) => {
  const { onGuestPress } = props;
  const t = useT();
  const { login } = useAuthStore();

  return (
    <View style={styles.container}>
      <Spacer spacing={16} />
      <Text style={styles.subtitle}>{t('Sign in or create an account to unlock all features.')}</Text>
      <Spacer spacing={24} />
      <View style={styles.imageContainer}>
        <Image source={require('../../../assets/images/profile_3d.png')} style={styles.image} />
        <Spacer spacing={16} />
        <PrimaryButton primaryLabel="Sign in" onPress={() => login()} />
        <Spacer spacing={16} />
        <SecondaryButton label="Continue as guest" onPress={onGuestPress} outline />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  imageContainer: {
    alignItems: 'center',
  },
  image: {
    width: 84,
    height: 84,
  },
  title: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
    lineHeight: 18,
  },
  subtitle: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    lineHeight: 18,
  },
});
export default SignIn;
