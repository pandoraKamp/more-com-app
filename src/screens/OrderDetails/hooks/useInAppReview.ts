import { useEffect, useRef, useState } from 'react';
import { useOrdersStore } from '@store';
import { useUserStore } from '../../../store/useUserStore';
import { ORDER_STATUS } from '../../../constants/orderDetails';
import useRemoteConfig from '../../../hooks/useRemoteConfig';

/**
 * Hook to trigger the custom app feedback sheet when viewing a completed order
 * without unpaid service fee. Shows a custom UI first; native review is triggered
 * only on the Like path.
 *
 * Conditions to show:
 * - Order status is COMPLETED
 * - Order does NOT have an unpaid service fee
 * - User hasn't permanently completed the review flow before
 * - User has fewer than 2 skips (can skip once, then it's hidden forever)
 * - Remote config flag is enabled
 * - showInAppReview is set (triggered by checkout flow)
 * - Not already triggered in this session
 */
export const useInAppReview = () => {
  const orderDetails = useOrdersStore((state) => state.orderDetails);
  const hasRequestedAppReview = useUserStore((state) => state.hasRequestedAppReview);
  const setHasRequestedAppReview = useUserStore((state) => state.setHasRequestedAppReview);
  const showInAppReview = useUserStore((state) => state.showInAppReview);
  const setShowInAppReview = useUserStore((state) => state.setShowInAppReview);
  const appReviewSkipCount = useUserStore((state) => state.appReviewSkipCount);
  const setAppReviewSkipCount = useUserStore((state) => state.setAppReviewSkipCount);
  const { isInAppReviewEnabled, getInAppReviewDelayMs, isLoading, configVersion } = useRemoteConfig();

  const hasTriggeredRef = useRef(false);
  const [showFeedbackSheet, setShowFeedbackSheet] = useState(false);

  useEffect(() => {
    const isCompleted = orderDetails?.status === ORDER_STATUS.COMPLETED;
    const hasUnpaidServiceFee = orderDetails?.isUnpaidServiceFee;

    if (
      isCompleted &&
      !hasUnpaidServiceFee &&
      !hasRequestedAppReview &&
      appReviewSkipCount < 2 &&
      isInAppReviewEnabled() &&
      showInAppReview &&
      !isLoading &&
      !hasTriggeredRef.current
    ) {
      const timer = setTimeout(() => {
        hasTriggeredRef.current = true;
        setShowFeedbackSheet(true);
      }, getInAppReviewDelayMs());

      return () => clearTimeout(timer);
    }
  }, [orderDetails, hasRequestedAppReview, appReviewSkipCount, showInAppReview, isInAppReviewEnabled, getInAppReviewDelayMs, isLoading, configVersion]);

  const onFeedbackDone = () => {
    setShowFeedbackSheet(false);
    setHasRequestedAppReview(true);
    setShowInAppReview(false);
  };

  const onFeedbackSkip = () => {
    setShowFeedbackSheet(false);
    setAppReviewSkipCount(appReviewSkipCount + 1);
    setShowInAppReview(false);
  };

  return { showFeedbackSheet, onFeedbackDone, onFeedbackSkip };
};
