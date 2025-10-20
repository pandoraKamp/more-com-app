import { Platform } from 'react-native';
import CookieManager from '@react-native-cookies/cookies';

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
      'https://moreapp.more.com',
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
        await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Cookie', true);
        await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Token', true);
      }

      // On Android, flush to ensure cookies are synced
      if (Platform.OS === 'android') {
        await CookieManager.flush();
      }

      return;
    }

    // Only set new cookies if we have valid auth data
    await CookieManager.set(
      'https://moreapp.more.com',
      {
        name: '.Auth.Cookie',
        value: authCookie,
        secure: true,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );

    await CookieManager.set(
      'https://moreapp.more.com',
      {
        name: '.Auth.Token',
        value: accessToken,
        secure: true,
        domain: '.more.com',
        path: '/',
        version: '1',
      },
      true,
    );

    // On Android, flush cookies to ensure they're written to disk
    if (Platform.OS === 'android') {
      await CookieManager.flush();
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
      await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Cookie', true);
      await CookieManager.clearByName('https://moreapp.more.com', '.Auth.Token', true);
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
      document.cookie = "AcceptedCookies=1; domain=.more.com; path=/";
      ${
        authCookie && accessToken
          ? `
      document.cookie = ".Auth.Cookie=${authCookie}; domain=.more.com; path=/; secure=true";
      document.cookie = ".Auth.Token=${accessToken}; domain=.more.com; path=/; secure=true";
      `
          : 'console.log("No auth cookies to set");'
      }
      console.log('Cookies set:', document.cookie);
    })();
    true;
  `;
};
