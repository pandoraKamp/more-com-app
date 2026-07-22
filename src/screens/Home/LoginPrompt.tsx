import React, { forwardRef } from 'react';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';

import { useAuthStore } from '@store';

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
      title={t('Sign in or create an account to start saving your favourite events.')}
      titleAlign="center"
      image={require('../../../assets/images/favs_3d.png')}
      onClose={onDismiss}
    >
      <Spacer spacing={24} />
      <PrimaryButton primaryLabel={t('Sign up')} onPress={() => login()} />
    </BottomSheet>
  );
});

export default LoginPrompt;
