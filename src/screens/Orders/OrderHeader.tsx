import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import OrderStatus from './OrderStatus';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orders';

const OrderHeader = ({ id, status, tickets, icon, hasExtraIcon, extraInfo, extraIcon }) => {
  const t = useT();

  const Ticket = (
    <View style={styles.simpleRow}>
      {tickets > 0 && (
        <View style={styles.simpleRow}>
          <Text style={[styles.text, styles.label]}>{tickets}</Text>
          <Spacer spacing={2} horizontal />
          <MoreIcons name={icon} size={24} color={Theme.colors.purple[500]} />
        </View>
      )}
      {hasExtraIcon ? (
        <View style={{marginLeft: 8}}>
          <View style={styles.row}>
            <Text style={[styles.text, styles.label]}>{extraInfo}</Text>
            <Spacer spacing={2} horizontal />
            <MoreIcons name={extraIcon} size={24} color={Theme.colors.purple[500]} />
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <>
      <View style={styles.row}>
        <Text style={styles.text}>
          {t('Order No:')} {id}
        </Text>
        {status === ORDER_STATUS.COMPLETED ? Ticket : <OrderStatus status={status} />}
      </View>
      {status === ORDER_STATUS.COMPLETED ? null : <Spacer spacing={4} />}
      <View style={styles.simpleRow}>{status === ORDER_STATUS.PENDING ? Ticket : null}</View>
      {status === ORDER_STATUS.COMPLETED ? <Spacer spacing={6} /> : <Spacer spacing={12} />}
      <Divider />
      <Spacer spacing={12} />
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
    includeFontPadding: false,
  },
  label: { color: Theme.colors.purple[500], fontFamily: Theme.fonts.fontFamily.semibold },
});

export default OrderHeader;
