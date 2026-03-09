import { MutableRefObject } from 'react';
import { UseMutationResult } from '@tanstack/react-query';
import { ORDER_STATUS } from '../../../constants/orderDetails';
import { OrderDetails, OrderProduct } from '../../../types/orderDetails';

interface MutationState {
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
}

interface UseOrderPollingParams {
  orderDetails: OrderDetails | null;
  orderProducts: OrderProduct[] | null;
  orderDetailsMutation: MutationState;
  orderTicketsMutation: MutationState;
  orderProductsMutation: MutationState;
  streamingInfoMutation: MutationState;
  orderStatusMutation: MutationState;
  orderPaymentMutation: MutationState;
  orderProducersMutation: MutationState;
  eventPropertiesMutation: MutationState;
  hasProducts: boolean;
  isStreaming: boolean;
  isUnpaidServiceFee: boolean;
  isPending: boolean;
  isCancelled: boolean;
  hasDelayedTicketDelivery: boolean;
  hasGovWallet: boolean;
  hasMasterCardCoupon: boolean;
  isIrisPending: boolean;
  isTransitioningRef: MutableRefObject<boolean>;
}

interface UseOrderPollingResult {
  isLoading: boolean;
  showGovBanner: boolean;
  showStreamingBanner: boolean;
  showServiceFeeWarning: boolean;
  showPendingWarning: boolean;
  showDelayedTicketBanner: boolean;
  showProductsCarousel: boolean;
  showMastercardBanner: boolean;
  showIrisPendingWarning: boolean;
}

export const useOrderPolling = ({
  orderDetails,
  orderProducts,
  orderDetailsMutation,
  orderTicketsMutation,
  orderProductsMutation,
  streamingInfoMutation,
  orderStatusMutation,
  orderPaymentMutation,
  orderProducersMutation,
  eventPropertiesMutation,
  hasProducts,
  isStreaming,
  isUnpaidServiceFee,
  isPending,
  isCancelled,
  hasDelayedTicketDelivery,
  hasGovWallet,
  hasMasterCardCoupon,
  isIrisPending,
  isTransitioningRef,
}: UseOrderPollingParams): UseOrderPollingResult => {
  const isOrderCompleted = orderDetails?.status === ORDER_STATUS.COMPLETED;
  const isOrderInProgress = orderDetails?.status === ORDER_STATUS.IN_PROGRESS && !isUnpaidServiceFee;
  const isPrimaryLoading = orderDetailsMutation.isPending || orderTicketsMutation.isPending;

  const isProductsSettled = !hasProducts || orderProductsMutation.isSuccess || orderProductsMutation.isError;
  const isStreamingSettled = !isStreaming || streamingInfoMutation.isSuccess || streamingInfoMutation.isError;
  const isStatusSettled = orderStatusMutation.isSuccess || orderStatusMutation.isError;
  const isPaymentSettled = orderPaymentMutation.isSuccess || orderPaymentMutation.isError;
  const isProducersSettled =
    !orderDetails?.eventGroupCode ||
    !orderDetails?.producerId ||
    orderProducersMutation.isSuccess ||
    orderProducersMutation.isError;
  const isEventPropertiesSettled =
    !orderDetails?.eventId || eventPropertiesMutation.isSuccess || eventPropertiesMutation.isError;

  const hasPrimaryData = !!orderDetails && !isPrimaryLoading;
  const allQueriesSettled =
    hasPrimaryData &&
    isProductsSettled &&
    isStreamingSettled &&
    isStatusSettled &&
    isPaymentSettled &&
    isProducersSettled &&
    isEventPropertiesSettled;

  if (allQueriesSettled && isOrderCompleted && isTransitioningRef.current) {
    isTransitioningRef.current = false;
  }

  // Only show skeleton on initial load (no data yet), not on refetches
  const isInitialLoad = !orderDetails;
  const isLoading = isOrderInProgress || (isInitialLoad && !allQueriesSettled) || isTransitioningRef.current;
  const showGovBanner = !isLoading && hasGovWallet;
  const showStreamingBanner = !isLoading && isStreaming && !isCancelled && !isPending && !isUnpaidServiceFee;
  const showServiceFeeWarning = !isLoading && isUnpaidServiceFee;
  const showPendingWarning = !isLoading && isPending;
  const showDelayedTicketBanner = hasDelayedTicketDelivery && !isCancelled && !isPending;
  const showProductsCarousel = !isLoading && !!(orderProducts && orderProducts.length > 0);
  const showMastercardBanner = !isLoading && hasMasterCardCoupon;
  const showIrisPendingWarning = !isLoading && isIrisPending;

  return {
    isLoading,
    showGovBanner,
    showStreamingBanner,
    showServiceFeeWarning,
    showPendingWarning,
    showDelayedTicketBanner,
    showProductsCarousel,
    showMastercardBanner,
    showIrisPendingWarning,
  };
};
