import React, { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { BottomSheetRef } from '@components/BottomSheet';
import { useT } from '@transifex/react';

import { useAuthStore } from '@store';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';

import { Theme } from '@theme';

type LoginPromptProps = {
  onDismiss: () => void;
};

const LoginPrompt = forwardRef<BottomSheetRef, LoginPromptProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;
  const { login } = useAuthStore();

  return (
    <BottomSheet
      ref={ref}
      titleAlign="center"
      image={require('../../../assets/images/artists.png')}
      onClose={onDismiss}
    >
      <Text style={styles.title}>{t('Sign in to follow this artist')}</Text>
      <Text style={styles.subtitle}>{t('Get updates on new releases, events, and announcements.')}</Text>
      <Spacer spacing={24} />
      <PrimaryButton
        primaryLabel={t('Sign up')}
        onPress={() => {
          onDismiss();
          login();
        }}
      />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  title: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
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

export default LoginPrompt;
