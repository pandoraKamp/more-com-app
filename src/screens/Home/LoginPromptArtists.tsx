import React, { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import { useAuthStore } from '@store';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';

import { Theme } from '@theme';

type LoginPromptProps = {
  onDismiss: () => void;
};

const LoginPrompt = forwardRef<ActionSheetRef, LoginPromptProps>((props, ref) => {
  const t = useT();
  const { onDismiss } = props;
  const { login } = useAuthStore();

  return (
    <BottomSheet
      ref={ref}
      title={t('Sign in to follow this artist')}
      titleAlign="center"
      image={require('../../../assets/images/artists.png')}
      onClose={onDismiss}
    >
      <Text style={styles.subtitle}>
        {t('Get updates on new releases, events, and announcements.')}
      </Text>
      <Spacer spacing={24} />
      <PrimaryButton primaryLabel={t('Sign up')} onPress={() => login()} />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default LoginPrompt;
