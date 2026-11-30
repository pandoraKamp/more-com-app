import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useUserStore } from '@store';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import OrderStatus from './OrderStatus';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orders';

type OrderHeaderProps = {
  id: string;
  status?: string;
  tickets?: number;
  icon?: string;
  hasExtraIcon?: boolean;
  extraInfo?: number;
  extraIcon?: string;
  sharedBy?: string;
};

const SharedByPill = ({ name }: { name?: string }) => {
  const t = useT();
  if (name === undefined) return null;
  return (
    <>
      <Spacer spacing={6} />
      <View style={styles.sharedPill}>
        <Text style={styles.sharedText} numberOfLines={1}>
          {t('Shared by {name}', { name })}
        </Text>
      </View>
    </>
  );
};

const OrderHeader = ({ id, status, tickets, icon, hasExtraIcon, extraInfo, extraIcon, sharedBy }: OrderHeaderProps) => {
  const t = useT();
  const { fontScale } = useUserStore();

  const Ticket = (
    <View style={styles.simpleRow}>
      {tickets > 0 && (
        <View style={styles.simpleRow}>
          <Text style={[styles.text, styles.label]}>{tickets}</Text>
          <Spacer spacing={2} horizontal />
          <MoreIcons name={icon} size={26 * fontScale} color={Theme.colors.purple[500]} />
        </View>
      )}
      {hasExtraIcon ? (
        <View style={{ marginLeft: 8 }}>
          <View style={styles.row}>
            <Text style={[styles.text, styles.label]}>{extraInfo}</Text>
            <Spacer spacing={2} horizontal />
            <MoreIcons name={extraIcon} size={26 * fontScale} color={Theme.colors.purple[500]} />
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <View>
      <View style={styles.row}>
        <Text style={[styles.text]}>
          {t('Order No:')} {id}
        </Text>
        {status === ORDER_STATUS.COMPLETED || status === ORDER_STATUS.IN_PROGRESS || status === ORDER_STATUS.PENDING ? (
          Ticket
        ) : (
          <OrderStatus status={status} />
        )}
      </View>
      <SharedByPill name={sharedBy} />
      {status === ORDER_STATUS.PENDING ? (
        <>
          <Spacer spacing={4} />
          <OrderStatus status={status} />
        </>
      ) : null}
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
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
    flexShrink: 1,
  },
  label: {
    color: Theme.colors.purple[500],
    flexShrink: 0,
  },
  sharedPill: {
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    flexShrink: 1,
    maxWidth: '100%',
    backgroundColor: Theme.colors.oceanBlue[500],
  },
  sharedText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.overline,
    lineHeight: 15,
    flexShrink: 1,
  },
});

export default OrderHeader;
