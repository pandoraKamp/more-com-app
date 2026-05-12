import { PrimaryButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { useNavigation } from '@react-navigation/native';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { Modal, StyleSheet, Text, View } from 'react-native';

type Props = {
  visible: boolean;
};

const ReservationExpired = ({ visible }: Props) => {
  const t = useT();
  const navigation = useNavigation();

  const onPressStartNew = () => {
    navigation.goBack();
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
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
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: 'white',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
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
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
    lineHeight: 24,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[700],
    textAlign: 'center',
  },
});

export default ReservationExpired;
