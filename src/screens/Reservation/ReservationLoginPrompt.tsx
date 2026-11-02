import React, { forwardRef, useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import { BottomSheetRef } from '@components/BottomSheet';
import { useT } from '@transifex/react';

import { useReservationStore } from '@store';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';

import { Theme } from '@theme';
import { PRODUCER_ID_OLYMPIACOS } from '../../types/reservation';

type ReservationLoginPromptProps = {
  onPrimaryPress: () => void;
  onSecondaryPress: () => void;
};

const ReservationLoginPrompt = forwardRef<BottomSheetRef, ReservationLoginPromptProps>((props, ref) => {
  const t = useT();
  const { onPrimaryPress, onSecondaryPress } = props;
  const isExpired = useReservationStore((state) => state.isExpired);
  const producer = useReservationStore((state) => state.reservationData?.producer?.id);
  const playType = useReservationStore((state) => state.reservationData?.playType);
  const isOlympiacos = producer === PRODUCER_ID_OLYMPIACOS && playType && playType === 'sports';

  useEffect(() => {
    if (isExpired) {
      (ref as React.RefObject<BottomSheetRef>)?.current?.hide();
    }
  }, [isExpired]);

  return (
    <BottomSheet
      ref={ref}
      title={t('All your tickets in one place')}
      titleAlign="center"
      image={require('../../../assets/images/profile_3d.png')}
      gestureEnabled={false}
      closable={false}
      closeOnTouchBackdrop={false}
    >
      <Text style={styles.subtitle}>{t('Sign in or create an account for quick and easy access to your orders.')}</Text>
      <Spacer spacing={24} />
      <PrimaryButton primaryLabel={t('Sign up')} onPress={onPrimaryPress} />
      <Spacer spacing={16} />
      <SecondaryButton label={t('Continue as a guest')} onPress={onSecondaryPress} outline isDisabled={isOlympiacos} />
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

export default ReservationLoginPrompt;
