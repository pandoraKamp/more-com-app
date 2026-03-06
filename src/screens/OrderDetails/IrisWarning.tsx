import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

const IrisWarning = () => {
  const t = useT();

  return (
    <View style={styles.container}>
      <View style={styles.warningContainer}>
        <MoreIcons name={'warning-sign'} color={Theme.colors.orange[500]} size={24} />
        <Spacer spacing={8} horizontal />
        <View style={{ flex: 1 }}>
          <Text style={styles.semiboldText}>{t('Waiting for payment confirmation (IRIS).')}</Text>
          <Spacer spacing={8} />
          <Text style={styles.normalText}>
            {t(
              'IRIS has not confirmed the transaction yet. This may take up to 20 minutes. You can return to your order page shortly for an update.',
            )}
          </Text>
        </View>
      </View>
      <Spacer spacing={24} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  warningContainer: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.orange[50],
    borderWidth: 1,
    borderColor: Theme.colors.orange[500],
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 12,
    borderRadius: 8,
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
  },
});

export default IrisWarning;
