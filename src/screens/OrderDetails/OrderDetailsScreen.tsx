import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';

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
import ErrorScreen from '@components/errorHandling/ErrorScreen';

import { ORDER_STATUS } from '../../constants/orderDetails';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const OrderDetailsScreen = ({ navigation }) => {
  const t = useT();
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
  const hasProducts = (useOrdersStore()?.orderDetails?.productsCount ?? 0) > 0;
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
  }, [contentId]);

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

  const {
    isLoading: isOrderDetailsLoading,
    isFetching: isOrderDetailsFetching,
    isError: isOrderDetailsError,
    refetch: refetchOrderDetails,
  } = useQuery({
    queryKey: ['orderDetails', contentId],
    queryFn: () => getOrderDetails(contentId),
    select: mapOrderDetails,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setIsError(false);
      setOrderDetails(data);
      previousStatusRef.current = data?.status || null;
    },
    onError: () => {
      setIsError(true);
      setShowSkeleton(false);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchIntervalInBackground: false,
  });

  const {
    isLoading: isTicketsLoading,
    isFetching: isTicketsFetching,
    isError: isTicketsError,
    refetch: refetchTickets,
  } = useQuery({
    queryKey: ['orderTickets', contentId],
    queryFn: () => getOrderTickets(contentId),
    select: mapOrderTickets,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setIsError(false);
      setOrderTickets(data);
    },
    onError: () => {
      setIsError(true);
      setShowSkeleton(false);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchIntervalInBackground: false,
  });

  const {
    isLoading: isProductsLoading,
    isFetching: isProductsFetching,
    isError: isProductsError,
  } = useQuery({
    queryKey: ['orderProducts', contentId],
    queryFn: () => getOrderProducts(contentId),
    select: mapOrderProducts,
    enabled: !!contentId && hasProducts,
    retry: 2,
    onSuccess: (data) => {
      setOrderProducts(data);
    },
    onError: () => {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {
    isLoading: isStreamingLoading,
    isFetching: isStreamingFetching,
    isError: isStreamingError,
  } = useQuery({
    queryKey: ['streamingInfo', contentId],
    queryFn: () => getStreamingInfo(contentId),
    select: mapStreamingInfo,
    enabled: !!contentId && orderDetails?.isStreaming,
    retry: 2,
    onSuccess: (data) => {
      setOrderStreamingVideo(data);
    },
    onError: () => {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {
    isLoading: isOrderStatusLoading,
    isFetching: isOrderStatusFetching,
    isError: isOrderStatusError,
  } = useQuery({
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
    onError: () => {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    // Poll ONLY orderStatus endpoint
    refetchInterval: () => shouldPollOrderStatus(orderDetails?.status, orderDetails?.isUnpaidServiceFee),
    refetchIntervalInBackground: false,
  });

  const {
    isLoading: isPaymentLoading,
    isFetching: isPaymentFetching,
    isError: isPaymentError,
  } = useQuery({
    queryKey: ['orderPayment', contentId],
    queryFn: () => getOrderPayment(contentId),
    select: mapOrderPayment,
    enabled: !!contentId,
    retry: 2,
    onSuccess: (data) => {
      setOrderPayment(data);
    },
    onError: () => {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {
    isLoading: isProducersLoading,
    isFetching: isProducersFetching,
    isError: isProducersError,
  } = useQuery({
    queryKey: ['orderProducers', orderDetails?.eventGroupCode, orderDetails?.producerId],
    queryFn: () => getProducers(orderDetails?.eventGroupCode, orderDetails?.producerId),
    select: mapOrderProducersInfo,
    enabled: !!orderDetails?.eventGroupCode && !!orderDetails?.producerId,
    retry: 2,
    onSuccess: (data) => {
      setOrderProducers(data);
    },
    onError: () => {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const {
    isLoading: isEventPropertiesLoading,
    isFetching: isEventPropertiesFetching,
    isError: isEventPropertiesError,
  } = useQuery({
    queryKey: ['eventProperties', orderDetails?.eventId],
    queryFn: () => getEventProperties(orderDetails?.eventId),
    select: mapEventProperties,
    enabled: !!orderDetails?.eventId,
    retry: 2,
    onSuccess: (data) => {
      setEventProperties(data);
    },
    onError: () => {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  // Declarative skeleton state calculation
  const isOrderCompleted = orderDetails?.status === ORDER_STATUS.COMPLETED;
  const isOrderInProgress = orderDetails?.status === ORDER_STATUS.IN_PROGRESS;

  // If a secondary query has errored, consider it settled (don't wait for it)
  // Secondary queries are optional/conditional, so they're settled if disabled, completed, or errored
  const isProductsSettled = (!isProductsLoading && !isProductsFetching) || isProductsError || !hasProducts;
  const isStreamingSettled = (!isStreamingLoading && !isStreamingFetching) || isStreamingError || !orderDetails?.isStreaming;
  const isOrderStatusSettled = (!isOrderStatusLoading && !isOrderStatusFetching) || isOrderStatusError;
  const isPaymentSettled = (!isPaymentLoading && !isPaymentFetching) || isPaymentError;
  const isProducersSettled = (!isProducersLoading && !isProducersFetching) || isProducersError || !orderDetails?.eventGroupCode || !orderDetails?.producerId;
  const isEventPropertiesSettled = (!isEventPropertiesLoading && !isEventPropertiesFetching) || isEventPropertiesError || !orderDetails?.eventId;

  const allQueriesSettled =
    !isOrderDetailsLoading &&
    !isTicketsLoading &&
    !isOrderDetailsFetching &&
    !isTicketsFetching &&
    isProductsSettled &&
    isStreamingSettled &&
    isOrderStatusSettled &&
    isPaymentSettled &&
    isProducersSettled &&
    isEventPropertiesSettled;

  // Determine if we should show skeleton based on order status and query states
  const shouldShowSkeleton = isOrderInProgress || !allQueriesSettled || isTransitioningRef.current;

  // Update skeleton state when it changes
  useEffect(() => {
    setShowSkeleton(shouldShowSkeleton);
  }, [shouldShowSkeleton]);

  // Mark transition as done when all queries settled and order is completed
  useEffect(() => {
    if (allQueriesSettled && isOrderCompleted && isTransitioningRef.current) {
      isTransitioningRef.current = false;
    }
  }, [allQueriesSettled, isOrderCompleted]);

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

  const handleRetry = () => {
    setIsError(false);
    setShowSkeleton(true);
    refetchOrderDetails();
    refetchTickets();
  };

  // Show error screen if primary data (orderDetails or orderTickets) failed
  if (isError) {
    return (
      <ErrorScreen
        title={t('Oops! Something went wrong while loading the screen.')}
        subtitle={t('Try again in a few seconds.')}
        label={t('Try again')}
        onPressTryAgain={handleRetry}
      />
    );
  }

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
        {orderProducts && orderProducts.length > 0 ? <ProductCarousel products={orderProducts} /> : null}
        <Spacer spacing={24} />
        <MoreInfoSection isLoading={showSkeleton} contentId={contentId} />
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
