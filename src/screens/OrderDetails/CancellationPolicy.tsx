import { useT } from '@transifex/react';
import { Text, View, Platform, StyleSheet } from 'react-native';

import { useOrdersStore } from '@store';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

const CancellationPolicy = () => {
  const t = useT();
  const allowCancel = useOrdersStore()?.orderDetails?.allowCancel;
  const allowUpdate = useOrdersStore()?.orderDetails?.allowUpdate;
  const cancellationPolicy = useOrdersStore()?.orderDetails?.cancellationPolicy;

  const getCancellationPolicyText = (policy: number | undefined) => {
    switch (policy) {
      case 0:
        return t('Cancellations are not allowed.');
      case 1:
        return t('Cancellations are allowed. Please contact the organizer.');
      case 2:
        return t('Cancellations are allowed any time before the event.');
      case 3:
        return t('Cancellations are allowed up to 7 days before the event.');
      case 4:
        return t('Cancellations are allowed up to 14 days before the event.');
      default:
        return t('Cancellations are not allowed.');
    }
  };

  return (
    <View>
      <Text style={styles.semiboldText}>{t('Ticket cancellation and change policy')}</Text>
      <Spacer spacing={16} />
      <View style={styles.row}>
        <MoreIcons
          name={allowCancel ? 'check' : 'cross'}
          color={allowCancel ? Theme.colors.green[500] : Theme.colors.red[500]}
          size={24}
        />
        <Spacer spacing={4} horizontal />
        <Text style={styles.normalText}>{getCancellationPolicyText(cancellationPolicy)}</Text>
      </View>
      <Spacer spacing={4} />
      <View style={styles.row}>
        <MoreIcons
          name={allowUpdate ? 'check' : 'cross'}
          color={allowUpdate ? Theme.colors.green[500] : Theme.colors.red[500]}
          size={24}
        />
        <Spacer spacing={4} horizontal />
        <Text style={styles.normalText}>
          {allowUpdate ? t('Changes are allowed (to another day, time or place).') : t('No updates allowed')}
        </Text>
      </View>
      <Spacer spacing={16} />
      <Text style={styles.captionText}>
        {t('More.com is a platform that sells tickets on behalf of the organiser.')}
      </Text>
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    flex: 1,
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  captionText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
});

export default CancellationPolicy;
