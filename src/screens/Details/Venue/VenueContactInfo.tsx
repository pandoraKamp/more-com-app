import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

type Props = {
  phones: string | null;
  email: string | null;
};

/** "Contact" section: tappable phone numbers (tel:) and email (mailto:). Renders nothing when empty. */
const VenueContactInfo: React.FC<Props> = ({ phones, email }) => {
  const t = useT();
  // The API returns phones as one string, possibly several numbers separated by , / ;
  const phoneList = (phones ?? '')
    .split(/[,/;]/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (phoneList.length === 0 && !email) return null;

  return (
    <>
      <Spacer spacing={24} />
      <Text style={styles.sectionHeaderText}>{t('Contact')}</Text>
      <Spacer spacing={8} />
      <View style={styles.rows}>
        {phoneList.map((phone) => (
          <Pressable key={phone} style={styles.row} onPress={() => Linking.openURL(`tel:${phone.replace(/\s/g, '')}`)}>
            {({ pressed }) => (
              <>
                <MoreIcons name="phone" size={20} color={Theme.colors.darkBlue[900]} />
                <Text style={[styles.link, pressed && styles.linkPressed]}>{phone}</Text>
              </>
            )}
          </Pressable>
        ))}
        {email ? (
          <Pressable style={styles.row} onPress={() => Linking.openURL(`mailto:${email}`)}>
            {({ pressed }) => <Text style={[styles.link, pressed && styles.linkPressed]}>{email}</Text>}
          </Pressable>
        ) : null}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  rows: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  link: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  linkPressed: { color: Theme.colors.purple[900] },
});

export default VenueContactInfo;
