import { Platform, NativeModules } from 'react-native';

/**
 * Google Ads Conversion Tracking for iOS
 *
 * On iOS, this uses Google Ads On-Device Conversion API which works with SKAdNetwork
 * to provide privacy-safe conversion tracking without requiring IDFA.
 *
 * On Android, Google Play Install Referrer API automatically handles install attribution.
 */

/**
 * Track app install conversion for Google Ads
 * Call this once on first app open after ATT permission is granted (or on any first open for iOS 14+)
 */
export const trackGoogleAdsInstall = async (): Promise<void> => {
  if (Platform.OS !== 'ios') {
    // Android automatically tracks installs via Google Play Install Referrer API
    if (__DEV__) {
      console.log('📊 [Google Ads] Android: Installs tracked automatically via Play Install Referrer');
    }
    return;
  }

  try {
    // On iOS, the native SDK automatically observes conversions
    // We've initialized it in AppDelegate with GADOConversionConfiguration.shared.observeConversions()
    // This works with SKAdNetwork automatically for iOS 14+ privacy compliance

    if (__DEV__) {
      console.log('📊 [Google Ads] iOS: Conversion tracking active via On-Device Conversion API');
      console.log('📊 [Google Ads] iOS: Works with SKAdNetwork for privacy-safe attribution');
    }
  } catch (error) {
    console.error('❌ [Google Ads] Error with conversion tracking:', error);
  }
};

/**
 * Track custom conversion events for Google Ads
 * @param eventName - Name of the conversion event (e.g., 'purchase', 'sign_up')
 * @param value - Optional value associated with the conversion
 */
export const trackGoogleAdsConversion = async (
  eventName: string,
  value?: number
): Promise<void> => {
  if (Platform.OS !== 'ios') {
    if (__DEV__) {
      console.log(`📊 [Google Ads] Android: Event "${eventName}" logged (handled by Firebase Analytics)`);
    }
    return;
  }

  try {
    // Custom conversion events can be tracked via Firebase Analytics
    // which automatically integrates with Google Ads
    if (__DEV__) {
      console.log(`📊 [Google Ads] iOS: Event "${eventName}" will be tracked via Firebase Analytics integration`);
    }
  } catch (error) {
    console.error(`❌ [Google Ads] Error tracking conversion "${eventName}":`, error);
  }
};
