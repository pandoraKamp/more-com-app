import { forwardRef } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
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
    <ActionSheet
      ref={ref}
      gestureEnabled
      indicatorStyle={styles.indicator}
      onClose={onDismiss}
      containerStyle={styles.container}
      safeAreaInsets={{ top: 0, bottom: 0, left: 0, right: 0 }}
    >
      <Spacer spacing={16} />
      <Text style={styles.title}>{t('Delete account')}</Text>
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
      <Spacer spacing={Platform.OS === 'android' ? 32 : 48} />
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16 },
  indicator: {
    marginTop: 16,
    width: 48,
    height: 4,
    backgroundColor: Theme.colors.darkBlue[200],
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.black,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.black,
  },
});

export default DeleteAccount;
