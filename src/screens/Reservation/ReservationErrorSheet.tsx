import React, { forwardRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import FastImage from 'react-native-fast-image';

type ReservationErrorSheetProps = {
  onDismiss?: () => void;
};

const ReservationErrorSheet = forwardRef<ActionSheetRef, ReservationErrorSheetProps>(({ onDismiss }, ref) => {
  const t = useT();

  const handleDismiss = () => {
    (ref as React.RefObject<ActionSheetRef>)?.current?.hide();
    onDismiss?.();
  };

  return (
    <ActionSheet ref={ref}>
      <View style={styles.container}>
        <FastImage source={require('../../../assets/images/warning.png')} style={{ width: 24, height: 24 }} />
        <Spacer spacing={4} />
        <Text style={styles.title}>{t('Oops! Something went wrong.')}</Text>
        <Spacer spacing={4} />
        <Text style={styles.message}>{t('Try again in a few seconds or check your connection.')}</Text>
        <Spacer spacing={32} />
        <PrimaryButton primaryLabel={t('Try again')} onPress={handleDismiss} />
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 24,
    alignItems: 'center'
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
    textAlign: 'center',
  },
  message: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    textAlign: 'center',
  },
});

export default ReservationErrorSheet;
