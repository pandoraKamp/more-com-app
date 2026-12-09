import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

/** What the organiser card shows; fed by the order's producer or the event's organizers. */
export type OrganiserInfoData = {
  name: string;
  address?: string | null;
  city?: string | null;
  postalCode?: string | null;
  email?: string | null;
  phone?: string | null;
  fiscalCode?: string | null;
  fiscalOffice?: string | null;
};

const openIfPossible = async (url: string) => {
  if (await Linking.canOpenURL(url)) await Linking.openURL(url);
};

/**
 * Organiser (producer) card: name, address, tappable email/phone, tax ID and tax office.
 * Shared by the order details Organiser drawer and the event details Organizer sheet.
 */
const OrganiserInfo = ({ organiser }: { organiser: OrganiserInfoData }) => {
  const t = useT();
  const address = [organiser.address?.trim(), organiser.city, organiser.postalCode].filter(Boolean).join(', ');

  return (
    <View style={styles.sectionContainer}>
      <Text style={styles.normalText}>{organiser.name}</Text>
      {address ? (
        <>
          <Spacer spacing={8} />
          <Text style={styles.titleText}>
            {t('Address')}
            <Spacer spacing={4} horizontal />
            <Text style={styles.normalText}>{address}</Text>
          </Text>
        </>
      ) : null}
      {organiser.email ? (
        <>
          <Spacer spacing={8} />
          <View style={styles.simpleRow}>
            <Text style={styles.titleText}>{t('Email')}</Text>
            <Spacer spacing={4} horizontal />
            <Pressable onPress={() => openIfPossible(`mailto:${organiser.email}`)}>
              {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.linkText}>{organiser.email}</Text>}
            </Pressable>
          </View>
        </>
      ) : null}
      {organiser.phone ? (
        <>
          <Spacer spacing={8} />
          <View style={styles.simpleRow}>
            <Text style={styles.titleText}>{t('Tel')}</Text>
            <Spacer spacing={4} horizontal />
            <Pressable onPress={() => openIfPossible(`tel:${organiser.phone}`)}>
              {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.linkText}>{organiser.phone}</Text>}
            </Pressable>
          </View>
        </>
      ) : null}
      {organiser.fiscalCode ? (
        <>
          <Spacer spacing={8} />
          <View style={styles.simpleRow}>
            <Text style={styles.titleText}>{t('Tax ID')}</Text>
            <Spacer spacing={4} horizontal />
            <Text style={styles.normalText}>{organiser.fiscalCode}</Text>
          </View>
        </>
      ) : null}
      {organiser.fiscalOffice ? (
        <>
          <Spacer spacing={8} />
          <View style={styles.simpleRow}>
            <Text style={styles.titleText}>{t('Tax office')}</Text>
            <Spacer spacing={4} horizontal />
            <Text style={styles.normalText}>{organiser.fiscalOffice}</Text>
          </View>
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  simpleRow: {
    flexDirection: 'row',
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
    padding: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
  },
});

export default OrganiserInfo;
