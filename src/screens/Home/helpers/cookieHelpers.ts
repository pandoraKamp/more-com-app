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
    // Add a small delay to ensure cookies are fully synced to WebView's cookie store
    // This prevents race conditions where WebView reloads before cookies are available
    if (Platform.OS === 'android') {
      await CookieManager.flush();
      // Wait for cookies to fully sync (critical on slower devices)
      await new Promise(resolve => setTimeout(resolve, 100));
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
 * Generates the injected JavaScript for iOS to set cookies
 * @param authCookie - The authentication cookie value
 * @param accessToken - The access token
 */
export const generateCookieInjectionScript = (
  authCookie: string | undefined,
  accessToken: string | undefined,
): string | undefined => {
  if (Platform.OS !== 'ios') {
    return undefined;
  }

  return `
    // Set cookies via JavaScript for iOS since sharedCookiesEnabled is false
    (function() {
      document.cookie = "AcceptedCookies=1; domain=${Config.COOKIE_DOMAIN}; path=/";
      ${
        authCookie && accessToken
          ? `
      document.cookie = "${Config.AUTH_COOKIE}=${authCookie}; domain=${Config.COOKIE_DOMAIN}; path=/; secure=true";
      document.cookie = "${Config.AUTH_TOKEN}=${accessToken}; domain=${Config.COOKIE_DOMAIN}; path=/; secure=true";
      `
          : 'console.log("No auth cookies to set");'
      }
      console.log('Cookies set:', document.cookie);
    })();
    true;
  `;
};
