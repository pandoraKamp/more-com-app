import React from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, Text } from 'react-native';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

import { Theme } from '@theme';

const CollectSection = () => {
  const t = useT();

  return (
    <>
      <Spacer spacing={16} />
      <Divider color={Theme.colors.grey[600]}/>
      <Spacer spacing={16} />
      <Text style={styles.sectionLabel}>{t('Delivery option')}</Text>
      <Spacer spacing={4} />
      <Text style={styles.label}>{t('Collect at the venue.')}</Text>
    </>
  );
};

const styles = StyleSheet.create({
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

export default CollectSection;
