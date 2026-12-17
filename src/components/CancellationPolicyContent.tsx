import { useT } from '@transifex/react';
import { Text, View, StyleSheet } from 'react-native';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { getCancellationPolicyText } from '../helpers/cancellationPolicy';
import { Theme } from '@theme';

interface Props {
  allowCancel?: boolean;
  allowUpdate?: boolean;
  cancellationPolicy?: number;
}

const CancellationPolicyContent = ({ allowCancel, allowUpdate, cancellationPolicy }: Props) => {
  const t = useT();

  return (
    <>
      <View style={styles.row}>
        <MoreIcons
          name={allowCancel ? 'check' : 'cross'}
          color={allowCancel ? Theme.colors.green[500] : Theme.colors.red[500]}
          size={24}
        />
        <Spacer spacing={4} horizontal />
        <Text style={styles.normalText}>{t(getCancellationPolicyText(cancellationPolicy))}</Text>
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
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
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

export default CancellationPolicyContent;
