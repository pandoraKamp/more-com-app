import { Platform } from 'react-native';
import CookieManager from '@react-native-cookies/cookies';
import Config from 'react-native-config';

/**
 * Sets up cookies for the WebView including AcceptedCookies and auth cookies
 * @param authCookie - The authentication cookie value
 * @param accessToken - The access token
 * @param clearAllFirst - Whether to clear all cookies before setting new ones
 */
export const setupCookies = async (
  authCookie: string | undefined,
  accessToken: string | undefined,
  clearAllFirst = false,
): Promise<void> => {
  try {
    // Only clear all cookies on initial setup, not on every auth change.
    // Must clear both WKHTTPCookieStore (true) and NSHTTPCookieStorage (false) —
    // sharedCookiesEnabled makes the WebView read from both stores.
    if (clearAllFirst) {
      await Promise.all([CookieManager.clearAll(true), CookieManager.clearAll(false)]);
    }

    // Always set the AcceptedCookies cookie in both stores
    const acceptedCookieDef = {
      name: 'AcceptedCookies',
      value: '1',
      httpOnly: false,
      secure: false,
      domain: '.more.com',
      path: '/',
      version: '1',
    };
    await Promise.all([
      CookieManager.set(Config.MINI_SITE_URL, acceptedCookieDef, true),  // WKHTTPCookieStore
      CookieManager.set(Config.MINI_SITE_URL, acceptedCookieDef, false), // NSHTTPCookieStorage
    ]);

    if (!authCookie || !accessToken) {
      // Explicitly clear auth cookies if we don't have valid auth data
      // Note: clearByName is not supported on Android, so we skip it on that platform
      if (Platform.OS === 'ios') {
        // Clear from both stores — WKHTTPCookieStore and NSHTTPCookieStorage
        await Promise.all([
          CookieManager.clearByName(Config.MINI_SITE_URL, Config.AUTH_COOKIE, true),
          CookieManager.clearByName(Config.MINI_SITE_URL, Config.AUTH_COOKIE, false),
          CookieManager.clearByName(Config.MINI_SITE_URL, Config.AUTH_TOKEN, true),
          CookieManager.clearByName(Config.MINI_SITE_URL, Config.AUTH_TOKEN, false),
        ]);
      }

      // On Android, flush to ensure cookies are synced
      if (Platform.OS === 'android') {
        await CookieManager.flush();
        // Wait for cookies to fully sync
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      return;
    }

    // Only set new cookies if we have valid auth data.
    // CRITICAL: Set in BOTH stores — WKHTTPCookieStore (useWebKit=true) and NSHTTPCookieStorage
    // (useWebKit=false). sharedCookiesEnabled means the WebView sends cookies from
    // NSHTTPCookieStorage, so setting only in WKHTTPCookieStore leaves the WebView unauthenticated.
    // CRITICAL for iOS: Set explicit expiry dates to prevent cookie loss during memory cleanup.
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + 30); // 30 days from now

    const authCookieDef = {
      name: Config.AUTH_COOKIE,
      value: authCookie,
      secure: true,
      domain: '.more.com',
      path: '/',
      expires: expiryDate.toUTCString(),
      version: '1',
    };

    const authTokenDef = {
      name: Config.AUTH_TOKEN,
      value: accessToken,
      secure: true,
      domain: '.more.com',
      path: '/',
      expires: expiryDate.toUTCString(),
      version: '1',
    };

    await Promise.all([
      CookieManager.set(Config.MINI_SITE_URL, authCookieDef, true),  // WKHTTPCookieStore
      CookieManager.set(Config.MINI_SITE_URL, authCookieDef, false), // NSHTTPCookieStorage
      CookieManager.set(Config.MINI_SITE_URL, authTokenDef, true),   // WKHTTPCookieStore
      CookieManager.set(Config.MINI_SITE_URL, authTokenDef, false),  // NSHTTPCookieStorage
    ]);

    // Flush and sync cookies to ensure they're available in WebView
    // This prevents race conditions where WebView reloads before cookies are available
    if (Platform.OS === 'android') {
      await CookieManager.flush();
      // Wait for cookies to fully sync - reduced to 150ms for better perceived performance
      // while still ensuring reliability on most devices
      await new Promise(resolve => setTimeout(resolve, 150));
    } else if (Platform.OS === 'ios') {
      // iOS: Critical delay to ensure cookies sync to WKHTTPCookieStore
      // WKWebView uses a separate cookie store that needs time to sync
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  } catch (error) {
    console.error('Error setting up cookies:', error);
  }
};

/**
 * Clears auth cookies for guest navigation
 */
export const clearAuthCookies = async (): Promise<void> => {
  try {
    // Note: clearByName is not supported on Android, so we skip it on that platform
    if (Platform.OS === 'ios') {
      await CookieManager.clearByName(Config.MINI_SITE_URL, Config.AUTH_COOKIE, true);
      await CookieManager.clearByName(Config.MINI_SITE_URL, Config.AUTH_TOKEN, true);
    }
  } catch (error) {
    console.error('Error clearing auth cookies:', error);
  }
};

/**
 * Generates the injected JavaScript to set cookies before content loads
 * Used on both iOS and Android to ensure cookies are immediately available
 * @param authCookie - The authentication cookie value
 * @param accessToken - The access token
 */
export const generateCookieInjectionScript = (
  authCookie: string | undefined,
  accessToken: string | undefined,
): string | undefined => {
  return `
    // Set cookies via JavaScript to ensure they're immediately available
    // Supplements sharedCookiesEnabled to ensure cookies are set before content loads
    // CRITICAL for iOS: Include max-age to prevent cookie loss during memory cleanup
    (function() {
      try {
        // Set cookies with max-age of 30 days (2592000 seconds)
        // This prevents iOS WKWebView from losing cookies during process cleanup
        // SameSite=None with Secure is required for cross-site cookie access on iOS
        document.cookie = "AcceptedCookies=1; domain=${Config.COOKIE_DOMAIN}; path=/; max-age=2592000; SameSite=None; Secure";
        ${
          authCookie && accessToken
            ? `
        document.cookie = "${Config.AUTH_COOKIE}=${authCookie}; domain=${Config.COOKIE_DOMAIN}; path=/; secure; max-age=2592000; SameSite=None";
        document.cookie = "${Config.AUTH_TOKEN}=${accessToken}; domain=${Config.COOKIE_DOMAIN}; path=/; secure; max-age=2592000; SameSite=None";
        `
            : '// No auth cookies to set'
        }
      } catch (e) {
        console.error('Error setting cookies:', e);
      }
    })();
    true;
  `;
};
