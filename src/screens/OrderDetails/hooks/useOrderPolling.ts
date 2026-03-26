import { MutableRefObject, useEffect, useRef } from 'react';
import { ORDER_STATUS } from '../../../constants/orderDetails';
import { OrderDetails, OrderProduct, OrderStatusInfo, OrderTicket } from '../../../types/orderDetails';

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
  isRefreshing: boolean;
  orderDetails: OrderDetails | null;
  orderTickets: OrderTicket[] | null;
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
  isTicketsLoading: boolean;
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
  // Also poll for delayed ticket delivery orders until tickets are ready
  const shouldPoll =
    status === ORDER_STATUS.IN_PROGRESS ||
    status === ORDER_STATUS.PENDING ||
    (status === ORDER_STATUS.COMPLETED && (!areTicketsEnabled || !areProductsEnabled)) ||
    (status === ORDER_STATUS.COMPLETED && hasDelayedTicketDelivery);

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

  // Reset polling refs on pull-to-refresh to prevent stale state after long background periods
  useEffect(() => {
    if (isRefreshing) {
      didPollRef.current = false;
      didRefetchRef.current = false;
    }
  }, [isRefreshing]);

  // Polling logic matching website's OrderDetails.jsx (lines 260-333)
  // Skip polling entirely for unpaid service fee orders
  // Continue polling when: IN, PE, CO with tickets/products not yet enabled, or delayed ticket delivery
  // Stop polling when: CO with both tickets AND products enabled (and no delayed delivery), or CN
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
          // Refetch tickets for delayed delivery orders to detect when isDeliveryAllowed becomes true
          if (hasDelayedTicketDelivery) {
            orderTicketsMutation.mutate();
          }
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
  }, [status, areTicketsEnabled, areProductsEnabled, isUnpaidServiceFee, isStaleData, shouldPoll, hasProducts, hasDelayedTicketDelivery]);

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
  const isOrderBeingProcessed = status === ORDER_STATUS.IN_PROGRESS && !isUnpaidServiceFee;
  const isLoading = !orderDetails || isStaleData || isRefreshing;
  const hasTickets = orderTickets && orderTickets.length > 0;
  const isPollingDelayedTickets = hasDelayedTicketDelivery && hasTickets;
  const isTicketsLoading =
    isLoading ||
    isOrderBeingProcessed ||
    isTransitioningRef.current ||
    (orderTicketsMutation.isPending && !isPollingDelayedTickets) ||
    !hasTickets;
  const hasProductsData = orderProducts && orderProducts.length > 0;
  const isCompleted = orderDetails?.status === ORDER_STATUS.COMPLETED;
  const hasAllTicketsCancelled = orderTickets?.every((ticket) => ticket.status === ORDER_STATUS.CANCELLED);
  const showGovBanner = !isLoading && hasGovWallet;
  const showStreamingBanner = !isLoading && isStreaming && !isCancelled && !isPending && !isUnpaidServiceFee;
  const showServiceFeeWarning = !isLoading && isUnpaidServiceFee;
  const showPendingWarning = !isLoading && isPending;
  const showDelayedTicketBanner = hasDelayedTicketDelivery && !isCancelled && !isPending;
  // Show products carousel only when both tickets and products are ready (appear together)
  const showProductsCarousel = !isTicketsLoading && !!hasProductsData;
  const showMastercardBanner = !isLoading && hasMasterCardCoupon;
  const showIrisPendingWarning = !isLoading && isIrisPending;
  const showCalendarButton = !isLoading && isCompleted && !hasAllTicketsCancelled && !isUnpaidServiceFee;
  return {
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
  };
};
