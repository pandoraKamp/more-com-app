import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { useUserStore } from '@store';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

const ContactDetails = ({ icon, label }: { icon: string; label: string }) => {
  const t = useT();
  return (
    <View style={styles.row}>
      <MoreIcons name={icon} size={24} color={Theme.colors.darkBlue[900]} />
      <Spacer spacing={8} horizontal />
      <Text style={styles.label}>{t(label)}</Text>
    </View>
  );
};

const ReservationContactDetails = () => {
  const t = useT();
  const phoneNumber = useUserStore((state) => state.user?.phonenumber);
  const emailAddress = useUserStore((state) => state.user?.email);
  return (
    <View style={styles.container}>
      <Spacer spacing={24} />
      <Text style={styles.title}>{t('Contact information')}</Text>
      <Spacer spacing={12} />
      <ContactDetails icon="envelope" label={emailAddress} />
      <Spacer spacing={4} />
      <ContactDetails icon="phone" label={`+${phoneNumber}`} />
      <Spacer spacing={20} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    lineHeight: Theme.fonts.fontSize.body1
  },
});

export default ReservationContactDetails;
