import { getCrashlytics, log, setAttribute, setUserId as setCrashlyticsUserId, setCrashlyticsCollectionEnabled } from '@react-native-firebase/crashlytics';
import { getAnalytics, setAnalyticsCollectionEnabled } from '@react-native-firebase/analytics';
import * as Clarity from '@microsoft/react-native-clarity';
import { MMKV } from 'react-native-mmkv';
import Config from 'react-native-config';
import { Platform } from 'react-native';

import { initializeCampaignTracking, logEventWithAttribution } from '@utils/CampaignAttribution';
import { trackGoogleAdsInstall } from '@utils/GoogleAdsTracking';
import TikTokEvents from '@utils/TikTokEventsLogger';
import { getVersion } from 'react-native-device-info';

// MMKV storage for Meta SDK
const metaStorage = new MMKV({
  id: 'meta-sdk-storage',
});

// MMKV storage for Firebase Analytics
const analyticsStorage = new MMKV({
  id: 'firebase-analytics-storage',
});

/**
 * Initialize Firebase Crashlytics with enhanced performance monitoring
 * Disables collection in development mode to avoid polluting production dashboard
 * Sets user information and device attributes for better issue segmentation
 *
 * @returns Correlation data (deviceId and sessionId) to pass to Clarity initialization
 */
export const initializeCrashlytics = async (userName?: string): Promise<{ deviceId: string; sessionId: string } | null> => {
  try {
    const crashlyticsInstance = getCrashlytics();

    // Disable Crashlytics in debug builds to avoid polluting production dashboard
    if (__DEV__) {
      await setCrashlyticsCollectionEnabled(crashlyticsInstance, false);
      return null;
    }

    // Enable Crashlytics collection in production builds
    // Once set to true, all reports are automatically sent
    await setCrashlyticsCollectionEnabled(crashlyticsInstance, true);

    // Import enhanced monitoring utilities
    const { setDeviceAttributes, startANRDetection, trackSessionQuality, startClarityMemoryGuard } = require('./performanceMonitoring');
    const { initializeSessionCorrelation } = require('./sessionCorrelation');

    // Initialize session correlation (links Crashlytics with Clarity)
    // Returns deviceId and sessionId to pass to Clarity
    const correlationData = await initializeSessionCorrelation();

    // Set comprehensive device attributes for better segmentation
    await setDeviceAttributes();

    // Track session quality metrics
    await trackSessionQuality();

    // Start ANR detection (monitors main thread health)
    startANRDetection();

    // Start Clarity memory guard — pauses recording when heap is under pressure
    // to prevent Clarity's background threads from triggering OOM crashes
    startClarityMemoryGuard();

    // Log app startup
    log(crashlyticsInstance, 'App started successfully');
    setAttribute(crashlyticsInstance, 'app_version', getVersion()); // Use actual version
    setAttribute(crashlyticsInstance, 'environment', 'production');
    setAttribute(crashlyticsInstance, 'platform', Platform.OS);

    // Set user identifier if logged in
    if (userName) {
      setCrashlyticsUserId(crashlyticsInstance, userName);
      log(crashlyticsInstance, `User logged in: ${userName}`);
    }

    // Return correlation data for Clarity initialization
    return correlationData;
  } catch (error) {
    return null;
  }
};

/**
 * Initialize Firebase Analytics
 * Enables analytics collection and logs initial events with campaign attribution
 * Returns a cleanup function to remove campaign subscription
 */
