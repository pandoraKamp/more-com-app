import { useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import { BackHandler, Keyboard, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import { useMutation } from '@tanstack/react-query';

import { deleteReservation } from '@api';
import { useReservationStore, useUserStore } from '@store';
import { logBreadcrumb } from '../../helpers/breadcrumbs';
import { logEvent } from '@react-native-firebase/analytics';
import { formatApiErrorParams } from '../../helpers/analyticsHelper';

import ReservationCountDown from './ReservationCountDown';
import ReservationPrompt from './ReservationPrompt';
import IconButton from '@components/buttons/IconButton';
import { BottomSheetRef } from '@components/BottomSheet';

import { Theme } from '@theme';

const ReservationHeader = () => {
  const t = useT();
  const ref = useRef<BottomSheetRef>(null);
  const navigation = useNavigation();
  const setCurrentUrl = useUserStore()?.setCurrentUrl;
  const playUrl = useReservationStore()?.reservationData?.playUrl;
  const expiresAt = useReservationStore()?.reservationData?.expiresAt;
  const reservationId = useReservationStore((state) => state.reservationId ?? state.reservationData?.reservationId);
  const selectedCountry = useUserStore((state) => state.selectedCountry);
  const selectedLanguage = useUserStore((state) => state.selectedLanguage?.code);

  const deleteReservationMutation = useMutation({
    mutationFn: () => deleteReservation(reservationId),
    onError: (error) => {
      logEvent('delete_reservation_failed', formatApiErrorParams(error, { reservationId }));
      logBreadcrumb('ReservationScreen: reservation delete failed', {
        category: 'error',
        level: 'error',
        metadata: { reservationId },
      });
    },
  });

  const isExpiringSoon = expiresAt ? (new Date(expiresAt).getTime() - Date.now()) / 1000 <= 24 * 60 * 60 : true;

  const onPrimaryPress = () => {
    ref?.current?.hide();
  };

  const onSecondaryPress = () => {
    deleteReservationMutation?.mutate();
    ref?.current?.hide();
    setCurrentUrl(`${Config.MINI_SITE_URL}/${selectedCountry?.toLowerCase()}-${selectedLanguage}${playUrl}`);
    navigation.goBack();
  };

  const onBackPress = () => {
    Keyboard.dismiss();
    if (isExpiringSoon) ref?.current?.show();
    else onSecondaryPress();
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isExpiringSoon) ref?.current?.show();
      else onSecondaryPress();
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <>
      <View style={styles.header}>
        <IconButton name={'chevron-left'} size={24} color={Theme.colors.darkBlue[900]} onPress={onBackPress} />
        <View pointerEvents="none" style={styles.titleContainer}>
          <Text style={styles.title}>{t('Reservation')}</Text>
        </View>
        <ReservationCountDown />
      </View>
      <ReservationPrompt ref={ref} onPrimaryPress={onPrimaryPress} onSecondaryPress={onSecondaryPress} />
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 24,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.white,
  },
  titleContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  title: {
    textAlign: 'center',
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
});

export default ReservationHeader;
