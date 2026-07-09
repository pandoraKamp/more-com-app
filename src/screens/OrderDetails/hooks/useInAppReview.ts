import { useEffect, useRef } from 'react';
import InAppReview from 'react-native-in-app-review';
import { useOrdersStore } from '@store';
import { useUserStore } from '../../../store/useUserStore';
import { ORDER_STATUS } from '../../../constants/orderDetails';
import useRemoteConfig from '../../../hooks/useRemoteConfig';

/**
 * Hook to trigger in-app review when viewing a completed order without unpaid service fee.
 * The review prompt is shown only once per app installation.
 *
 * Conditions:
 * - Order status is COMPLETED
 * - Order does NOT have an unpaid service fee
 * - User hasn't been prompted for review before
 */
export const useInAppReview = () => {
  const orderDetails = useOrdersStore((state) => state.orderDetails);
  const hasRequestedAppReview = useUserStore((state) => state.hasRequestedAppReview);
  const showInAppReview = useUserStore((state) => state.showInAppReview);
  const setShowInAppReview = useUserStore((state) => state.setShowInAppReview);
  const setHasRequestedAppReview = useUserStore((state) => state.setHasRequestedAppReview);
  const hasTriggeredReviewRef = useRef(false);
  const { isInAppReviewEnabled, isLoading } = useRemoteConfig();

  useEffect(() => {
    const isCompleted = orderDetails?.status === ORDER_STATUS.COMPLETED;
    const hasUnpaidServiceFee = orderDetails?.isUnpaidServiceFee;

    // Only trigger review if:
    // 1. Order is completed
    // 2. No unpaid service fee
    // 3. Haven't requested review before (persisted)
    // 4. Haven't triggered review in this session (ref)
    if (
      isCompleted &&
      !hasUnpaidServiceFee &&
      !hasRequestedAppReview &&
      !hasTriggeredReviewRef.current &&
      isInAppReviewEnabled() &&
      showInAppReview &&
      !isLoading
    ) {
      hasTriggeredReviewRef.current = true;

      if (__DEV__) {
        console.log('[useInAppReview] Conditions met - would trigger review in production', {
          isCompleted,
          hasUnpaidServiceFee,
          hasRequestedAppReview,
        });
      }

      // Check if in-app review is available on this device
      const isAvailable = InAppReview.isAvailable();

      if (__DEV__) {
        console.log('[useInAppReview] isAvailable:', isAvailable);
      }

      if (isAvailable) {
        // Request the in-app review
        InAppReview.RequestInAppReview()
          .then((hasFlowFinishedSuccessfully) => {
            // Mark as requested regardless of outcome
            // (we don't want to spam the user with review requests)
            setHasRequestedAppReview(true);
            setShowInAppReview(false);
          })
          .catch((error) => {
            // Don't permanently block if the scene wasn't ready — it can be retried next time.
            // Only suppress future attempts for unrecoverable errors.
            if (error?.code !== '25') {
              setHasRequestedAppReview(true);
              setShowInAppReview(false);
            } else {
              // Reset the session ref so the next mount can retry
              hasTriggeredReviewRef.current = false;
            }
          });
      }
    }
  }, [orderDetails, hasRequestedAppReview, setHasRequestedAppReview, isInAppReviewEnabled, isLoading]);
};
