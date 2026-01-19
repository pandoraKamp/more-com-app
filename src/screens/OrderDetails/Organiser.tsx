import { Alert, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { useOrdersStore } from '@store';

const Organiser = () => {
  const t = useT();
  const organiser = useOrdersStore()?.orderProducers;

  const handleSendEmail = async () => {
    if (!organiser?.email) {
      return;
    }
    const url = `mailto:${organiser.email}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  const handleCallProducer = async () => {
    if (!organiser?.phone) {
      return;
    }
    const url = `tel:${organiser.phone}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    }
  };

  return (
    <View>
      <Text style={styles.semiboldText}>{t('Organiser')}</Text>
      <Spacer spacing={16} />
      <View style={styles.sectionContainer}>
        <Text style={styles.normalText}>{organiser?.name}</Text>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Address')}</Text>
          <Spacer spacing={4} horizontal />
          <Text style={styles.normalText}>{`${organiser?.address}, ${organiser?.city}, ${organiser?.postalCode}`}</Text>
        </View>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Email')}</Text>
          <Spacer spacing={4} horizontal />
          <Pressable onPress={handleSendEmail}>
            {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.linkText}>{organiser?.email}</Text>}
          </Pressable>
        </View>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Tel')}</Text>
          <Spacer spacing={4} horizontal />
          <Pressable onPress={handleCallProducer}>
            {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.linkText}>{organiser?.phone}</Text>}
          </Pressable>
        </View>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Tax ID')}</Text>
          <Spacer spacing={4} horizontal />
          <Text style={styles.normalText}>{organiser?.fiscalCode}</Text>
        </View>
        <Spacer spacing={8} />
        <View style={styles.simpleRow}>
          <Text style={styles.titleText}>{t('Tax office')}</Text>
          <Spacer spacing={4} horizontal />
          <Text style={styles.normalText}>{organiser?.fiscalOffice}</Text>
        </View>
      </View>
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  simpleRow: {
    flexDirection: 'row',
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    flexShrink: 1,
  },
  titleText: {
    color: Theme.colors.grey[700],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  linkText: {
    color: Theme.colors.purple[800],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  pressedText: {
    color: Theme.colors.purple[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  sectionContainer: {
    borderRadius: 8,
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 12,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
  },
});

export default Organiser;
