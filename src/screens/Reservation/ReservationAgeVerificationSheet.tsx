import { Platform, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import ButtonPair from '@components/buttons/ButtonPair';

import { Theme } from '@theme';

interface ReservationAgeVerificationSheetProps {
  onConfirm: () => void;
  onDecline: () => void;
}

const ReservationAgeVerificationSheet = ({ onConfirm, onDecline }: ReservationAgeVerificationSheetProps) => {
  const t = useT();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('Age Verification')}</Text>
      <Spacer spacing={12} />
      <Text style={styles.body}>
        {t('You must be 18 years old or older to continue. Are you at least 18 years of age?')}
      </Text>
      <Spacer spacing={24} />
      <ButtonPair
        primaryLabel={t('Yes, I am 18+')}
        secondaryLabel={t('No, take me back')}
        onPrimaryPress={onConfirm}
        onSecondaryPress={onDecline}
        outline
        horizontal
      />
      <Spacer spacing={Platform.OS === 'android' ? 32 : 48}/>
    </View>
  );
};

export default ReservationAgeVerificationSheet;

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    paddingTop: 24,
    paddingHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  body: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    lineHeight: 24,
    includeFontPadding: false,
  },
});
