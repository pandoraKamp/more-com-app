import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useOrdersStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';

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
const OrderStatus = ({ status }: { status: string }) => {
  const t = useT();
  const tickets = useOrdersStore()?.orderDetails?.ticketsCount || 0;
  const products = useOrdersStore()?.orderDetails?.productsCount || 0;
  const pendingTickets = useOrdersStore()?.orderDetails?.pendingTicketsCount || 0;
  const pendingProducts = useOrdersStore()?.orderDetails?.pendingProductsCount || 0;
  const hasDelayedTicketDelivery =
    useOrdersStore((state) => state.orderTickets?.some((ticket) => !ticket.isDeliveryAllowed)) ?? false;
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment ?? false;
  const hasUnpaidServiceFee = useOrdersStore()?.orderDetails?.isUnpaidServiceFee ?? false;

  if (status === ORDER_STATUS.COMPLETED && hasDelayedTicketDelivery) {
    return (
      <View style={styles.delayedContainer}>
        <Text style={styles.whiteText}>{t('Delayed ticket delivery')}</Text>
      </View>
    );
  }

  if (status === ORDER_STATUS.COMPLETED && isIrisPending) {
    return (
      <View style={styles.pendingContainer}>
        <Text style={styles.whiteText}>{t('Pending IRIS confirmation')}</Text>
      </View>
    );
  }

  if (status === ORDER_STATUS.IN_PROGRESS && hasUnpaidServiceFee) {
    return (
      <View style={styles.pendingContainer}>
        <Text style={styles.whiteText}>{t('Pending payment')}</Text>
      </View>
    );
  }

  switch (status) {
    case ORDER_STATUS.COMPLETED:
      return <Tickets tickets={tickets} products={products} />;
    case ORDER_STATUS.IN_PROGRESS:
      return <Tickets tickets={pendingTickets} products={pendingProducts} />;
    case ORDER_STATUS.CANCELLED:
      return (
        <View style={styles.canceledContainer}>
          <Text style={styles.whiteText}>{t('Cancelled')}</Text>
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

const OrderDetails = ({ isLoading }: { isLoading: boolean }) => {
  const t = useT();
  const orderDetails = useOrdersStore()?.orderDetails;
  const status = orderDetails?.status || '';
  const orderNo = orderDetails?.id || '';
  const tickets = useOrdersStore()?.orderTickets?.length || 0;
  const products = useOrdersStore()?.orderProducts?.length || 0;
  const hasUnpaidServiceFee = orderDetails?.isUnpaidServiceFee || false;
  const isPending = status === ORDER_STATUS.PENDING || (status === ORDER_STATUS.IN_PROGRESS && hasUnpaidServiceFee);
  const hasDelayedTicketDelivery =
    useOrdersStore((state) => state.orderTickets?.some((ticket) => !ticket.isDeliveryAllowed)) ?? false;

  if (isLoading || !orderDetails) {
    return (
      <View style={{ paddingHorizontal: 16 }}>
        <SkeletonContent
          containerStyle={styles.orderDetailsContainer}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'switch', width: 176, height: 24, borderRadius: 4 }]}
        />
      </View>
    );
  }

  return (
    <View style={{ paddingHorizontal: 16 }}>
      <View style={styles.orderDetailsContainer}>
        <View style={styles.row}>
          <Text style={styles.title}>{`${t('Order No:')} ${orderNo}`}</Text>
          <OrderStatus status={status} tickets={tickets} products={products} />
        </View>
        {isPending || hasDelayedTicketDelivery ? <Tickets tickets={tickets} products={products} /> : null}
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
  },
});
export default OrderDetails;
