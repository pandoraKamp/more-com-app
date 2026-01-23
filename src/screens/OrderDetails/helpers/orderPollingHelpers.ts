import { QueryClient } from '@tanstack/react-query';
import { OrderDetails } from 'types/orderDetails';

import { ORDER_STATUS } from '../../../constants/orderDetails';

/**
 * Invalidates all order-related queries to trigger a refetch.
 *
 * Used when navigating back to the order details screen to ensure fresh data.
 *
 * @param contentId - The order content ID
 * @param queryClient - React Query client instance
 */
export const invalidateAllOrderQueries = (contentId: string, queryClient: QueryClient): void => {
  queryClient.invalidateQueries({ queryKey: ['orderTickets', contentId] });
  queryClient.invalidateQueries({ queryKey: ['orderProducts', contentId] });
  queryClient.invalidateQueries({ queryKey: ['orderStatus', contentId] });
  queryClient.invalidateQueries({ queryKey: ['orderPayment', contentId] });
  queryClient.invalidateQueries({ queryKey: ['orderDetails', contentId] });
};

/**
 * Determines if order status polling should be active.
 *
 * This implements the website's polling strategy:
 * - Only polls the lightweight `get-order-status` endpoint
 * - Polls every 5 seconds when order is IN_PROGRESS
 * - Stops polling when order is COMPLETED, CANCELLED, or PENDING
 * - Does not poll for unpaid service fee cases
 *
 * @param orderStatus - Current order status from orderDetails
 * @param isUnpaidServiceFee - Whether this is an unpaid service fee case
 * @returns 5000 (ms) if should poll, false if polling should stop
 */
export const shouldPollOrderStatus = (
  orderStatus: string | undefined,
  isUnpaidServiceFee: boolean | undefined,
): number | false => {
  const isOrderInProgress = orderStatus === ORDER_STATUS.IN_PROGRESS && !isUnpaidServiceFee;
  return isOrderInProgress ? 5000 : false;
};

/**
 * Handles refetching all order-related queries when status changes.
 *
 * This implements the website's behavior when an order completes:
 * 1. Detects when status changes from IN_PROGRESS to COMPLETED
 * 2. Invalidates and refetches: tickets, products, order details, payment
 * 3. Also invalidates streaming info for streaming events
 *
 * This ensures fresh data (including barcodes) is displayed after order completion.
 *
 * @param previousStatus - The previous order status (from ref)
 * @param newStatus - The new order status from API response
 * @param contentId - The order content ID
 * @param isStreaming - Whether this is a streaming event
 * @param queryClient - React Query client instance
 */
export const handleOrderStatusChange = (
  previousStatus: string | null,
  newStatus: string | undefined,
  contentId: string,
  isStreaming: boolean | undefined,
  queryClient: QueryClient,
  isTransitioningRef: React.MutableRefObject<boolean>,
): void => {
  // Only refetch when status transitions from IN_PROGRESS to COMPLETED
  if (previousStatus === ORDER_STATUS.IN_PROGRESS && newStatus === ORDER_STATUS.COMPLETED) {
    // Mark that we're transitioning - keeps skeleton visible during refetch
    isTransitioningRef.current = true;

    // Invalidate main order data (matches website's network behavior)
    queryClient.invalidateQueries({ queryKey: ['orderTickets', contentId] });
    queryClient.invalidateQueries({ queryKey: ['orderProducts', contentId] });
    queryClient.invalidateQueries({ queryKey: ['orderDetails', contentId] });
    queryClient.invalidateQueries({ queryKey: ['orderPayment', contentId] });

    // Invalidate streaming data for streaming events
    if (isStreaming) {
      queryClient.invalidateQueries({ queryKey: ['streamingInfo', contentId] });
    }
  }
};

/**
 * Removes all order-related queries from the cache.
 *
 * Used when leaving the order details screen to prevent showing stale data.
 *
 * @param contentId - The order content ID
 * @param orderDetails - The order details object, used to get conditional query keys
 * @param queryClient - React Query client instance
 */
export const removeAllOrderQueries = (
  contentId: string,
  orderDetails: OrderDetails | null,
  queryClient: QueryClient,
): void => {
  queryClient.removeQueries({ queryKey: ['orderDetails', contentId], exact: true });
  queryClient.removeQueries({ queryKey: ['orderTickets', contentId], exact: true });
  queryClient.removeQueries({ queryKey: ['orderProducts', contentId], exact: true });
  queryClient.removeQueries({ queryKey: ['streamingInfo', contentId], exact: true });
  queryClient.removeQueries({ queryKey: ['orderStatus', contentId], exact: true });
  queryClient.removeQueries({ queryKey: ['orderPayment', contentId], exact: true });
  if (orderDetails) {
    queryClient.removeQueries({
      queryKey: ['orderProducers', orderDetails.eventGroupCode, orderDetails.producerId],
      exact: true,
    });
    queryClient.removeQueries({ queryKey: ['eventProperties', orderDetails.eventId], exact: true });
  }
};
