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
    // Only clear all cookies on initial setup, not on every auth change
    if (clearAllFirst) {
      await CookieManager.clearAll(true);
    }

    // Always set the AcceptedCookies cookie
    await CookieManager.set(
      Config.MINI_SITE_URL,
      {
        name: 'AcceptedCookies',
        value: '1',
        httpOnly: false,
        secure: false,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );

    if (!authCookie || !accessToken) {
      // Explicitly clear auth cookies if we don't have valid auth data
      // This is especially important for iOS emulators
      // Note: clearByName is not supported on Android, so we skip it on that platform
      if (Platform.OS === 'ios') {
        await CookieManager.clearByName(Config.MINI_SITE_URL, Config.AUTH_COOKIE, true);
        await CookieManager.clearByName(Config.MINI_SITE_URL, Config.AUTH_TOKEN, true);
      }

      // On Android, flush to ensure cookies are synced
      if (Platform.OS === 'android') {
        await CookieManager.flush();
        // Wait for cookies to fully sync
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      return;
    }

    // Only set new cookies if we have valid auth data
    await CookieManager.set(
      Config.MINI_SITE_URL,
      {
        name: Config.AUTH_COOKIE,
        value: authCookie,
        secure: true,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );

    await CookieManager.set(
      Config.MINI_SITE_URL,
      {
        name: Config.AUTH_TOKEN,
        value: accessToken,
        secure: true,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );

    // On Android, flush cookies to ensure they're written to disk
    // Add a delay to ensure cookies are fully synced to WebView's cookie store
    // This prevents race conditions where WebView reloads before cookies are available
    if (Platform.OS === 'android') {
      await CookieManager.flush();
      // Wait for cookies to fully sync (critical on slower/real devices)
      // Increased from 100ms to 300ms to ensure reliability on all devices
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
    // iOS: Required since sharedCookiesEnabled is false
    // Android: Supplements sharedCookiesEnabled to avoid sync delays
    (function() {
      try {
        document.cookie = "AcceptedCookies=1; domain=${Config.COOKIE_DOMAIN}; path=/";
        ${
          authCookie && accessToken
            ? `
        document.cookie = "${Config.AUTH_COOKIE}=${authCookie}; domain=${Config.COOKIE_DOMAIN}; path=/; secure";
        document.cookie = "${Config.AUTH_TOKEN}=${accessToken}; domain=${Config.COOKIE_DOMAIN}; path=/; secure";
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
