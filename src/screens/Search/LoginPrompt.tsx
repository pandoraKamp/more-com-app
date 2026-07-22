import React, { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';

import { Theme } from '@theme';

type LoginPromptProps = {
  onPrimaryPress: () => void;
  onSecondaryPress: () => void;
};

const LoginPrompt = forwardRef<ActionSheetRef, LoginPromptProps>((props, ref) => {
  const t = useT();
  const { onPrimaryPress, onSecondaryPress } = props;

  return (
    <BottomSheet
      ref={ref}
      title={t('All your tickets in one place')}
      titleAlign="center"
      image={require('../../../assets/images/profile_3d.png')}
      gestureEnabled={false}
      closable={false}
    >
      <Text style={styles.subtitle}>
        {t('Sign in or create an account for quick and easy access to your orders.')}
      </Text>
      <Spacer spacing={24} />
      <PrimaryButton primaryLabel={t('Sign up')} onPress={onPrimaryPress} />
      <Spacer spacing={16} />
      <SecondaryButton label={t('Continue as a guest')} onPress={onSecondaryPress} outline />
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
