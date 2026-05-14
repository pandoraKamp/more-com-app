import { useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import { ActionSheetRef } from 'react-native-actions-sheet';

import { useReservationStore, useUserStore } from '@store';

import ReservationCountDown from './ReservationCountDown';
import ReservationPrompt from './ReservationPrompt';
import IconButton from '@components/buttons/IconButton';

import { Theme } from '@theme';

const ReservationHeader = () => {
  const t = useT();
  const ref = useRef<ActionSheetRef>(null);
  const navigation = useNavigation();
  const setCurrentUrl = useUserStore()?.setCurrentUrl;
  const playUrl = useReservationStore()?.reservationData?.playUrl;

  const onBackPress = () => {
    ref?.current?.show();
  };

  const onPrimaryPress = () => {
    ref?.current?.hide();
  };

  const onSecondaryPress = () => {
    ref?.current?.hide();
    setCurrentUrl(`${Config.MINI_SITE_URL}${playUrl}`);
    navigation.goBack();
  };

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
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
});

export default ReservationHeader;
