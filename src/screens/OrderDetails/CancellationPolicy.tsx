import { Text, View, Platform, StyleSheet } from 'react-native';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { MoreIcons } from '@components/icons';
import { useOrdersStore } from '@store';
import dayjs from 'dayjs';

const CancellationPolicy = () => {
  const t = useT();
  const allowCancel = useOrdersStore()?.orderDetails?.allowCancel;
  const cancelUntil = dayjs(useOrdersStore()?.orderDetails?.cancelUntil).format('DD MMM YYYY');
  const allowUpdate = useOrdersStore()?.orderDetails?.allowUpdate;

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
        {allowCancel ? (
          <Text style={styles.normalText}>
            {t('Cancellations are allowed by')}
            <Text style={styles.semiboldText}> {cancelUntil}</Text>
          </Text>
        ) : (
          <Text style={styles.normalText}>{t('No cancellations allowed')}</Text>
        )}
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
