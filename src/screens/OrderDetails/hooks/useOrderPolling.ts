import { MutableRefObject, useEffect, useRef } from 'react';
import { ORDER_STATUS } from '../../../constants/orderDetails';
import { OrderDetails, OrderProduct, OrderStatusInfo } from '../../../types/orderDetails';

interface MutationState {
  isPending: boolean;
  isSuccess: boolean;
  isError: boolean;
}

interface MutationWithTrigger extends MutationState {
  mutate: () => void;
}

interface UseOrderPollingParams {
  contentId: string;
  isStaleData: boolean;
  orderDetails: OrderDetails | null;
  orderProducts: OrderProduct[] | null;
  orderStatus: OrderStatusInfo | null;
  orderDetailsMutation: MutationWithTrigger;
  orderTicketsMutation: MutationWithTrigger;
  orderProductsMutation: MutationWithTrigger;
  streamingInfoMutation: MutationState;
  orderStatusMutation: MutationWithTrigger;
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

const POLLING_INTERVAL_MS = 5000;

export const useOrderPolling = ({
  contentId,
  isStaleData,
  orderDetails,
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
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const didPollRef = useRef(false);
  const hasStartedPollingRef = useRef(false);
  const didRefetchRef = useRef(false);

  // Use orderStatus from polling API if available, otherwise fall back to orderDetails
  const status = orderStatus?.orderStatus ?? orderDetails?.status;
  const areTicketsEnabled = orderStatus?.areTicketsEnabled ?? false;
  const areProductsEnabled = orderStatus?.areProductsEnabled ?? false;

  // Match website's shouldPoll logic (lines 275-280)
  const shouldPoll =
    status === ORDER_STATUS.IN_PROGRESS ||
    status === ORDER_STATUS.PENDING ||
    (status === ORDER_STATUS.COMPLETED && (!areTicketsEnabled || !areProductsEnabled));

  const isOrderCompleted = status === ORDER_STATUS.COMPLETED && areTicketsEnabled && areProductsEnabled;

  // Reset polling state when contentId changes (navigating to a new order)
  useEffect(() => {
    didPollRef.current = false;
    hasStartedPollingRef.current = false;
    didRefetchRef.current = false;
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, [contentId]);

  // Polling logic matching website's OrderDetails.jsx (lines 260-333)
  // Skip polling entirely for unpaid service fee orders
  // Continue polling when: IN, PE, or CO with tickets/products not yet enabled
  // Stop polling when: CO with both tickets AND products enabled, or CN
  // When polling stops after having polled, refetch all data (lines 286-326)
  useEffect(() => {
    // Skip polling for unpaid service fee orders (matches website line 331-333)
    if (isUnpaidServiceFee) {
      return;
    }

    // Don't do anything until we have initial status
    if (!status) {
      return;
    }

    console.log('[Polling Debug]', {
      status,
      areTicketsEnabled,
      areProductsEnabled,
      isUnpaidServiceFee,
      shouldPoll,
      didPoll: didPollRef.current,
      hasStartedPolling: hasStartedPollingRef.current,
      didRefetch: didRefetchRef.current,
      hasExistingInterval: !!pollingIntervalRef.current,
    });

    if (shouldPoll) {
      // Only start polling interval if we haven't already
      if (!pollingIntervalRef.current) {
        // Mark that we've started polling (for loading state)
        hasStartedPollingRef.current = true;
        console.log('[Polling Debug] Starting polling interval');
        pollingIntervalRef.current = setInterval(() => {
          console.log('[Polling Debug] Polling tick - calling orderStatusMutation.mutate()');
          // Mark that we actually polled (for refetch decision)
          didPollRef.current = true;
          orderStatusMutation.mutate();
        }, POLLING_INTERVAL_MS);
      }
    } else {
      // Clear any existing interval
      if (pollingIntervalRef.current) {
        console.log('[Polling Debug] Clearing polling interval - shouldPoll is false');
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }

      // Only refetch if we actually polled AND haven't refetched yet
      // This matches website's behavior: only refetch when didPoll is true (lines 286-326)
      if (didPollRef.current && !didRefetchRef.current) {
        console.log('[Polling Debug] Polling complete - refetching all data');
        didRefetchRef.current = true;
        didPollRef.current = false;
        orderDetailsMutation.mutate();
        orderTicketsMutation.mutate();
        if (hasProducts) {
          orderProductsMutation.mutate();
        }
      }
    }

    return () => {
      if (pollingIntervalRef.current) {
        console.log('[Polling Debug] Cleanup - clearing polling interval');
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, [
    status,
    areTicketsEnabled,
    areProductsEnabled,
    isUnpaidServiceFee,
    shouldPoll,
    hasProducts,
  ]);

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

  // Only show skeleton on initial load (no data yet) or if data is stale (from different order)
  const isInitialLoad = !orderDetails || isStaleData;

  // Show loading skeleton when:
  // 1. Initial load and queries not settled yet
  // 2. Transitioning between states (e.g., pending -> completed)
  // NOTE: Don't show skeleton during polling - let the UI show available data while polling updates in background
  // This matches website behavior where data is displayed while polling continues
  const isLoading = (isInitialLoad && !allQueriesSettled) || isTransitioningRef.current;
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
