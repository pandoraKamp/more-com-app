import { useUserStore } from '@store';
import { Ref } from 'react';
import { Linking } from 'react-native';
import { openLinkInApp } from '../navigation/linking';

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
        // Use setTimeout with 0 to ensure navigation happens after the current call stack
        setTimeout(() => {
          // App deeplinks (morecom://) go straight to React Navigation, skipping the slow round trip
          // through the OS; other URLs (https) still go through Linking so browser links open in the browser
          if (openLinkInApp(deeplink)) return;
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
