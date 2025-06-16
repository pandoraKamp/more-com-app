import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';

const OrderHeader = ({ id, tickets, icon, hasExtraIcon, extraInfo, extraIcon }) => {
  const t = useT();

  return (
    <View style={styles.row}>
      <Text style={styles.text}>
        {t('Order No:')} {id}
      </Text>
      <View style={styles.row}>
        {tickets > 0 && (
          <>
            <Text style={[styles.text, styles.label]}>{tickets}</Text>
            <Spacer spacing={2} horizontal />
            <MoreIcons name={icon} size={24} color={Theme.colors.purple[500]} />
          </>
        )}
        {hasExtraIcon ? (
          <>
            <Spacer spacing={8} horizontal />
            <View style={styles.row}>
              <Text style={[styles.text, styles.label]}>{extraInfo}</Text>
              <Spacer spacing={2} horizontal />
              <MoreIcons name={extraIcon} size={24} color={Theme.colors.purple[500]} />
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  text: {
    fontFamily: Theme.fonts.fontFamily.regular,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
    includeFontPadding: false,
  },
  label: { color: Theme.colors.purple[500], fontFamily: Theme.fonts.fontFamily.semibold },
});

export default OrderHeader;
