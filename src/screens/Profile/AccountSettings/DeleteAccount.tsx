import { StyleSheet, Text } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import { Theme } from '@theme';
import { forwardRef } from 'react';
import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';

const DeleteAccount = forwardRef<
  ActionSheetRef,
  {
    onDismiss: () => void;
  }
>((props, ref) => {
  const { onDismiss } = props;
  const t = useT();

  return (
    <ActionSheet
      ref={ref}
      gestureEnabled
      indicatorStyle={styles.indicator}
      onClose={onDismiss}
      containerStyle={styles.container}
    >
      <Spacer spacing={16} />
      <Text style={styles.title}>{t('Delete account')}</Text>
      <Spacer spacing={24} />
      <Text style={styles.subtitle}>{t('In order to delete your account please contant the support.')}</Text>
      <Spacer spacing={24} />
      <PrimaryButton primaryLabel={t('Got it!')} onPress={onDismiss} />
      <Spacer spacing={32} />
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
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.black,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.black,
  },
});

export default DeleteAccount;
