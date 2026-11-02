import React, { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';

import { Theme } from '@theme';

type LinkOrderLoginPromptProps = {
  onSignIn: () => void;
};

const LinkOrderLoginPrompt = forwardRef<BottomSheetRef, LinkOrderLoginPromptProps>(({ onSignIn }, ref) => {
  const t = useT();

  return (
    <BottomSheet
      ref={ref}
      title={t('Add the order to your account')}
      titleAlign="center"
      image={require('../../../assets/images/profile_3d.png')}
    >
      <Text style={styles.subtitle}>{t('Sign in or create an account to link your order to your account.')}</Text>
      <Spacer spacing={24} />
      <PrimaryButton primaryLabel={t('Sign in')} onPress={onSignIn} />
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

export default LinkOrderLoginPrompt;
