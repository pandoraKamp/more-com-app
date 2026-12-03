import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useOrdersStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { useSharedOrder } from './SharedOrderContext';

const Tickets = ({ tickets, products }: { tickets: number; products: number }) => {
  const { fontScale } = useUserStore();

  return (
    <View style={styles.simpleRow}>
      {tickets > 0 ? (
        <>
          <Text style={styles.ticket}>{tickets}</Text>
          <Spacer spacing={2} horizontal />
          <MoreIcons
            name={tickets > 1 ? 'multiple-tickets' : 'profile-ticket'}
            size={26 * fontScale}
            color={Theme.colors.purple[500]}
          />
        </>
      ) : null}
      {products > 0 ? (
        <>
          <Spacer spacing={8} horizontal />
          <Text style={styles.ticket}>{products}</Text>
          <Spacer spacing={2} horizontal />
          <MoreIcons name={'product1'} size={24 * fontScale} color={Theme.colors.purple[500]} />
        </>
      ) : null}
    </View>
  );
};

const Badge = ({ text, style }: { text: string; style: object }) => {
  return (
    <View style={style}>
      <Text style={styles.whiteText} numberOfLines={1}>
        {text}
      </Text>
    </View>
  );
};

const OrderStatus = ({ status }: { status: string }) => {
  const t = useT();
  const tickets = useOrdersStore()?.orderDetails?.ticketsCount || 0;
  const products = useOrdersStore()?.orderDetails?.productsCount || 0;
  const pendingTickets = useOrdersStore()?.orderDetails?.pendingTicketsCount || 0;
  const pendingProducts = useOrdersStore()?.orderDetails?.pendingProductsCount || 0;
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment ?? false;
  const hasUnpaidServiceFee = useOrdersStore()?.orderDetails?.isUnpaidServiceFee || false;

  if (status === ORDER_STATUS.COMPLETED && isIrisPending) {
    return <Badge text={t('Pending IRIS confirmation')} style={styles.pendingContainer} />;
  }

  if (status === ORDER_STATUS.IN_PROGRESS && hasUnpaidServiceFee) {
    return <Badge text={t('Pending payment')} style={styles.pendingContainer} />;
  }

  switch (status) {
    case ORDER_STATUS.COMPLETED:
      return <Tickets tickets={tickets} products={products} />;
    case ORDER_STATUS.IN_PROGRESS:
      return <Tickets tickets={pendingTickets} products={pendingProducts} />;
    case ORDER_STATUS.CANCELLED:
      return <Badge text={t('Cancelled')} style={styles.canceledContainer} />;
    case ORDER_STATUS.PENDING:
      return <Badge text={t('Pending payment')} style={styles.pendingContainer} />;
    default:
      return null;
  }
};

