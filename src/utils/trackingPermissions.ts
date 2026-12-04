import { Platform, Alert } from 'react-native';
import { useUserStore } from '@store';
import { updateAnalyticsConsent } from '../helpers/analyticsHelper';

/**
 * Enable Facebook SDK tracking features programmatically
 * This is called after the user grants tracking permission
 */
const enableFacebookTracking = async (): Promise<void> => {
  try {
    const { Settings } = require('react-native-fbsdk-next');

    // Enable advertiser ID collection
    Settings.setAdvertiserIDCollectionEnabled(true);

    // Enable auto log app events
    Settings.setAutoLogAppEventsEnabled(true);

    console.log('✅ [Tracking] Facebook SDK tracking enabled');
  } catch (error) {
    console.warn('⚠️ [Tracking] Failed to enable Facebook tracking:', error);
  }
};

/**
 * Request tracking permission on Android
 * Shows a dialog to ask user for consent
 *
 * @param onResponse - Callback to save user preference
 * @returns Promise<'authorized' | 'denied'>
 */
const requestAndroidTrackingPermission = async (onResponse?: () => void): Promise<string> => {
  return new Promise((resolve) => {
    Alert.alert(
      'Allow Tracking',
      'We would like to use your data to provide you with personalized ads and improve your experience.',
      [
        {
          text: 'Ask App Not to Track',
          onPress: async () => {
            console.log('📊 [Android Tracking] User denied tracking permission');
            useUserStore.getState().setTrackingConsent('denied');
            await updateAnalyticsConsent(false);
            onResponse?.();
            resolve('denied');
          },
          style: 'cancel',
        },
        {
          text: 'Allow',
          onPress: async () => {
            console.log('📊 [Android Tracking] User authorized tracking permission');
            useUserStore.getState().setTrackingConsent('granted');
            await updateAnalyticsConsent(true);
            await enableFacebookTracking();
            onResponse?.();
            resolve('authorized');
          },
        },
      ],
      { cancelable: false }
    );
  });
};

/**
 * Request App Tracking Transparency (ATT) permission on iOS 14.5+
 * or tracking consent on Android
 * This is required for Facebook SDK to properly track ad performance
*
* @param onResponse - Callback to save user preference after they respond
* @returns Promise<'authorized' | 'denied' | 'restricted' | 'unavailable'>
*/
export const requestTrackingPermission = async (onResponse?: () => void): Promise<string> => {
  if (Platform.OS === 'android') {
    try {
      const status = await requestAndroidTrackingPermission(onResponse);
      return status;
    } catch (error) {
      console.warn('⚠️ [Android Tracking] Failed to request tracking permission:', error);
      return 'unavailable';
    }
  }

  if (Platform.OS === 'ios') {
    try {
      // Dynamically require to avoid Android build issues
      const trackingModule = require('react-native-tracking-transparency');

      // Check if the module and method are available
      if (!trackingModule || typeof trackingModule.requestTrackingPermission !== 'function') {
        console.warn('⚠️ [ATT] Tracking transparency module not properly linked');
        return 'unavailable';
      }

      // First check current status to see if user already responded
      const currentStatus = await trackingModule.getTrackingStatus();
      console.log('📊 [ATT] Current tracking status:', currentStatus);

      // Handle restricted status (user has disabled tracking globally in iOS Settings)
      if (currentStatus === 'restricted') {
        await updateAnalyticsConsent(false);
        onResponse?.();
        return currentStatus;
      }

      // If user already responded (not 'not-determined'), don't show dialog again
      // but still mark as responded and enable tracking if authorized
      if (currentStatus !== 'not-determined' && currentStatus !== 'unavailable') {
        console.log('📊 [ATT] User already responded to tracking permission');

        const isAuthorized = currentStatus === 'authorized';
        await updateAnalyticsConsent(isAuthorized);

        // Enable Facebook tracking if authorized
        if (isAuthorized) {
          await enableFacebookTracking();
        }

        // Mark as responded
        onResponse?.();
        return currentStatus;
      }

      // User hasn't been asked yet, show the dialog
      console.log('📊 [ATT] Attempting to show ATT prompt...');
      const status = await trackingModule.requestTrackingPermission();

      console.log('📊 [ATT] Tracking permission result:', status);

      // Log detailed explanation based on result
      if (status === 'restricted') {
        console.warn('⚠️ [ATT] Result is RESTRICTED. User has "Allow Apps to Request to Track" disabled in iOS Settings.');
        console.warn('⚠️ [ATT] To fix: Settings → Privacy & Security → Tracking → Enable "Allow Apps to Request to Track"');
      } else if (status === 'denied') {
        console.log('📊 [ATT] User tapped "Ask App Not to Track"');
      } else if (status === 'authorized') {
        console.log('📊 [ATT] User tapped "Allow"');
      } else if (status === 'unavailable') {
        console.warn('⚠️ [ATT] ATT is unavailable on this device (iOS < 14.5 or other restriction)');
      }

      // Update Google Analytics consent signals
      const isAuthorized = status === 'authorized';
      await updateAnalyticsConsent(isAuthorized);

      // Enable Facebook tracking if authorized
      if (isAuthorized) {
        await enableFacebookTracking();
      }

      // Call the callback after user responds
      onResponse?.();

      return status;
    } catch (error) {
      console.warn('⚠️ [ATT] Failed to request tracking permission:', error);
      return 'unavailable';
    }
  }

  return 'unavailable';
};

/**
 * Re-apply the user's tracking choice as Google Analytics consent. Call on every app start.
 * Consent signals don't survive a restart reliably and the app used to reset them to denied on each launch,
 * so users who tapped "Allow" were sent as consent-denied from their second session on.
 * - iOS: the ATT status is the source of truth (it also reflects changes made later in iOS Settings).
 * - Android: the answer saved from the in-app prompt.
 * Anything else (not answered yet, restricted, unavailable) stays denied.
 */
export const restoreTrackingConsent = async (): Promise<boolean> => {
  let granted = false;
  if (Platform.OS === 'ios') {
    granted = (await getTrackingStatus()) === 'authorized';
  } else {
    granted = useUserStore.getState().trackingConsent === 'granted';
  }

  await updateAnalyticsConsent(granted);
  if (granted) {
    await enableFacebookTracking();
  }
  return granted;
};

/**
 * Get current App Tracking Transparency permission status without requesting
 *
 * @returns Promise<'authorized' | 'denied' | 'restricted' | 'not-determined' | 'unavailable'>
 */
export const getTrackingStatus = async (): Promise<string> => {
  if (Platform.OS !== 'ios') {
    return 'unavailable';
  }

  try {
    const trackingModule = require('react-native-tracking-transparency');

    if (!trackingModule || typeof trackingModule.getTrackingStatus !== 'function') {
      console.warn('⚠️ [ATT] Tracking transparency module not properly linked');
      return 'unavailable';
    }

    const status = await trackingModule.getTrackingStatus();
    return status;
  } catch (error) {
    console.warn('⚠️ [ATT] Failed to get tracking status:', error);
    return 'unavailable';
  }
};
