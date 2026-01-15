import { StyleSheet, Text, View } from 'react-native';
import { T, useT } from '@transifex/react';

import { useUserStore } from '@store';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';

type OrderDetailsProps = {
  orderNo: string;
  status: string;
  tickets: number;
  products: number;
};

const Tickets = ({ tickets, products }: { tickets: number; products: number }) => {
  const { fontScale } = useUserStore();

  return (
    <View style={styles.simpleRow}>
      <Text style={styles.ticket}>{tickets}</Text>
      <Spacer spacing={2} horizontal />
      <MoreIcons
        name={tickets > 1 ? 'multiple-tickets' : 'profile-ticket'}
        size={24 * fontScale}
        color={Theme.colors.purple[500]}
      />
      {products > 0 && (
        <>
          <Spacer spacing={8} horizontal />
          <Text style={styles.ticket}>{products}</Text>
          <Spacer spacing={2} horizontal />
          <MoreIcons name={'product1'} size={24 * fontScale} color={Theme.colors.purple[500]} />
        </>
      )}
    </View>
  );
};
const OrderStatus = ({ status, tickets, products }: { status: string; tickets: number; products: number }) => {
  const t = useT();

  switch (status) {
    case ORDER_STATUS.COMPLETED:
      return <Tickets tickets={tickets} products={products} />;
    case ORDER_STATUS.CANCELLED:
      return (
        <View style={styles.canceledContainer}>
          <Text style={styles.whiteText}>{t('Canceled')}</Text>
        </View>
      );
    case ORDER_STATUS.PENDING:
      return (
        <View style={styles.pendingContainer}>
          <Text style={styles.whiteText}>{t('Pending payment')}</Text>
        </View>
      );
    default:
      return null;
  }
};

const OrderDetails = ({ orderNo, tickets, products, status }: OrderDetailsProps) => {
  const t = useT();
  return (
    <View style={{ paddingHorizontal: 16 }}>
      <View style={styles.orderDetailsContainer}>
        <View style={styles.row}>
          <Text style={styles.title}>{`${t('Order No:')} ${orderNo}`}</Text>
          <OrderStatus status={status} tickets={tickets} products={products} />
        </View>
        {status === ORDER_STATUS.PENDING ? (
          <>
            <Spacer spacing={4} />
            <Tickets tickets={tickets} products={products} />
          </>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  orderDetailsContainer: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    lineHeight: 16,
  },
  ticket: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[500],
  },
  canceledContainer: {
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: Theme.colors.red[500],
  },
  pendingContainer: {
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: Theme.colors.orange[500],
  },
  whiteText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.white,
  },
});
export default OrderDetails;
