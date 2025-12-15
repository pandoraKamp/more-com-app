import { Platform } from 'react-native';

/**
 * Request App Tracking Transparency (ATT) permission on iOS 14.5+
 * This is required for Facebook SDK to properly track ad performance
*
* @returns Promise<'authorized' | 'denied' | 'restricted' | 'unavailable'>
*/
export const requestTrackingPermission = async (): Promise<string> => {
  if (Platform.OS !== 'ios') {
    return 'unavailable';
  }

  try {
    // Dynamically require to avoid Android build issues
    const trackingModule = require('react-native-tracking-transparency');

    // Check if the module and method are available
    if (!trackingModule || typeof trackingModule.requestTrackingPermission !== 'function') {
      console.warn('⚠️ [ATT] Tracking transparency module not properly linked');
      return 'unavailable';
    }

    const status = await trackingModule.requestTrackingPermission();

    console.log('📊 [ATT] Tracking permission status:', status);
    return status;
  } catch (error) {
    console.warn('⚠️ [ATT] Failed to request tracking permission:', error);
    return 'unavailable';
  }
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
