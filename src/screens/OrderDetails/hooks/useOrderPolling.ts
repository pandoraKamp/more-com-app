import { MutableRefObject, useEffect, useRef } from 'react';
import { ORDER_STATUS } from '../../../constants/orderDetails';
import { OrderDetails, OrderProduct, OrderStatusInfo } from '../../../types/orderDetails';
import { useOrdersStore } from '@store';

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
  showCalendarButton: boolean;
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
  const tickets = useOrdersStore().orderTickets;
  // Use orderStatus from polling API if available, otherwise fall back to orderDetails
  const status = orderStatus?.orderStatus ?? orderDetails?.status;
  const areTicketsEnabled = orderStatus?.areTicketsEnabled ?? false;
  const areProductsEnabled = orderStatus?.areProductsEnabled ?? false;

  // Match website's shouldPoll logic (lines 275-280)
  const shouldPoll =
    status === ORDER_STATUS.IN_PROGRESS ||
    status === ORDER_STATUS.PENDING ||
    (status === ORDER_STATUS.COMPLETED && (!areTicketsEnabled || !areProductsEnabled));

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

    // CRITICAL: Don't poll if data is stale (from a different order)
    // Wait for fresh data before deciding to poll
    if (isStaleData) {
      console.log('[Polling Debug] Skipping - data is stale, waiting for fresh data');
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
      // Only start polling interval if there isn't one already running
      if (!pollingIntervalRef.current) {
        hasStartedPollingRef.current = true;
        console.log('[Polling Debug] Starting polling interval');
        pollingIntervalRef.current = setInterval(() => {
          console.log('[Polling Debug] Polling tick - calling orderStatusMutation.mutate()');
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
  }, [status, areTicketsEnabled, areProductsEnabled, isUnpaidServiceFee, isStaleData, shouldPoll, hasProducts]);

  const isPrimaryLoading = orderDetailsMutation.isPending || orderTicketsMutation.isPending;

  const isProductsSettled = orderProductsMutation.isSuccess || orderProductsMutation.isError;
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

  // Reset transitioning state when all queries are settled (not just when order is completed)
  // This handles transitions like PE -> IN with unpaid service fee where order isn't "completed"
  if (allQueriesSettled && isTransitioningRef.current) {
    isTransitioningRef.current = false;
  }

  // Only show skeleton on initial load (no data yet) or if data is stale (from different order)
  const isInitialLoad = !orderDetails || isStaleData;

  // Order is actively being processed (IN status) - tickets being generated
  // PE (Pending) orders have details available, just waiting for payment - don't show skeleton
  // Unpaid service fee orders (IN status but isUnpaidServiceFee=true) show details with warning, not skeleton
  const isOrderBeingProcessed = status === ORDER_STATUS.IN_PROGRESS && !isUnpaidServiceFee;

  // Show loading skeleton when:
  // 1. Initial load and queries not settled yet
  // 2. Order is being processed (status IN only) - tickets aren't ready yet
  // 3. Transitioning between states (e.g., in progress -> completed)
  // 4. Streaming event but streaming info hasn't settled yet
  // Note: PE (Pending) orders show order details with pending warning, not skeleton
  const isLoading =
    (isInitialLoad && !allQueriesSettled) ||
    isOrderBeingProcessed ||
    isTransitioningRef.current ||
    (isStreaming && !isStreamingSettled) ||
    isPrimaryLoading;
  const isCompleted = orderDetails?.status === ORDER_STATUS.COMPLETED;
  const hasAllTicketsCancelled = tickets?.every((ticket) => ticket.status === ORDER_STATUS.CANCELLED);
  const showGovBanner = !isLoading && hasGovWallet;
  const showStreamingBanner = !isLoading && isStreaming && !isCancelled && !isPending && !isUnpaidServiceFee;
  const showServiceFeeWarning = !isLoading && isUnpaidServiceFee;
  const showPendingWarning = !isLoading && isPending;
  const showDelayedTicketBanner = hasDelayedTicketDelivery && !isCancelled && !isPending;
  const showProductsCarousel = !isLoading && !!(orderProducts && orderProducts.length > 0);
  const showMastercardBanner = !isLoading && hasMasterCardCoupon;
  const showIrisPendingWarning = !isLoading && isIrisPending;
  const showCalendarButton = !isLoading && isCompleted && !hasAllTicketsCancelled && !isUnpaidServiceFee;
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
    showCalendarButton,
  };
};
