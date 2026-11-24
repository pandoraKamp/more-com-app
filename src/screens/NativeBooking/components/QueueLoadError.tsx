import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import SecondaryButton from '@components/buttons/SecondaryButton';

import { Theme } from '@theme';

type Props = {
  onRetry: () => void;
};

/** Shown in place of the waiting room when it couldn't be loaded. */
const QueueLoadError: React.FC<Props> = ({ onRetry }) => {
  const t = useT();
  return (
    <View style={styles.root}>
      <Text style={styles.message}>{t('The waiting room could not be loaded.')}</Text>
      <SecondaryButton label={t('Try again')} onPress={onRetry} fitContent />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  message: {
    textAlign: 'center',
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default QueueLoadError;
