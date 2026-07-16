import React, { forwardRef } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import Config from 'react-native-config';

import { useReservationStore, useUserStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import FastImage from 'react-native-fast-image';

import { Theme } from '@theme';

const ReservationOlympiacosAccessSheet = forwardRef<ActionSheetRef>((_, ref) => {
  const t = useT();
  const userId = useUserStore((state) => state.user?.id);
  const reservationId = useReservationStore((state) => state.reservationId);
  const handleAcceptTerms = () => {
    (ref as React.RefObject<ActionSheetRef>)?.current?.hide();
    // AUTH_ISSUER is the Onboarding authority (e.g. https://auth.more.com/).
    // After accepting, the user returns to the app manually and can retry.
    const url = `${
      Config.AUTH_ISSUER
    }/Account/OlympiacosTerms?mandatory=true&userId=${userId}&returnUrl=${`morecom://search/reservation/${reservationId}`}`;
    Linking.openURL(url);
  };

  return (
    <ActionSheet ref={ref}>
      <View style={styles.container}>
        <FastImage source={require('../../../assets/images/warning.png')} style={{ width: 40, height: 40 }} />
        <Spacer spacing={4} />
        <Text style={styles.title}>{t('Olympiacos Access Required')}</Text>
        <Spacer spacing={4} />
        <Text style={styles.message}>
          {t('To purchase this ticket, you need to accept the Olympiacos terms and conditions.')}
        </Text>
        <Spacer spacing={32} />
        <PrimaryButton primaryLabel={t('Accept Terms')} onPress={handleAcceptTerms} />
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 24,
    alignItems: 'center',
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

export default ReservationOlympiacosAccessSheet;
