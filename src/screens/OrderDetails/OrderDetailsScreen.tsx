import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getEventProperties,
  getOrderDetails,
  getOrderPayment,
  getOrderProducts,
  getOrderStatus,
  getOrderTickets,
  getProducers,
  getStreamingInfo,
} from '@api';
import {
  mapOrderDetails,
  mapOrderTickets,
  mapOrderProducts,
  mapOrderPayment,
  mapStreamingInfo,
  mapOrderStatus,
  mapOrderProducersInfo,
  mapEventProperties,
} from '../../mappings/getOrderDetails';
import { useOrdersStore } from '@store';
import { shareOrder } from '@utils/orderDetailsHelpers';
import {
  shouldPollOrderStatus,
  handleOrderStatusChange,
  invalidateAllOrderQueries,
  removeAllOrderQueries,
} from './helpers/orderPollingHelpers';

import Spacer from '@components/Spacer';
import OrderDetails from './OrderDetails';
import Container from '@components/Container';
import TicketCarousel from './TicketCarousel';
import ProductCarousel from './ProductCarousel';
import PendingWarning from './PendingWarning';
import ServiceFeeWarning from './ServiceFeeWarning';
import OrderDetailsHeader from './OrderDetailsHeader';
import StreamingSection from './StreamingSection';
import MoreInfoSection from './MoreInfoSection';
import DelayedTicketDeliveryWarning from './DelayedTicketDeliveryWarning';

import { ORDER_STATUS } from '../../constants/orderDetails';