const OrderTitle = ({ orderNo }: { orderNo: string }) => {
  const t = useT();
  const shared = useSharedOrder();
  return (
    <View style={styles.titleColumn}>
      <Text style={styles.title}>{`${t('Order No:')} ${orderNo}`}</Text>
      {shared ? (
        <View style={[styles.pendingContainer, styles.sharedContainer]}>
          <Text style={[styles.whiteText, styles.sharedText]} numberOfLines={1}>
            {t('Shared by {name}', { name: shared.sharedBy })}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

/** The header while the order loads. A shared order adds a bar for its "Shared by" pill, so the box keeps its height. */
const OrderDetailsSkeleton = () => {
  const shared = useSharedOrder();
  const layout = [
    { key: 'switch', width: 176, height: 24, borderRadius: 4 },
    ...(shared ? [{ key: 'sharedBy', width: 154, height: 24, borderRadius: 4, marginTop: 4 }] : []),
  ];
  return (
    <View style={styles.wrapper}>
      <SkeletonContent
        containerStyle={styles.orderDetailsContainer}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={layout}
      />
    </View>
  );
};

const OrderDetails = ({ isLoading }: { isLoading: boolean }) => {
  const t = useT();
  const orderDetails = useOrdersStore()?.orderDetails;
  const status = orderDetails?.status || '';
  const orderNo = orderDetails?.id || '';
  const tickets = useOrdersStore()?.orderDetails?.ticketsCount || 0;
  const products = useOrdersStore()?.orderDetails?.productsCount || 0;
  const pendingTickets = useOrdersStore()?.orderDetails?.pendingTicketsCount || 0;
  const pendingProducts = useOrdersStore()?.orderDetails?.pendingProductsCount || 0;
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment ?? false;
  const hasUnpaidServiceFee = useOrdersStore()?.orderDetails?.isUnpaidServiceFee || false;
  const hasDelayedTicketDelivery =
    useOrdersStore((state) => state.orderTickets?.some((ticket) => !ticket.isDeliveryAllowed)) ?? false;
  // A shared order bottom-aligns its row: the count sits level with the "Shared by" pill.
  const rowStyle = useSharedOrder() ? [styles.row, styles.rowShared] : styles.row;

  if (isLoading || !orderDetails) {
    return <OrderDetailsSkeleton />;
  }

  if (status === ORDER_STATUS.COMPLETED && hasDelayedTicketDelivery) {
    return (
      <View style={styles.wrapper}>
        <View style={styles.orderDetailsContainer}>
          <View style={styles.column}>
            <View style={rowStyle}>
              <OrderTitle orderNo={orderNo} />
              <Tickets tickets={tickets} products={products} />
            </View>
            <Spacer spacing={4} />
            <View style={styles.badgeTicketsRow}>
              <Badge text={t('Delayed ticket delivery')} style={styles.delayedContainer} />
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (status === ORDER_STATUS.COMPLETED && isIrisPending) {
    return (
      <View style={styles.wrapper}>
        <View style={styles.orderDetailsContainer}>
          <View style={styles.column}>
            <View style={rowStyle}>
              <OrderTitle orderNo={orderNo} />
              <Badge text={t('Pending IRIS confirmation')} style={styles.pendingContainer} />
            </View>
            <Spacer spacing={4} />
            <Tickets tickets={tickets} products={products} />
          </View>
        </View>
      </View>
    );
  }

  if (status === ORDER_STATUS.IN_PROGRESS && hasUnpaidServiceFee) {
    return (
      <View style={styles.wrapper}>
        <View style={styles.orderDetailsContainer}>
          <View style={styles.column}>
            <View style={rowStyle}>
              <OrderTitle orderNo={orderNo} />
              <Badge text={t('Pending payment')} style={styles.pendingContainer} />
            </View>
            <Spacer spacing={4} />
            <Tickets tickets={pendingTickets} products={pendingProducts} />
          </View>
        </View>
      </View>
    );
  }

  if (status === ORDER_STATUS.PENDING) {
    return (
      <View style={styles.wrapper}>
        <View style={styles.orderDetailsContainer}>
          <View style={rowStyle}>
            <OrderTitle orderNo={orderNo} />
            <Tickets tickets={pendingTickets} products={pendingProducts} />
          </View>
          <Spacer spacing={4} />
          <Badge text={t('Pending payment')} style={styles.pendingContainer} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.orderDetailsContainer}>
        <View style={rowStyle}>
          <OrderTitle orderNo={orderNo} />
          <OrderStatus status={status} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 16 },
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
  rowShared: { alignItems: 'flex-end', gap: 8 },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  column: {
    flexDirection: 'column',
  },
  badgeTicketsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  titleColumn: { flexShrink: 1 },
  sharedContainer: { backgroundColor: Theme.colors.oceanBlue[500], marginTop: 4 },
  sharedText: { color: Theme.colors.darkBlue[900] },
  ticket: {
    fontFamily: Theme.fonts.fontFamily.normal,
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
    alignSelf: 'flex-start',
  },
  delayedContainer: {
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: Theme.colors.purple[700],
  },
  whiteText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.white,
    includeFontPadding: false,
  },
});
export default OrderDetails;
