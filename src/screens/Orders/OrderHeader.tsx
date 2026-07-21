import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useUserStore } from '@store';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import OrderStatus from './OrderStatus';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orders';

const OrderHeader = ({ id, status, tickets, icon, hasExtraIcon, extraInfo, extraIcon }) => {
  const t = useT();
  const { fontScale } = useUserStore();

  const Ticket = (
    <View style={styles.simpleRow}>
      {tickets > 0 && (
        <View style={styles.simpleRow}>
          <Text style={[styles.text, styles.label]}>{tickets}</Text>
          <Spacer spacing={2} horizontal />
          <MoreIcons name={icon} size={24 * fontScale} color={Theme.colors.purple[500]} />
        </View>
      )}
      {hasExtraIcon ? (
        <View style={{ marginLeft: 8 }}>
          <View style={styles.row}>
            <Text style={[styles.text, styles.label]}>{extraInfo}</Text>
            <Spacer spacing={2} horizontal />
            <MoreIcons name={extraIcon} size={24 * fontScale} color={Theme.colors.purple[500]} />
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <View>
      <View style={styles.row}>
        <Text style={[styles.text, { maxWidth: '70%' }]}>
          {t('Order No:')} {id}
        </Text>
        {status === ORDER_STATUS.COMPLETED || status === ORDER_STATUS.IN_PROGRESS ? (
          Ticket
        ) : (
          <OrderStatus status={status} />
        )}
      </View>
      <View style={styles.simpleRow}>{status === ORDER_STATUS.PENDING ? Ticket : null}</View>
      {status === ORDER_STATUS.COMPLETED ? <Spacer spacing={6} /> : <Spacer spacing={12} />}
      <Divider />
      <Spacer spacing={12} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  text: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
    lineHeight: 18,
    includeFontPadding: false,
    flexShrink: 1,
  },
  label: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    flexShrink: 0,
  },
});

export default OrderHeader;
