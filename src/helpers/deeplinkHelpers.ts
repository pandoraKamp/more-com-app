import { useUserStore } from '@store';
import { Ref } from 'react';
import { Linking } from 'react-native';

// Function to handle navigation based on notification data
export const handleNotificationNavigation = (
  navigationRef: Ref<any>,
  remoteMessage: any,
  isReady: boolean = false
) => {
  if (!remoteMessage?.data) return;

  const { deeplink } = remoteMessage.data;

  // Navigate immediately if we know navigation is ready
  const navigate = () => {
    try {
      if (deeplink) {
        if (deeplink.includes('order-details')) {
          const setShowInAppReview = useUserStore.getState().setShowInAppReview;
          // Enable the in-app review prompt for order details if the remote config flag is enabled
          setShowInAppReview(true);
        }
        console.log('Opening deep link:', deeplink);
        // Use setTimeout with 0 to ensure navigation happens after the current call stack
        setTimeout(() => {
          Linking.openURL(deeplink);
        }, 0);
        return;
      }
    } catch (error) {
      console.error('Navigation error:', error);
    }
  };

  // If already ready, navigate immediately. Otherwise, wait for navigation to be ready.
  if (isReady) {
    navigate();
  } else {
    const navigateWhenReady = () => {
      if (!navigationRef.current?.isReady()) {
        setTimeout(navigateWhenReady, 100);
        return;
      }
      navigate();
    };
    navigateWhenReady();
  }
};