export const initializeAnalytics = async () => {
  try {
    const analyticsInstance = getAnalytics();

    // Set consent BEFORE any analytics calls: the user's saved choice (iOS ATT status / Android prompt answer),
    // or denied if they haven't answered yet. Previously this always reset to denied, so users who had tapped
    // "Allow" were sent as consent-denied from their second session on (no app instance id, not in DebugView).
    const { restoreTrackingConsent } = require('../utils/trackingPermissions');
    await restoreTrackingConsent();

    // Enable Analytics collection
    await setAnalyticsCollectionEnabled(analyticsInstance, true);

    // Initialize campaign tracking (must be done before logging events)
    const campaignSubscription = await initializeCampaignTracking();

    // Note: Firebase automatically tracks first_open and app_open
    // We log custom events that won't conflict with reserved names

    // Check if this is first open and log custom event with campaign attribution
    const hasOpened = analyticsStorage.getBoolean('first_open_analytics_done');
    if (!hasOpened) {
      // Log custom first launch event (first_open is auto-tracked by Firebase)
      await logEventWithAttribution('app_first_launch');
      analyticsStorage.set('first_open_analytics_done', true);

      // Track Google Ads install conversion on first open
      await trackGoogleAdsInstall();

      if (__DEV__) {
        console.log('📊 [Firebase Analytics] Event logged: app_first_launch (with campaign attribution)');
      }
    }

    // Log custom app launch event with campaign attribution
    // (Firebase auto-tracks app_open, but we want to add campaign data)
    await logEventWithAttribution('app_launch');

    if (__DEV__) {
      console.log('📊 [Firebase Analytics] Event logged: app_launch (with campaign attribution)');
    }

    // GA4 user ID is set from the user's id in useInitialize (setAnalyticsUserId), not here

    // Return cleanup function for campaign subscription
    return () => {
      campaignSubscription?.remove();
    };
  } catch (error) {
  }
};

/**
 * Initialize Facebook SDK (Meta SDK)
 *
 * ANDROID: Uses native SDK only (react-native-fbsdk-next is disabled via react-native.config.js)
 *          All event logging is done directly in MainApplication.kt
 *          This prevents TurboModule initialization timing issues
 *
 * iOS: Uses react-native-fbsdk-next normally
 */
export const initializeFacebookSDK = () => {
  try {
    // On Android, the native SDK is already initialized and activated in MainApplication.kt
    // We don't need to do anything from JavaScript to avoid TurboModule timing issues
    if (Platform.OS === 'android') {
      if (__DEV__) {
        console.log('🔵 [Meta SDK] Android: Using native SDK (JS bridge disabled)');
      }

      // Track first open in MMKV for analytics purposes
      const hasOpened = metaStorage.getBoolean('first_open_done');
      if (!hasOpened) {
        metaStorage.set('first_open_done', true);
        if (__DEV__) {
          console.log('🔵 [Meta SDK] First open tracked');
        }
      }

      return; // Exit early on Android
    }

    const loadAndLogEvents = async () => {
      try {
        // Use require instead of dynamic import for React Native compatibility
        const { AppEventsLogger, Settings } = require('react-native-fbsdk-next');

        // Initialize the SDK first (CRITICAL for iOS tracking)
        Settings.initializeSDK();

        if (__DEV__) {
          console.log('🔵 [Meta SDK] iOS: SDK initialized successfully');
        }

        // Note: activateApp is called automatically by the native SDK when isAutoLogAppEventsEnabled = true
        // We set this in AppDelegate.swift, so no need to call it from JS

        // Log first_open event only on first app launch
        const hasOpened = metaStorage.getBoolean('first_open_done');
        if (!hasOpened) {
          AppEventsLogger.logEvent('first_open');
          metaStorage.set('first_open_done', true);

          if (__DEV__) {
            console.log('🔵 [Meta SDK] Event logged: first_open');
          }
        }

        if (__DEV__) {
          console.log('🔵 [Meta SDK] Configuration complete ✓');
        }
      } catch (error) {
      }
    };

    loadAndLogEvents();
  } catch (error) {
    if (__DEV__) {
      console.error('🔴 [Meta SDK] Error:', error);
    }
  }
};

