import React, { forwardRef, useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';
import { BottomSheetRef } from '@components/BottomSheet';

import { useReservationStore } from '@store';
import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';

import { Theme } from '@theme';

type ReservationErrorSheetProps = {
  onDismiss?: () => void;
};

const ReservationErrorSheet = forwardRef<BottomSheetRef, ReservationErrorSheetProps>(({ onDismiss }, ref) => {
  const t = useT();
  const isExpired = useReservationStore((state) => state.isExpired);

  useEffect(() => {
    if (isExpired) {
      (ref as React.RefObject<BottomSheetRef>)?.current?.hide();
    }
  }, [isExpired]);

  const handleDismiss = () => {
    (ref as React.RefObject<BottomSheetRef>)?.current?.hide();
    onDismiss?.();
  };

  return (
    <BottomSheet
      ref={ref}
      title={t('Oops! Something went wrong.')}
      titleAlign="center"
      image={require('../../../assets/images/warning.png')}
      imageSize={40}
    >
      <Spacer spacing={4} />
      <Text style={styles.message}>{t('Try again in a few seconds or check your connection.')}</Text>
      <Spacer spacing={32} />
      <PrimaryButton primaryLabel={t('Try again')} onPress={handleDismiss} />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  message: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    textAlign: 'center',
  },
});

export default ReservationErrorSheet;
