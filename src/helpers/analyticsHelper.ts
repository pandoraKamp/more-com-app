import {
  getAnalytics,
  logEvent as firebaseLogEvent,
  setConsent,
  setUserId as firebaseSetUserId,
  logScreenView as firebaseLogScreenView,
} from '@react-native-firebase/analytics';
import { shouldLogBannerView } from './bannerViewDedupe';

/**
 * Update Google Analytics consent signals
 * This is required for Google to properly measure analytics while respecting user privacy
 * Call this:
 * 1. At app start with default values (false)
 * 2. After user responds to ATT/consent dialog
 */
export const updateAnalyticsConsent = async (granted: boolean): Promise<void> => {
  try {
    await setConsent(getAnalytics(), {
      analytics_storage: granted,
      ad_storage: granted,
      ad_user_data: granted,
      ad_personalization: granted,
    });

    if (__DEV__) {
      console.log(`[Firebase Analytics] Consent updated: ${granted ? 'granted' : 'denied'}`);
    }
  } catch (error) {
    if (__DEV__) {
      console.error('[Firebase Analytics] Error updating consent:', error);
    }
  }
};

const MAX_PARAM_VALUE_LENGTH = 100;

const truncate = (value: string, maxLength: number = MAX_PARAM_VALUE_LENGTH): string => {
  if (value.length <= maxLength) return value;
  return value.substring(0, maxLength - 3) + '...';
};

const sanitizeValue = (value: any): string => {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'string') return truncate(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  try {
    return truncate(JSON.stringify(value));
  } catch {
    return 'parse_error';
  }
};

export const formatApiErrorParams = (error: any, requestData?: any) => {
  const params: Record<string, string> = {
    error_message: sanitizeValue(error?.message),
    error_code: sanitizeValue(error?.response?.status || error?.code || 'unknown'),
  };

  if (error?.response?.data) {
    params.response_data = sanitizeValue(error.response.data);
  }

  if (requestData) {
    params.request_data = sanitizeValue(requestData);
  }

  return params;
};

/**
 * Log an event to Firebase Analytics
 * In development mode, logs to console instead of sending to Firebase
 */
export const logEvent = async (eventName: string, params?: { [key: string]: any }) => {
  try {
    if (__DEV__) {
      console.log(`[Firebase Analytics] Event logged: ${eventName}`, params || {});
    } else {
      await firebaseLogEvent(getAnalytics(), eventName, params);
    }
  } catch (error) {
    if (__DEV__) {
      console.error(`[Firebase Analytics] Error logging event ${eventName}:`, error);
    }
  }
};

/**
 * Set (or clear with null) the GA4 user ID, so events are tied to the user without sending the ID as a param.
 */
export const setAnalyticsUserId = async (userId: string | null) => {
  try {
    if (__DEV__) {
      console.log(`[Firebase Analytics] User ID set: ${userId}`);
    } else {
      await firebaseSetUserId(getAnalytics(), userId);
    }
  } catch (error) {
    if (__DEV__) {
      console.error('[Firebase Analytics] Error setting user ID:', error);
    }
  }
};

/**
 * Log a GA4 screen_view for a React Navigation route (e.g. Home, Search).
 * screen_name / screen_class are built-in GA4 dimensions, no registration needed.
 */
export const logAnalyticsScreenView = async (screenName: string, extraParams?: { [key: string]: string }) => {
  try {
    // Extra params (e.g. screen_title on ExploreScreen) need a GA4 custom dimension to be usable in reports
    const params: { [key: string]: string } = {};
    Object.entries(extraParams ?? {}).forEach(([key, value]) => {
      params[key] = truncate(value);
    });
    if (__DEV__) {
      console.log(`[Firebase Analytics] Screen view: ${screenName}`, params);
    } else {
      await firebaseLogScreenView(getAnalytics(), { screen_name: screenName, screen_class: screenName, ...params });
    }
  } catch (error) {
    if (__DEV__) {
      console.error(`[Firebase Analytics] Error logging screen view ${screenName}:`, error);
    }
  }
};

/**
 * Log a push notification tap. campaign_title is kept for continuity with existing reports;
 * deeplink is stable per campaign (titles can be localized or personalized).
 */
export const logPushNotificationOpen = (remoteMessage: any) => {
  const data = remoteMessage?.data ?? {};
  logEvent('push_notification_open', {
    campaign_title: remoteMessage?.notification?.title || data.title || 'unknown',
    ...(data.campaign_id ? { campaign_id: String(data.campaign_id) } : {}),
    ...(data.deeplink ? { deeplink: String(data.deeplink).substring(0, MAX_PARAM_VALUE_LENGTH) } : {}),
  });
};

/**
 * Log a tap on a CMS-driven tile. One fixed event name per tile type, with the tile in params,
 * so new or renamed tiles don't create new event names.
 * tile_title is shared by both events (GA4 custom dimension), so one filter covers both sections.
 */
export const logTilePress = (eventName: 'search_tile_press' | 'hashtag_tile_press', title?: string) => {
  logEvent(eventName, {
    tile_title: title?.substring(0, MAX_PARAM_VALUE_LENGTH) || 'unknown',
  });
};

/**
 * Log banner view event when banner becomes visible in viewport
 * @param bannerName - The section/banner identifier (e.g., 'carousel', 'popular', 'featured')
 * @param bannerPosition - The position/index of the banner within its section
 */
export const logBannerView = async (bannerName: string, sectionName: string, bannerPosition: number) => {
  // Once per banner per section per session (see bannerViewDedupe)
  if (!shouldLogBannerView(sectionName, bannerName)) return;
  await logEvent('banner_view', {
    banner_name: bannerName,
    section_name: sectionName,
    banner_position: bannerPosition + 1,
  });
};

/**
 * Log banner click event when user taps on a banner
 * @param bannerName - The section/banner identifier (e.g., 'carousel', 'popular', 'featured')
 * @param destinationUrl - The URL the banner navigates to
 * @param extraParams - Banner-specific params added to the event (e.g. the Allwyn banner's `emotion`)
 */
export const logBannerClick = async (
  bannerName: string,
  sectionName: string,
  destinationUrl: string,
  extraParams?: Record<string, string>,
) => {
  await logEvent('banner_click', {
    ...extraParams,
    banner_name: bannerName,
    section_name: sectionName,
    destination_url: destinationUrl,
  });
};
