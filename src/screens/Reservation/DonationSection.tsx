import React from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

import { Theme } from '@theme';

type DonationSectionProps = {
  donationAmount: number;
  currency: string | undefined;
};

const DonationSection = ({ donationAmount, currency }: DonationSectionProps) => {
  const t = useT();

  return (
    <>
      <Spacer spacing={16} />
      <Divider color={Theme.colors.grey[600]}/>
      <Spacer spacing={16} />
      <Text style={styles.sectionLabel}>{t('Donation amount')}</Text>
      <Spacer spacing={4} />
      <View style={styles.row}>
        <Text style={styles.label}>{t('Donation amount')}</Text>
        <Text style={styles.label}>
          {donationAmount.toFixed(2)} {currency}
        </Text>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  label: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});

export default DonationSection;