/**
 * Initialize Microsoft Clarity with enhanced session tracking
 * Only initializes in production mode when project ID is available
 * Sets custom user ID and device tags for better session analysis
 *
 * @param correlationData - Object containing deviceId and sessionId from session correlation
 * @param userName - Optional username for authenticated users
 * @param forceEnableInDev - Force initialization in development mode (for testing)
 */
export const initializeClarity = async (
  correlationData?: { deviceId: string; sessionId: string } | null,
  userName?: string,
  forceEnableInDev: boolean = false
) => {
  const projectId = Config.CLARITY_APP_ID;

  // Check if we should initialize (production OR dev mode testing enabled)
  const shouldInitialize = (!__DEV__ || forceEnableInDev) && projectId;

  if (shouldInitialize) {
    try {
      const clarityConfig = {
        logLevel: Clarity.LogLevel.Verbose,
        // Note: disableOnLowEndDevices removed - now configured in Clarity dashboard
      };

      // Register callback BEFORE initializing (so it catches the session start)
      Clarity.startNewSession(async (claritySessionId) => {

        // Link Clarity session with Crashlytics for correlation
        const { linkClaritySession } = require('./sessionCorrelation');
        linkClaritySession(claritySessionId, projectId); // Pass project ID for URL construction

        // Import device tagging utility
        const { setDeviceAttributes } = require('./performanceMonitoring');

        // Set initial session tags
        Clarity.setCustomTag('app_version', '1.1.4');
        Clarity.setCustomTag('platform', Platform.OS);
        Clarity.setCustomTag('session_start', new Date().toISOString());

        // Set device attributes (also sets Clarity tags)
        await setDeviceAttributes();
      });

      // Initialize Clarity AFTER registering the callback
      Clarity.initialize(projectId, clarityConfig);

      // CRITICAL: Set user ID and session tags IMMEDIATELY after initialization
      // This ensures they're attached to the session from the very beginning
      if (correlationData) {
        const { deviceId, sessionId } = correlationData;

        // Set user ID (MUST be set before session starts recording)
        Clarity.setCustomUserId(deviceId);
        log(getCrashlytics(), `✅ Clarity User ID set: ${deviceId}`);

        // Set session correlation tags
        Clarity.setCustomTag('session_id', sessionId);
        Clarity.setCustomTag('user_id', deviceId);
        Clarity.setCustomTag('session_start_time', new Date().toISOString());

      } else if (userName) {
        // Fallback: Use userName if correlation data not available
        Clarity.setCustomUserId(userName);
      }

    } catch (error) {
      log(getCrashlytics(), `❌ Error initializing Clarity: ${error}`);
    }
  } else if (__DEV__) {
    console.log('Clarity tracking disabled in development mode');
  } else {
    console.warn('Clarity App ID not found in environment variables');
  }
};

/**
 * Initialize TikTok Business SDK for pixel tracking
 * Uses react-native-tiktok-business for native SDK integration
 *
 * @param userName - Optional username for user identification
 */
export const initializeTikTokSDK = async (userName?: string): Promise<boolean> => {
  const tiktokAppId = Config.TIKTOK_APP_ID;

  if (!tiktokAppId) {
    if (__DEV__) {
      console.log('🟡 [TikTok SDK] TIKTOK_APP_ID not found in environment variables - SDK not initialized');
    }
    return false;
  }

  try {
    // Get the app bundle ID / package name
    const appId = Platform.OS === 'ios' ? 'com.more.morecom' : 'com.more.morecom';

    // Initialize TikTok SDK
    const success = await TikTokEvents.initialize(appId, tiktokAppId, __DEV__);

    if (!success) {
      return false;
    }

    // Request tracking authorization on iOS (after ATT)
    if (Platform.OS === 'ios') {
      await TikTokEvents.requestTrackingAuthorization();
    }

    // Identify user if available
    if (userName) {
      await TikTokEvents.identify(userName);
      if (__DEV__) {
        console.log(`🔵 [TikTok SDK] User identified: ${userName}`);
      }
    }

    return true;
  } catch (error) {
    return false;
  }
};
