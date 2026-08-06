import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';
import Config from 'react-native-config';
import { useNavigation } from '@react-navigation/native';

import { useReservationStore, useUserStore } from '@store';
import { COMMON_ROUTES } from '../../constants/routes';

import { PrimaryButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  visible: boolean;
};

const ReservationExpired = ({ visible }: Props) => {
  const t = useT();
  const navigation = useNavigation();
  const setCurrentUrl = useUserStore()?.setCurrentUrl;
  const playUrl = useReservationStore()?.reservationData?.playUrl;

  const onPressStartNew = () => {
    setCurrentUrl(`${Config.MINI_SITE_URL}${playUrl}`);

    const state = navigation.getState();
    const routes = state?.routes ?? [];
    const hasEventDetails = routes.some((r: any) => r.name === COMMON_ROUTES.EVENT_DETAILS);

    if (hasEventDetails && navigation.canGoBack()) {
      navigation.goBack();
    } else {
      (navigation as any).replace(COMMON_ROUTES.EVENT_DETAILS);
    }
  };

  if (!visible) return null;

  return (
    <View style={styles.backdrop}>
      <View style={styles.container}>
        <MoreIcons name={'clock'} size={40} color={Theme.colors.orange[500]} />
        <Spacer spacing={4} />
        <Text style={styles.title}>{t('Reservation expired')}</Text>
        <Spacer spacing={4} />
        <Text style={styles.subtitle}>
          {t(
            'The time limit of your reservation has passed, so your reserved tickets are no longer on hold. Please make a new reservation to continue.',
          )}
        </Text>
        <View style={styles.buttonContainer}>
          <PrimaryButton primaryLabel={t('Start new reservation')} onPress={onPressStartNew} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
    zIndex: 9999,
  },
  container: {
    backgroundColor: 'white',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 24,
    alignItems: 'center',
  },
  buttonContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    width: '100%',
  },
  title: {
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
    lineHeight: 24,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[700],
    textAlign: 'center',
    paddingHorizontal: 16,
  },
});

export default ReservationExpired;