const OrderDetailsScreen = ({ navigation }) => {
  const route = useRoute();
  const queryClient = useQueryClient();
  const { contentId } = route.params as { contentId: string };
  const orderDetails = useOrdersStore()?.orderDetails;
  const orderTickets = useOrdersStore()?.orderTickets;
  const orderProducts = useOrdersStore()?.orderProducts;
  const isPending = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.PENDING;
  const isCancelled = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.CANCELLED;
  const isUnpaidServiceFee = useOrdersStore()?.orderDetails?.isUnpaidServiceFee;
  const isStreaming = useOrdersStore()?.orderDetails?.isStreaming;
  const hasDelayedTicketDelivery = useOrdersStore()?.eventProperties?.ticketDeliveryDelay ?? false;
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [isError, setIsError] = useState(false);
  // Track previous status to detect changes (for triggering refetch when status changes)
  const previousStatusRef = useRef<string | null>(null);
  // Track if we're in the middle of transitioning from IN_PROGRESS to COMPLETED
  const isTransitioningRef = useRef(false);
  const clearOrderDetails = useOrdersStore((state) => state.clearOrderDetails);

  // When contentId changes, reset loading state and clear store
  useEffect(() => {
    setShowSkeleton(true);
    isTransitioningRef.current = false; // Reset transitioning state for new order
    previousStatusRef.current = null; // Reset previous status
    clearOrderDetails();
  }, [contentId, clearOrderDetails]);

  // Get store setters
  const {
    setOrderDetails,
    setOrderTickets,
    setOrderProducts,
    setOrderPayment,
    setOrderStreamingVideo,
    setOrderStatus,
    setOrderProducers,
    setEventProperties,
  } = useOrdersStore();

  const { isLoading: isOrderDetailsLoading, isFetching: isOrderDetailsFetching } = useQuery({
    queryKey: ['orderDetails', contentId],
    queryFn: () => getOrderDetails(contentId),
    select: mapOrderDetails,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderDetails(data);
      previousStatusRef.current = data?.status || null;
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchIntervalInBackground: false,
  });

  const { isLoading: isTicketsLoading, isFetching: isTicketsFetching } = useQuery({
    queryKey: ['orderTickets', contentId],
    queryFn: () => getOrderTickets(contentId),
    select: mapOrderTickets,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderTickets(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchIntervalInBackground: false,
  });

  const { isLoading: isProductsLoading, isFetching: isProductsFetching } = useQuery({
    queryKey: ['orderProducts', contentId],
    queryFn: () => getOrderProducts(contentId),
    select: mapOrderProducts,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderProducts(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {} = useQuery({
    queryKey: ['streamingInfo', contentId],
    queryFn: () => getStreamingInfo(contentId),
    select: mapStreamingInfo,
    enabled: !!contentId && orderDetails?.isStreaming,
    retry: 2,
    onSuccess: (data) => {
      setOrderStreamingVideo(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {} = useQuery({
    queryKey: ['orderStatus', contentId],
    queryFn: () => getOrderStatus(contentId),
    select: mapOrderStatus,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderStatus(data);
      // Handle status change and refetch related data if needed
      handleOrderStatusChange(
        previousStatusRef.current,
        data?.orderStatus,
        contentId,
        orderDetails?.isStreaming,
        queryClient,
        isTransitioningRef,
      );

      // Update previous status from orderStatus response
      previousStatusRef.current = data?.orderStatus || previousStatusRef.current;
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    // Poll ONLY orderStatus endpoint
    refetchInterval: () => shouldPollOrderStatus(orderDetails?.status, orderDetails?.isUnpaidServiceFee),
    refetchIntervalInBackground: false,
  });

  const {} = useQuery({
    queryKey: ['orderPayment', contentId],
    queryFn: () => getOrderPayment(contentId),
    select: mapOrderPayment,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderPayment(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const { isLoading: isProducersLoading, isFetching: isProducersFetching } = useQuery({
    queryKey: ['orderProducers', orderDetails?.eventGroupCode, orderDetails?.producerId],
    queryFn: () => getProducers(orderDetails?.eventGroupCode, orderDetails?.producerId),
    select: mapOrderProducersInfo,
    enabled: !!orderDetails?.eventGroupCode && !!orderDetails?.producerId,
    retry: 2,
    onSuccess: (data) => {
      setOrderProducers(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const { isLoading: isEventPropertiesLoading, isFetching: isEventPropertiesFetching } = useQuery({
    queryKey: ['eventProperties', orderDetails?.eventId],
    queryFn: () => getEventProperties(orderDetails?.eventId),
    select: mapEventProperties,
    enabled: !!orderDetails?.eventId,
    retry: 2,
    onSuccess: (data) => {
      setEventProperties(data);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  // Control loading state based on query loading states and order status
  useEffect(() => {
    const isOrderCompleted = orderDetails?.status === ORDER_STATUS.COMPLETED;
    const isOrderInProgress = orderDetails?.status === ORDER_STATUS.IN_PROGRESS;

    // Keep showing skeleton until:
    // 1. All queries have finished loading AND refetching (including dependent queries)
    // 2. Order status is COMPLETED (with fresh data from the refetch)
    // 3. We're not in the middle of a transition
    const allQueriesSettled =
      !isOrderDetailsLoading &&
      !isTicketsLoading &&
      !isProductsLoading &&
      !isOrderDetailsFetching &&
      !isTicketsFetching &&
      !isProductsFetching &&
      !isProducersLoading &&
      !isProducersFetching &&
      !isEventPropertiesLoading &&
      !isEventPropertiesFetching;

    // If all queries settled and order is completed, mark transition as done
    if (allQueriesSettled && isOrderCompleted && isTransitioningRef.current) {
      isTransitioningRef.current = false;
    }

    // Update skeleton state based on conditions
    if (isOrderInProgress || !allQueriesSettled || isTransitioningRef.current) {
      setShowSkeleton(true);
    } else {
      // All queries settled and not transitioning - hide skeleton regardless of order status
      // (works for completed, cancelled, pending orders)
      setShowSkeleton(false);
    }
  }, [
    isOrderDetailsLoading,
    isTicketsLoading,
    isProductsLoading,
    isOrderDetailsFetching,
    isTicketsFetching,
    isProductsFetching,
    isProducersLoading,
    isProducersFetching,
    isEventPropertiesLoading,
    isEventPropertiesFetching,
    orderDetails?.status,
  ]);

  // Refetch all order queries when screen comes into focus
  useEffect(() => {
    const unsubscribeFocus = navigation.addListener('focus', () => {
      invalidateAllOrderQueries(contentId, queryClient);
    });
    const unsubscribeBlur = navigation.addListener('blur', () => {
      clearOrderDetails();
      removeAllOrderQueries(contentId, orderDetails, queryClient);
    });

    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
    };
  }, [navigation, queryClient, contentId, clearOrderDetails, orderDetails]);

  const handleShare = () => {
    shareOrder(orderDetails, orderTickets || []);
  };

  return (
    <Container hasHorizontalPadding={false}>
      <OrderDetailsHeader title={orderDetails?.eventName} rightIconOnPress={handleShare} isLoading={showSkeleton} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <OrderDetails isLoading={showSkeleton} />
        <Spacer spacing={24} />
        {isStreaming && !isCancelled ? <StreamingSection /> : null}
        {isUnpaidServiceFee ? <ServiceFeeWarning /> : null}
        {isPending ? <PendingWarning /> : null}
        {hasDelayedTicketDelivery && !isCancelled && !isPending ? <DelayedTicketDeliveryWarning /> : null}
        <TicketCarousel tickets={orderTickets || []} isLoading={showSkeleton} />
        {orderProducts && orderProducts.length > 0 && <ProductCarousel products={orderProducts} />}
        <Spacer spacing={24} />
        <MoreInfoSection isLoading={showSkeleton} />
        <Spacer spacing={56} />
      </ScrollView>
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default OrderDetailsScreen;
