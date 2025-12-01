import { Ref } from 'react';
import { Linking } from 'react-native';

// Function to handle navigation based on notification data
export const handleNotificationNavigation = (navigationRef: Ref<any>, remoteMessage: any) => {
  if (!remoteMessage?.data) return;

  const { deeplink } = remoteMessage.data;

  // Wait for navigation to be ready
  const navigateWhenReady = () => {
    if (!navigationRef.current?.isReady()) {
      setTimeout(navigateWhenReady, 100);
      return;
    }

    try {
      // Option 1: Use deep link if provided
      if (deeplink) {
        console.log('Opening deep link:', deeplink);
        Linking.openURL(deeplink);
        return;
      }
    } catch (error) {
      console.error('Navigation error:', error);
    }
  };

  navigateWhenReady();
};
