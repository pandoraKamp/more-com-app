import { Linking } from 'react-native';

// Schemes the WebView can render itself — everything else must be handed to the OS
const WEB_SCHEMES = ['http:', 'https:', 'about:', 'data:', 'blob:', 'javascript:', 'file:'];

/**
 * True when the URL uses a non-web scheme (e.g. samsungpay://, intent://, bank apps)
 * that a WebView cannot load and would fail with ERR_UNKNOWN_URL_SCHEME.
 */
export const isExternalAppUrl = (url: string): boolean => {
  const match = url.match(/^([a-z][a-z0-9+.-]*:)/i);
  if (!match) return false;
  return !WEB_SCHEMES.includes(match[1].toLowerCase());
};

type IntentParams = {
  primaryUrl: string;
  packageName?: string;
  fallbackUrl?: string;
};

/**
 * Parses Android Chrome-style intent URLs:
 *   intent://host/path#Intent;scheme=X;package=Y;S.browser_fallback_url=Z;end
 * and hybrid ones payment providers emit, e.g.:
 *   samsungpay://launch?...#Intent;scheme=samsungpay;package=com.samsung.android.spay;end
 */
const parseIntentUrl = (url: string): IntentParams => {
  const intentIndex = url.indexOf('#Intent;');
  if (intentIndex === -1) return { primaryUrl: url };

  const base = url.substring(0, intentIndex);
  const params: Record<string, string> = {};
  url
    .substring(intentIndex + '#Intent;'.length)
    .split(';')
    .forEach((part) => {
      const eq = part.indexOf('=');
      if (eq > 0) params[part.substring(0, eq)] = part.substring(eq + 1);
    });

  let primaryUrl = base;
  if (base.toLowerCase().startsWith('intent://') && params.scheme) {
    primaryUrl = `${params.scheme}://${base.substring('intent://'.length)}`;
  }

  const fallback = params['S.browser_fallback_url'];
  return {
    primaryUrl,
    packageName: params.package,
    fallbackUrl: fallback ? decodeURIComponent(fallback) : undefined,
  };
};

/**
 * Opens a non-web URL in the corresponding native app. If the app is not installed,
 * falls back to the provided browser fallback URL or the app's Play Store page.
 */
export const openExternalAppUrl = async (url: string): Promise<void> => {
  const { primaryUrl, packageName, fallbackUrl } = parseIntentUrl(url);

  try {
    await Linking.openURL(primaryUrl);
    return;
  } catch (_) {
    // App not installed / no handler — try fallbacks below
  }

  if (fallbackUrl) {
    try {
      await Linking.openURL(fallbackUrl);
      return;
    } catch (_) {}
  }

  if (packageName) {
    try {
      await Linking.openURL(`market://details?id=${packageName}`);
    } catch (_) {
      Linking.openURL(`https://play.google.com/store/apps/details?id=${packageName}`).catch(() => {});
    }
  }
};
