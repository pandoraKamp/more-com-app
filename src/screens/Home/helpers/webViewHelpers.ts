import { WebView } from 'react-native-webview';
import { FileDownloadEvent } from 'react-native-webview/lib/WebViewTypes';
import { Linking } from 'react-native';
import Config from 'react-native-config';

/**
 * Handles file downloads from WebView
 */
export const handleFileDownload = (event: FileDownloadEvent): void => {
  const { downloadUrl } = event.nativeEvent;
  Linking.openURL(downloadUrl);
};

/**
 * Handles WebView content process termination (iOS)
 */
export const handleContentProcessDidTerminate = (webViewRef: React.RefObject<WebView>): void => {
  webViewRef.current?.reload();
};

/**
 * Checks if a URL should skip navigation state updates
 */
export const shouldSkipNavigationUpdate = (url: string): boolean => {
  return (
    url.includes('GetAppleWalletPass') ||
    url.includes('pay.google.com') ||
    url.includes('pdf') ||
    url.includes('queue-it.net') ||
    url.includes('queue.more.com') ||
    url.includes('queueittoken') ||
    url.includes('vivapayments.com')
  );
};

/**
 * Injects cookies into the WebView via JavaScript
 * Used to ensure cookies are immediately available before navigation
 */
export const injectCookies = (
  webViewRef: React.RefObject<WebView>,
  authCookie: string | undefined,
  accessToken: string | undefined,
): void => {
  console.log('[Cookie Injection] Starting injection...');
  console.log('[Cookie Injection] authCookie:', authCookie ? `${authCookie.substring(0, 20)}...` : 'undefined');
  console.log('[Cookie Injection] accessToken:', accessToken ? `${accessToken.substring(0, 20)}...` : 'undefined');

  const cookieScript = `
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
        console.log('[WebView] Auth cookies injected');
        console.log('[WebView] Current cookies:', document.cookie);
        `
            : 'console.log("[WebView] No auth cookies to inject");'
        }
      } catch (e) {
        console.error('[WebView] Error injecting cookies:', e);
      }
    })();
    true;
  `;
  webViewRef.current?.injectJavaScript(cookieScript);
};

/**
 * Navigates to a URL in the WebView using JavaScript injection
 * Optionally injects cookies before navigation to ensure they're available
 */
export const navigateToUrl = (
  webViewRef: React.RefObject<WebView>,
  url: string,
  delay = 0,
  injectAuthCookies?: { authCookie?: string; accessToken?: string },
): void => {
  const navigate = () => {
    // Inject cookies before navigation if provided
    if (injectAuthCookies) {
      injectCookies(webViewRef, injectAuthCookies.authCookie, injectAuthCookies.accessToken);
      // Small delay to ensure cookies are set before navigation
      setTimeout(() => {
        webViewRef.current?.injectJavaScript(`window.location.href = "${url}";`);
      }, 50);
    } else {
      webViewRef.current?.injectJavaScript(`window.location.href = "${url}";`);
    }
  };

  if (delay > 0) {
    setTimeout(navigate, delay);
  } else {
    navigate();
  }
};
