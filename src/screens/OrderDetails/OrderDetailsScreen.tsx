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
import GovWalletBanner from './GovWalletBanner';
import MasterCard from './MasterCard';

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
  const hasGovWallet = useOrdersStore()?.orderDetails?.isGovWalletEnabled ?? false;
  const hasMasterCardCoupon = useOrdersStore()?.orderDetails?.hasMastercardCoupon ?? false;
  const [isError, setIsError] = useState(false);
  // Track previous status to detect changes (for triggering refetch when status changes)
  const previousStatusRef = useRef<string | null>(null);
  // Track if we're in the middle of transitioning from IN_PROGRESS to COMPLETED
  const isTransitioningRef = useRef(false);
  const clearOrderDetails = useOrdersStore((state) => state.clearOrderDetails);

  // When contentId changes, reset refs
  useEffect(() => {
    isTransitioningRef.current = false;
    previousStatusRef.current = null;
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
    data: orderDetailsData,
    isLoading: isOrderDetailsLoading,
    isError: isOrderDetailsError,
    refetch: refetchOrderDetails,
  } = useQuery({
    queryKey: ['orderDetails', contentId],
    queryFn: () => getOrderDetails(contentId),
    select: mapOrderDetails,
    enabled: !!contentId,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (orderDetailsData) {
      setIsError(false);
      setOrderDetails(orderDetailsData);
      previousStatusRef.current = orderDetailsData?.status || null;
    }
  }, [orderDetailsData, setOrderDetails]);

  useEffect(() => {
    if (isOrderDetailsError) {
      setIsError(true);
    }
  }, [isOrderDetailsError]);

  const {
    data: orderTicketsData,
    isLoading: isTicketsLoading,
    isError: isTicketsError,
    refetch: refetchTickets,
  } = useQuery({
    queryKey: ['orderTickets', contentId],
    queryFn: () => getOrderTickets(contentId),
    select: mapOrderTickets,
    enabled: !!contentId,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (orderTicketsData) {
      setIsError(false);
      setOrderTickets(orderTicketsData);
    }
  }, [orderTicketsData, setOrderTickets]);

  useEffect(() => {
    if (isTicketsError) {
      setIsError(true);
    }
  }, [isTicketsError]);

  const {
    data: orderProductsData,
    isLoading: isProductsLoading,
    isError: isProductsError,
  } = useQuery({
    queryKey: ['orderProducts', contentId],
    queryFn: () => getOrderProducts(contentId),
    select: mapOrderProducts,
    enabled: !!contentId && hasProducts,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  useEffect(() => {
    if (orderProductsData) {
      setOrderProducts(orderProductsData);
    }
  }, [orderProductsData, setOrderProducts]);

  useEffect(() => {
    if (isProductsError) {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  }, [isProductsError]);

  const {
    data: streamingInfoData,
    isLoading: isStreamingLoading,
    isError: isStreamingError,
  } = useQuery({
    queryKey: ['streamingInfo', contentId],
    queryFn: () => getStreamingInfo(contentId),
    select: mapStreamingInfo,
    enabled: !!contentId && orderDetails?.isStreaming,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  useEffect(() => {
    if (streamingInfoData) {
      setOrderStreamingVideo(streamingInfoData);
    }
  }, [streamingInfoData, setOrderStreamingVideo]);

  useEffect(() => {
    if (isStreamingError) {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  }, [isStreamingError]);

  const {
    data: orderStatusData,
    isLoading: isOrderStatusLoading,
    isError: isOrderStatusError,
  } = useQuery({
    queryKey: ['orderStatus', contentId],
    queryFn: () => getOrderStatus(contentId),
    select: mapOrderStatus,
    enabled: !!contentId,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    // Poll ONLY orderStatus endpoint
    refetchInterval: () => shouldPollOrderStatus(orderDetails?.status, orderDetails?.isUnpaidServiceFee),
    refetchIntervalInBackground: false,
  });

  useEffect(() => {
    if (orderStatusData) {
      setOrderStatus(orderStatusData);
      // Handle status change and refetch related data if needed
      handleOrderStatusChange(
        previousStatusRef.current,
        orderStatusData?.orderStatus,
        contentId,
        orderDetails?.isStreaming,
        queryClient,
        isTransitioningRef,
      );

      // Update previous status from orderStatus response
      previousStatusRef.current = orderStatusData?.orderStatus || previousStatusRef.current;
    }
  }, [orderStatusData, setOrderStatus, contentId, orderDetails?.isStreaming, queryClient]);

  useEffect(() => {
    if (isOrderStatusError) {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  }, [isOrderStatusError]);

  const {
    data: orderPaymentData,
    isLoading: isPaymentLoading,
    isError: isPaymentError,
  } = useQuery({
    queryKey: ['orderPayment', contentId],
    queryFn: () => getOrderPayment(contentId),
    select: mapOrderPayment,
    enabled: !!contentId,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  useEffect(() => {
    if (orderPaymentData) {
      setOrderPayment(orderPaymentData);
    }
  }, [orderPaymentData, setOrderPayment]);

  useEffect(() => {
    if (isPaymentError) {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  }, [isPaymentError]);

  const {
    data: orderProducersData,
    isLoading: isProducersLoading,
    isError: isProducersError,
  } = useQuery({
    queryKey: ['orderProducers', orderDetails?.eventGroupCode, orderDetails?.producerId],
    queryFn: () => getProducers(orderDetails?.eventGroupCode, orderDetails?.producerId),
    select: mapOrderProducersInfo,
    enabled: !!orderDetails?.eventGroupCode && !!orderDetails?.producerId,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  useEffect(() => {
    if (orderProducersData) {
      setOrderProducers(orderProducersData);
    }
  }, [orderProducersData, setOrderProducers]);

  useEffect(() => {
    if (isProducersError) {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  }, [isProducersError]);

  const {
    data: eventPropertiesData,
    isLoading: isEventPropertiesLoading,
    isError: isEventPropertiesError,
  } = useQuery({
    queryKey: ['eventProperties', orderDetails?.eventId],
    queryFn: () => getEventProperties(orderDetails?.eventId),
    select: mapEventProperties,
    enabled: !!orderDetails?.eventId,
    retry: 2,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  useEffect(() => {
    if (eventPropertiesData) {
      setEventProperties(eventPropertiesData);
    }
  }, [eventPropertiesData, setEventProperties]);

  useEffect(() => {
    if (isEventPropertiesError) {
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  }, [isEventPropertiesError]);

  // Declarative skeleton state calculation
  const isOrderCompleted = orderDetails?.status === ORDER_STATUS.COMPLETED;
  // Only treat as "in progress" if it's actually processing (not unpaid service fee which won't auto-complete)
  const isOrderInProgress = orderDetails?.status === ORDER_STATUS.IN_PROGRESS && !isUnpaidServiceFee;

  // Use isLoading (not isFetching) so background refetches don't show skeletons again.
  // isLoading = true only when there is no cached data yet.
  // If a secondary query has errored or is disabled, consider it settled.
  const isProductsSettled = !isProductsLoading || isProductsError || !hasProducts;
  const isStreamingSettled = !isStreamingLoading || isStreamingError || !orderDetails?.isStreaming;
  const isOrderStatusSettled = !isOrderStatusLoading || isOrderStatusError;
  const isPaymentSettled = !isPaymentLoading || isPaymentError;
  const isProducersSettled =
    !isProducersLoading || isProducersError || !orderDetails?.eventGroupCode || !orderDetails?.producerId;
  const isEventPropertiesSettled = !isEventPropertiesLoading || isEventPropertiesError || !orderDetails?.eventId;

  // Primary queries must have loaded before we can evaluate dependent queries
  const hasPrimaryData = !!orderDetails && !isOrderDetailsLoading;

  const allQueriesSettled =
    hasPrimaryData &&
    !isTicketsLoading &&
    isProductsSettled &&
    isStreamingSettled &&
    isOrderStatusSettled &&
    isPaymentSettled &&
    isProducersSettled &&
    isEventPropertiesSettled;

  // Mark transition as done when all queries settled and order is completed
  if (allQueriesSettled && isOrderCompleted && isTransitioningRef.current) {
    isTransitioningRef.current = false;
  }

  // Derived loading state — no useState needed
  const isLoading = isOrderInProgress || !allQueriesSettled || isTransitioningRef.current;
  const showGovBanner = !isLoading && hasGovWallet;
  const showStreamingBanner = !isLoading && isStreaming && !isCancelled && !isPending && !isUnpaidServiceFee;
  const showServiceFeeWarning = !isLoading && isUnpaidServiceFee;
  const showPendingWarning = !isLoading && isPending;
  const showDelayedTicketBanner = hasDelayedTicketDelivery && !isCancelled && !isPending;
  const showProductsCarousel = orderProducts && orderProducts.length > 0;
  const showMastercardBanner = !isLoading && hasMasterCardCoupon;

  // Refetch all order queries when screen comes into focus
  useEffect(() => {
    const unsubscribeFocus = navigation.addListener('focus', () => {
      invalidateAllOrderQueries(contentId, queryClient);
    });
    const unsubscribeBlur = navigation.addListener('beforeRemove', () => {
      clearOrderDetails();
      removeAllOrderQueries(contentId, orderDetails, queryClient);
    });

    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
    };
  }, [navigation, queryClient]);

  const handleShare = () => {
    shareOrder(orderDetails, orderTickets || []);
  };

  const handleRetry = () => {
    setIsError(false);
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
      <OrderDetailsHeader title={orderDetails?.eventName} rightIconOnPress={handleShare} isLoading={isLoading} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <OrderDetails isLoading={isLoading} />
        <Spacer spacing={24} />
        {showMastercardBanner ? <MasterCard isLoading={isLoading} /> : null}
        {showGovBanner ? <GovWalletBanner /> : null}
        {showStreamingBanner ? <StreamingSection /> : null}
        {showServiceFeeWarning ? <ServiceFeeWarning /> : null}
        {showPendingWarning ? <PendingWarning /> : null}
        {showDelayedTicketBanner ? <DelayedTicketDeliveryWarning isLoading={isLoading} /> : null}
        <TicketCarousel tickets={orderTickets || []} isLoading={isLoading} />
        {showProductsCarousel ? <ProductCarousel products={orderProducts} /> : null}
        <Spacer spacing={24} />
        <MoreInfoSection isLoading={isLoading} contentId={contentId} />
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
