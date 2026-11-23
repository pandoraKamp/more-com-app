import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import { useEventDetailsStore } from '@store';

import Spacer from '@components/Spacer';
import HTMLText from '@components/HTMLText';

import { Theme } from '@theme';

const AdditionalInfoSection = () => {
  const t = useT();
  const additionalInfo = useEventDetailsStore((state) => state.content?.additionalText);

  if (!additionalInfo) {
    return null;
  }

  return (
    <>
      <Spacer spacing={24} />
      <View style={styles.container}>
        <Text style={styles.sectionHeaderText}>{t('Important Info')}</Text>
        <Spacer spacing={8} />
        <HTMLText  html={additionalInfo} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 12,
    backgroundColor: Theme.colors.orange[50],
    borderColor: Theme.colors.orange[500],
    borderWidth: 1,
    borderRadius: 8,
  },
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  content: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
});

export default AdditionalInfoSection;
