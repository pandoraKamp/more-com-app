import React, { forwardRef } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';
import { BottomSheetRef } from '@components/BottomSheet';
import Config from 'react-native-config';

import { useReservationStore, useUserStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';

import { Theme } from '@theme';

const ReservationOlympiacosAccessSheet = forwardRef<BottomSheetRef>((_, ref) => {
  const t = useT();
  const userId = useUserStore((state) => state.user?.id);
  const reservationId = useReservationStore((state) => state.reservationId ?? state.reservationData?.reservationId);

  const handleAcceptTerms = () => {
    (ref as React.RefObject<BottomSheetRef>)?.current?.hide();
    const url = `${
      Config.AUTH_ISSUER
    }/Account/OlympiacosTerms?mandatory=true&userId=${userId}&returnUrl=${`morecom://search/reservation/${reservationId}`}`;
    Linking.openURL(url);
  };

  return (
    <BottomSheet
      ref={ref}
      title={t('Olympiacos Access Required')}
      titleAlign="center"
      image={require('../../../assets/images/warning.png')}
      imageSize={40}
    >
      <Spacer spacing={4} />
      <Text style={styles.message}>
        {t('To purchase this ticket, you need to accept the Olympiacos terms and conditions.')}
      </Text>
      <Spacer spacing={32} />
      <PrimaryButton primaryLabel={t('Accept Terms')} onPress={handleAcceptTerms} />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  message: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    textAlign: 'center',
  },
});

export default ReservationOlympiacosAccessSheet;
