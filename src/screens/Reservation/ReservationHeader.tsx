import { useNavigation } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { IconButton } from '@components/buttons';
import ReservationCountDown from './ReservationCountDown';

import { Theme } from '@theme';

const ReservationHeader = () => {
  const t = useT();
  const navigation = useNavigation();
  const onBackPress = () => {
    navigation.goBack();
  };

  return (
    <View style={styles.header}>
      <IconButton name="chevron-left" size={24} color={Theme.colors.darkBlue[900]} onPress={onBackPress} />
      <Text style={styles.title}>{t('Reservation')}</Text>
      <ReservationCountDown />
    </View>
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
  title: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
});

export default ReservationHeader;
