import { useEffect, useRef } from 'react';
import { useOrdersStore } from '@store';
import { useUserStore } from '../../../store/useUserStore';
import MetaEvents from '../../../utils/MetaEventsLogger';
import { logEvent } from '../../../helpers/analyticsHelper';
import { ORDER_STATUS } from '../../../constants/orderDetails';

interface UsePurchaseTrackingParams {
  contentId: string;
  isFromCheckout?: boolean;
}

/**
 * Hook to track purchase events when navigating to order details from checkout.
 * Fires events to Firebase Analytics, Meta/Facebook, and any custom dynamic pixels
 * configured per event/producer.
 *
 * Website tracking reference (OrderHistory_v3.aspx):
 * - Google Analytics: transaction_id, event_id, currency, value, items, user_id, recurring
 * - TikTok: value, currency, contents, content_ids, event_id
 * - Meta/Facebook: value, currency, content_ids, content_type, content_name
 * - Custom pixels: Fetched from /_api/playDetails/getPixels per event
 */
export const usePurchaseTracking = ({ contentId, isFromCheckout }: UsePurchaseTrackingParams) => {
  const orderDetails = useOrdersStore((state) => state.orderDetails);
  const orderTickets = useOrdersStore((state) => state.orderTickets);
  const orderPayment = useOrdersStore((state) => state.orderPayment);
  const user = useUserStore((state) => state.user);
  const hasPurchaseBeenTrackedRef = useRef(false);

  // Track purchase event when order is complete and coming from checkout
  useEffect(() => {
    const trackPurchase = async () => {
      const isCompleted = orderDetails?.status === ORDER_STATUS.COMPLETED;
      const hasOrderData = orderDetails && orderTickets && orderTickets.length > 0;

      if (!isFromCheckout || !isCompleted || !hasOrderData || hasPurchaseBeenTrackedRef.current) {
        return;
      }

      hasPurchaseBeenTrackedRef.current = true;

      // Parse total amount from formatted string (e.g., "€25.00" -> 25.00)
      const totalAmountStr = orderPayment?.totalAmount ?? '€0.00';
      const totalValue = parseFloat(totalAmountStr.replace(/[^0-9.]/g, '')) || 0;
      const currency = 'EUR';

      // Build items array matching website payload.items structure
      const items = orderTickets.map((ticket) => ({
        item_id: ticket.id?.toString() ?? '',
        item_name: orderDetails.eventName ?? '',
        item_category: ticket.section ?? 'ticket',
        item_variant: ticket.zone ?? '',
        price: ticket.priceRaw ?? 0,
        quantity: 1,
      }));

      // 1. Firebase Analytics (matches website GoogleAnalytics.trackEvent)
      logEvent('purchase', {
        transaction_id: orderDetails.id?.toString(),
        event_id: orderDetails.eventId?.toString(),
        currency,
        value: totalValue,
        items,
        user_id: user?.id ?? '',
        recurring: false,
      });

      // 2. Meta/Facebook (matches website MetaAnalytics.trackEvent)
      MetaEvents.logPurchase(totalValue, currency, {
        content_ids: [orderDetails.playId?.toString()],
        content_type: items[0]?.item_category ?? 'ticket',
        content_name: orderDetails.eventName,
      });

      if (__DEV__) {
        console.log('🔵 [usePurchaseTracking] Purchase tracked successfully', {
          orderId: orderDetails.id,
          playId: orderDetails.playId,
          value: totalValue,
          currency,
        });
      }
    };

    trackPurchase();
  }, [isFromCheckout, orderDetails, orderTickets, orderPayment, user]);

  // Reset tracking ref when contentId changes
  useEffect(() => {
    hasPurchaseBeenTrackedRef.current = false;
  }, [contentId]);
};
