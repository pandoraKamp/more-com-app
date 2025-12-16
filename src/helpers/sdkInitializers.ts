import crashlytics from '@react-native-firebase/crashlytics';
import analytics from '@react-native-firebase/analytics';
import * as Clarity from '@microsoft/react-native-clarity';
import { MMKV } from 'react-native-mmkv';
import Config from 'react-native-config';
import { Platform } from 'react-native';

import { initializeCampaignTracking, logEventWithAttribution } from '@utils/CampaignAttribution';

// MMKV storage for Meta SDK
const metaStorage = new MMKV({
  id: 'meta-sdk-storage',
});

// MMKV storage for Firebase Analytics
const analyticsStorage = new MMKV({
  id: 'firebase-analytics-storage',
});

/**
 * Initialize Firebase Crashlytics
 * Disables collection in development mode to avoid polluting production dashboard
 * Sets user information if available
 */
export const initializeCrashlytics = async (userName?: string) => {
  try {
    // Disable Crashlytics in debug builds to avoid polluting production dashboard
    if (__DEV__) {
      await crashlytics().setCrashlyticsCollectionEnabled(false);
      console.log('🚫 Crashlytics collection disabled in development mode');
      return;
    }

    // Enable Crashlytics collection only in production builds
    // Once set to true, all reports are automatically sent
    const isEnabled = crashlytics().isCrashlyticsCollectionEnabled;

    if (!isEnabled) {
      await crashlytics().setCrashlyticsCollectionEnabled(true);
      console.log('✅ Crashlytics collection enabled - reports will be sent automatically');
    } else {
      console.log('✅ Crashlytics already enabled - reports are sent automatically');
    }

    // Log some test data to verify Crashlytics is working
    crashlytics().log('App started successfully');
    crashlytics().setAttribute('app_version', '1.1');
    crashlytics().setAttribute('environment', 'production');

    // Set user identifier if logged in
    if (userName) {
      crashlytics().setUserId(userName);
      crashlytics().log(`User logged in: ${userName}`);
    }

    console.log('✅ Crashlytics initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing Crashlytics:', error);
  }
};

/**
 * Initialize Firebase Analytics
 * Enables analytics collection and logs initial events with campaign attribution
 * Returns a cleanup function to remove campaign subscription
 */
export const initializeAnalytics = async (userName?: string) => {
  try {
    // Enable Analytics collection
    await analytics().setAnalyticsCollectionEnabled(true);
    console.log('✅ Firebase Analytics collection enabled');

    // Initialize campaign tracking (must be done before logging events)
    const campaignSubscription = await initializeCampaignTracking();

    // Note: Firebase automatically tracks first_open and app_open
    // We log custom events that won't conflict with reserved names

    // Check if this is first open and log custom event with campaign attribution
    const hasOpened = analyticsStorage.getBoolean('first_open_analytics_done');
    if (!hasOpened) {
      // Log custom first launch event (first_open is auto-tracked by Firebase)
      if (__DEV__) {
        console.log('📊 [Firebase Analytics] Event logged: app_first_launch (with campaign attribution)');
      } else {
        await logEventWithAttribution('app_first_launch');
      }
      analyticsStorage.set('first_open_analytics_done', true);
    }

    // Log custom app launch event with campaign attribution
    // (Firebase auto-tracks app_open, but we want to add campaign data)
    if (__DEV__) {
      console.log('📊 [Firebase Analytics] Event logged: app_launch (with campaign attribution)');
    } else {
      await logEventWithAttribution('app_launch');
    }

    // Set user properties for better segmentation
    if (userName && !__DEV__) {
      await analytics().setUserId(userName);
      console.log(`📊 [Firebase Analytics] User ID set: ${userName}`);
    }

    console.log('✅ Firebase Analytics initialized successfully');

    // Return cleanup function for campaign subscription
    return () => {
      campaignSubscription?.remove();
    };
  } catch (error) {
    console.error('❌ Error initializing Firebase Analytics:', error);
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

    // iOS: Use JS bridge normally
    if (__DEV__) {
      console.log('🔵 [Meta SDK] iOS: Starting configuration...');
    }

    const loadAndLogEvents = async () => {
      try {
        const { AppEventsLogger } = await import('react-native-fbsdk-next');

        if (__DEV__) {
          console.log('🔵 [Meta SDK] Event logged: fb_mobile_activate_app');
        } else {
          AppEventsLogger.logEvent('fb_mobile_activate_app');
        }

        const hasOpened = metaStorage.getBoolean('first_open_done');
        if (!hasOpened) {
          if (__DEV__) {
            console.log('🔵 [Meta SDK] Event logged: first_open');
          } else {
            AppEventsLogger.logEvent('first_open');
          }
          metaStorage.set('first_open_done', true);
        }

        if (__DEV__) {
          console.log('🔵 [Meta SDK] Configuration complete ✓');
        }
      } catch (error) {
        if (__DEV__) {
          console.error('🔴 [Meta SDK] Error loading Facebook SDK:', error);
        }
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
 * Initialize Microsoft Clarity
 * Only initializes in production mode when project ID is available
 * Sets custom user ID if provided
 */
export const initializeClarity = (userName?: string) => {
  const projectId = Config.CLARITY_APP_ID;

  // Only initialize Clarity if projectId is available and not in development
  if (!__DEV__ && projectId) {
    try {
      const clarityConfig = {
        logLevel: Clarity.LogLevel.Verbose,
      };
      Clarity.initialize(projectId, clarityConfig);
      Clarity.startNewSession((sessionId) => {
        if (userName) {
          Clarity.setCustomUserId(userName);
        }
      });
      console.log('✅ Clarity initialized successfully');
    } catch (error) {
      console.error('❌ Error initializing Clarity:', error);
    }
  } else if (__DEV__) {
    console.log('Clarity tracking disabled in development mode');
  } else {
    console.warn('Clarity App ID not found in environment variables');
  }
};
