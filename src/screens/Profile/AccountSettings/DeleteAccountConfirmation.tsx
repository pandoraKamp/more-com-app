import { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import ButtonPair from '@components/buttons/ButtonPair';

import { Theme } from '@theme';

const DeleteAccount = forwardRef<
  ActionSheetRef,
  {
    isLoading: boolean;
    onDismiss: () => void;
    onConfirm: () => void;
  }
>((props, ref) => {
  const { isLoading, onDismiss, onConfirm } = props;
  const t = useT();

  return (
    <BottomSheet ref={ref} title={t('Delete account')} onClose={onDismiss}>
      <Spacer spacing={16} />
      <Text style={styles.subtitle}>{t('Are you sure you want to delete your account?')}</Text>
      <Spacer spacing={24} />
      <ButtonPair
        secondaryLabel={t('Cancel')}
        primaryLabel={t('Yes')}
        onSecondaryPress={onDismiss}
        onPrimaryPress={onConfirm}
        horizontal
        isLoading={isLoading}
      />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.black,
  },
});

export default DeleteAccount;
