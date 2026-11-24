import React, { useEffect, useRef, useState, useCallback } from 'react';
import { BottomSheetRef } from '@components/BottomSheet';
import AppFeedbackSheet from './AppFeedbackSheet';
import { StyleSheet, ScrollView, RefreshControl, Platform } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
import { useUserStore } from '../../store/useUserStore';
import { shareOrder } from '@utils/orderDetailsHelpers';
import { handleOrderStatusChange } from './helpers/orderPollingHelpers';
import { useOrderPolling } from './hooks/useOrderPolling';
import { usePurchaseTracking } from './hooks/usePurchaseTracking';
import { useInAppReview } from './hooks/useInAppReview';
import { logEvent, formatApiErrorParams } from '../../helpers/analyticsHelper';
import { logBreadcrumb } from '../../helpers/breadcrumbs';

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
import IrisWarning from './IrisWarning';
import CalendarButton from './CalendarButton';

import { ORDER_STATUS } from '../../constants/orderDetails';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { Theme } from '@theme';

const showErrorToast = () => Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);

const OrderDetailsScreen = ({ navigation }) => {
  const t = useT();
  const route = useRoute();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const { contentId, isFromCheckout } = route.params as { contentId: string; isFromCheckout?: boolean };
  const orderDetails = useOrdersStore((state) => state.orderDetails);
  const orderTickets = useOrdersStore((state) => state.orderTickets);
  const orderProducts = useOrdersStore((state) => state.orderProducts);
  const clearOrderDetails = useOrdersStore((state) => state.clearOrderDetails);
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
  const orderStatus = useOrdersStore((state) => state.orderStatus);
  const isPending = orderDetails?.status === ORDER_STATUS.PENDING;
  const isCancelled = orderDetails?.status === ORDER_STATUS.CANCELLED;
  const isUnpaidServiceFee = orderDetails?.isUnpaidServiceFee;
  const isStreaming = orderDetails?.isStreaming;
  const hasProducts = (orderDetails?.totalProducts ?? 0) > 0;
  const hasDelayedTicketDelivery =
    useOrdersStore((state) => state.orderTickets?.some((ticket) => !ticket.isDeliveryAllowed)) ?? false;
  const hasGovWallet = orderDetails?.isGovWalletEnabled ?? false;
  const hasMasterCardCoupon = orderDetails?.hasMastercardCoupon ?? false;
  const isIrisPending = orderDetails?.hasPendingServiceFeePayment ?? false;
  const [isError, setIsError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const previousStatusRef = useRef<string | null>(null);
  const isTransitioningRef = useRef(false);
  const isInitialMountRef = useRef(true);
  const ticketEmptyRetryRef = useRef(false);

  const setContentId = useOrdersStore((state) => state.setContentId);
  const storeContentId = useOrdersStore((state) => state.contentId);

  // Check if store data is stale (from a different order)
  const isStaleData = storeContentId !== contentId;

  const orderDetailsMutation = useMutation({
    mutationFn: () => getOrderDetails(contentId).then(mapOrderDetails),
    onSuccess: (data) => {
      if (useOrdersStore.getState().contentId !== contentId && !navigation.isFocused()) return;
      setIsError(false);
      setIsRefreshing(false);
      setContentId(contentId); // Track which order's data is in the store
      setOrderDetails(data);
      previousStatusRef.current = data?.status || null;
      if (data?.isStreaming) {
        streamingInfoMutation.mutate();
      }
      if (data.eventGroupCode && data.producerId) {
        orderProducersMutation.mutate({
          eventGroupCode: data.eventGroupCode,
          producerId: data.producerId,
        });
      }
      if (data.eventId) {
        eventPropertiesMutation.mutate(data.eventId);
      }
    },
    onError: (error) => {
      logEvent('order_details_failed', formatApiErrorParams(error, { contentId }));
      logBreadcrumb('OrderDetailsScreen: order details fetch failed', {
        category: 'error',
        level: 'error',
        metadata: { contentId },
      });
      setIsError(true);
      setIsRefreshing(false);
    },
  });

  const orderTicketsMutation = useMutation({
    mutationFn: () => getOrderTickets(contentId).then(mapOrderTickets),
    onSuccess: (data) => {
      if (useOrdersStore.getState().contentId !== contentId && !navigation.isFocused()) return;
      if (data.length === 0 && orderStatus !== ORDER_STATUS.IN_PROGRESS) {
        orderDetailsMutation.mutate();
        return;
      }
      setIsError(false);
      setOrderTickets(data);
    },
    onError: (error) => {
      logEvent('order_tickets_failed', formatApiErrorParams(error, { contentId }));
      setIsError(true);
    },
  });

  const orderStatusMutation = useMutation({
    mutationFn: () => getOrderStatus(contentId).then(mapOrderStatus),
    onSuccess: (data) => {
      if (useOrdersStore.getState().contentId !== contentId && !navigation.isFocused()) return;
      setOrderStatus(data);
      handleOrderStatusChange(
        previousStatusRef.current,
        data?.orderStatus,
        contentId,
        orderDetails?.isStreaming,
        queryClient,
        isTransitioningRef,
      );
      previousStatusRef.current = data?.orderStatus || previousStatusRef.current;
    },
    onError: showErrorToast,
  });

  const orderPaymentMutation = useMutation({
    mutationFn: () => getOrderPayment(contentId).then(mapOrderPayment),
    onSuccess: setOrderPayment,
    onError: showErrorToast,
  });

  const orderProductsMutation = useMutation({
    mutationFn: () => getOrderProducts(contentId).then(mapOrderProducts),
    onSuccess: setOrderProducts,
    onError: showErrorToast,
  });

  const streamingInfoMutation = useMutation({
    mutationFn: () => getStreamingInfo(contentId).then(mapStreamingInfo),
    onSuccess: setOrderStreamingVideo,
    onError: showErrorToast,
  });

  const orderProducersMutation = useMutation({
    mutationFn: (params: { eventGroupCode: string; producerId: number }) =>
      getProducers(params.eventGroupCode, params.producerId).then(mapOrderProducersInfo),
    onSuccess: setOrderProducers,
    onError: showErrorToast,
  });

  const eventPropertiesMutation = useMutation({
    mutationFn: (eventId: number) => getEventProperties(eventId).then(mapEventProperties),
    onSuccess: (data) => {
      // A late holder save's refetch must not land in a shared order opened since (D8, D16)
      if (useOrdersStore.getState().contentId !== contentId && !navigation.isFocused()) return;
      setEventProperties(data);
    },
    onError: showErrorToast,
  });

  const fetchAllData = useCallback(() => {
    orderDetailsMutation.mutate();
    orderTicketsMutation.mutate();
    orderStatusMutation.mutate();
    orderPaymentMutation.mutate();
    orderProductsMutation.mutate();
  }, []);

  const refetchAll = useCallback(() => {
    fetchAllData();
    if (isStreaming) streamingInfoMutation.mutate();
    if (orderDetails?.eventGroupCode && orderDetails?.producerId) {
      orderProducersMutation.mutate({
        eventGroupCode: orderDetails.eventGroupCode,
        producerId: orderDetails.producerId,
      });
    }
    if (orderDetails?.eventId) {
      eventPropertiesMutation.mutate(orderDetails.eventId);
    }
  }, [fetchAllData, isStreaming, orderDetails]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    refetchAll();
  }, [refetchAll]);

  // Initial fetch on mount and when contentId changes
  useEffect(() => {
    isTransitioningRef.current = false;
    previousStatusRef.current = null;
    isInitialMountRef.current = true;
    ticketEmptyRetryRef.current = false;
    clearOrderDetails();
    fetchAllData();
  }, [contentId]);

  // Retry tickets once if they come back empty.
  // Empty responses occur when the session needs re-establishing after inactivity —
  // the server returns an empty body (not an error) until another authenticated
  // request has warmed the session. We wait for orderDetailsMutation to succeed
  // (confirming the session is alive) before retrying.
  useEffect(() => {
    if (orderTicketsMutation.isSuccess && !orderTickets?.length && !ticketEmptyRetryRef.current) {
      ticketEmptyRetryRef.current = true;
      orderTicketsMutation.mutate();
    }
  }, [orderTicketsMutation.isSuccess, orderTickets.length]);

  // Explicitly hide the tab bar - tabBarVisibility in screenOptions doesn't
  // reliably detect the focused route on deep link navigation (cold/warm start)
  useEffect(() => {
    navigation.getParent()?.setOptions({ tabBarStyle: { display: 'none' } });
    return () => {
      navigation.getParent()?.setOptions({
        tabBarStyle: [
          { height: Platform.OS === 'ios' ? 88 : 64 + insets.bottom },
          {
            position: 'absolute',
            borderWidth: 0,
            shadowOpacity: 0,
            borderTopWidth: 1,
            borderTopColor: Theme.colors.grey[300],
            backgroundColor: Theme.colors.white,
          },
        ],
      });
    };
  }, [navigation]);

  useEffect(() => {
    const unsubscribeFocus = navigation.addListener('focus', () => {
      if (isInitialMountRef.current) {
        isInitialMountRef.current = false;
        return;
      }
      refetchAll();
    });
    const unsubscribeBlur = navigation.addListener('beforeRemove', clearOrderDetails);

    return () => {
      unsubscribeFocus();
      unsubscribeBlur();
    };
  }, [navigation, refetchAll, clearOrderDetails]);

  // Track purchase event when order is complete and coming from checkout
  usePurchaseTracking({ contentId, isFromCheckout });

  const setShowInAppReview = useUserStore((state) => state.setShowInAppReview);
  const hasRequestedAppReview = useUserStore((state) => state.hasRequestedAppReview);
  const appReviewSkipCount = useUserStore((state) => state.appReviewSkipCount);
  useEffect(() => {
    if (isFromCheckout && !hasRequestedAppReview && appReviewSkipCount < 2) {
      setShowInAppReview(true);
    }
  }, []);

  // Feedback sheet state and callbacks
  const feedbackSheetRef = useRef<BottomSheetRef>(null);
  const { showFeedbackSheet, onFeedbackDone, onFeedbackSkip } = useInAppReview();

  useEffect(() => {
    if (showFeedbackSheet) {
      feedbackSheetRef.current?.show();
    } else {
      feedbackSheetRef.current?.hide();
    }
  }, [showFeedbackSheet]);

  const {
    isLoading,
    isTicketsLoading,
    showGovBanner,
    showStreamingBanner,
    showServiceFeeWarning,
    showPendingWarning,
    showDelayedTicketBanner,
    showProductsCarousel,
    showMastercardBanner,
    showIrisPendingWarning,
    showCalendarButton,
  } = useOrderPolling({
    contentId,
    isStaleData,
    isRefreshing,
    orderDetails,
    orderTickets,
    orderProducts,
    orderStatus,
    orderDetailsMutation,
    orderTicketsMutation,
    orderProductsMutation,
    streamingInfoMutation,
    orderStatusMutation,
    orderPaymentMutation,
    orderProducersMutation,
    eventPropertiesMutation,
    hasProducts,
    isStreaming: !!isStreaming,
    isUnpaidServiceFee: !!isUnpaidServiceFee,
    isPending,
    isCancelled,
    hasDelayedTicketDelivery: !!hasDelayedTicketDelivery,
    hasGovWallet,
    hasMasterCardCoupon,
    isIrisPending,
    isTransitioningRef,
  });

  const handleShare = useCallback(() => {
    if (orderDetails) {
      shareOrder(orderDetails, orderTickets || [], t);
    }
  }, [orderDetails, orderTickets, t]);

  const handleRetry = useCallback(() => {
    setIsError(false);
    fetchAllData();
  }, [fetchAllData]);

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
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={handleRefresh} />}
      >
        <OrderDetails isLoading={isLoading} />
        <Spacer spacing={24} />
        {showMastercardBanner ? <MasterCard isLoading={isLoading} /> : null}
        {showGovBanner ? <GovWalletBanner /> : null}
        {showStreamingBanner ? <StreamingSection /> : null}
        {showServiceFeeWarning ? <ServiceFeeWarning /> : null}
        {showPendingWarning ? <PendingWarning /> : null}
        {showDelayedTicketBanner ? <DelayedTicketDeliveryWarning isLoading={isLoading} /> : null}
        {showIrisPendingWarning ? <IrisWarning /> : null}
        <TicketCarousel tickets={orderTickets || []} isLoading={isTicketsLoading} onHolderSaved={refetchAll} />
        <ProductCarousel
          products={isStaleData ? [] : orderProducts || []}
          isLoading={hasProducts && isTicketsLoading}
        />
        {showCalendarButton ? (
          <>
            <Spacer spacing={24} />
            <CalendarButton />
          </>
        ) : null}
        <Spacer spacing={24} />
        <MoreInfoSection isLoading={isLoading} contentId={contentId} />
        <Spacer spacing={56} />
      </ScrollView>
      <AppFeedbackSheet ref={feedbackSheetRef} onDone={onFeedbackDone} onSkip={onFeedbackSkip} />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default OrderDetailsScreen;
