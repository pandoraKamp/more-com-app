import { Linking } from 'react-native';
import { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';
import { WebView } from 'react-native-webview';

/**
 * Checks if a URL is a phone call or email link
 */
export const isPhoneOrEmailLink = (url: string): boolean => {
  return url.startsWith('tel:') || url.startsWith('mailto:');
};

/**
 * Checks if a URL is an app deep link (social media, messaging apps, etc.)
 */
export const isAppDeepLink = (url: string): boolean => {
  return (
    url.startsWith('morecom://') || // Own app deep links — let React Navigation linking handle them
    url.startsWith('fb://') ||
    url.startsWith('fb-messenger://') ||
    url.startsWith('whatsapp://') ||
    url.startsWith('viber://') ||
    url.startsWith('messenger://') ||
    url.startsWith('instagram://') ||
    url.startsWith('twitter://') ||
    url.startsWith('tg://') || // Telegram
    url.startsWith('intent://') || // Android intents
    url.includes('facebook.com/Sharer') ||
    url.includes('pay.google.com')
  );
};

/**
 * Checks if a URL is a receipt or invoice download link
 */
export const isReceiptOrInvoiceLink = (url: string): boolean => {
  return url.includes('receipt.aspx') || url.includes('invoiceDownload.ashx');
};

/**
 * Opens an app deep link URL, silently failing if the app is not installed
 */
export const openAppDeepLink = (url: string): void => {
  Linking.openURL(url).catch((error) => {
  });
};

/**
 * Opens a receipt or invoice link, reloading the WebView if the link fails to load
 */
export const openReceiptOrInvoice = (url: string, webViewRef: React.RefObject<WebView>): void => {
  Linking.openURL(url).catch(() => webViewRef.current?.reload());
};

/**
 * Handles phone and email links
 */
export const handlePhoneOrEmailLink = (url: string): void => {
  Linking.openURL(url);
};

/**
 * Common handler for external links in WebView
 * @param loadRequest - The load request from WebView
 * @param ticketsUrl - The tickets URL to check against
 * @param authCookie - The authentication cookie
 * @param allowReservationNavigation - Whether to allow reservation navigation without auth
 * @param webViewRef - Reference to the WebView
 * @param onNavigateToTickets - Callback when navigating to tickets URL
 * @param onReservationWithoutAuth - Callback when trying to access reservation without auth
 * @param onLoginRequired - Callback when login is required (Challenge or Login page without auth)
 * @returns Whether the navigation should continue
 */
export const handleExternalLink = (
  loadRequest: ShouldStartLoadRequest,
  options: {
    ticketsUrl: string;
    authCookie: string | undefined;
    allowReservationNavigation: boolean;
    webViewRef: React.RefObject<WebView>;
    onNavigateToTickets?: () => void;
    onReservationWithoutAuth?: (url: string) => void;
    onLoginRequired?: () => void;
  },
): boolean => {
  const { url } = loadRequest;
  const {
    ticketsUrl,
    authCookie,
    allowReservationNavigation,
    webViewRef,
    onNavigateToTickets,
    onReservationWithoutAuth,
    onLoginRequired,
  } = options;

  // Handle phone calls and emails
  if (isPhoneOrEmailLink(url)) {
    handlePhoneOrEmailLink(url);
    return false;
  }

  // Handle app deep links
  if (isAppDeepLink(url)) {
    openAppDeepLink(url);
    return false;
  }

  // Block login/challenge pages when user is not authenticated
  // This triggers the app's login flow instead of showing the web login page
  if (url.includes('Challenge') && !authCookie) {
    if (onLoginRequired) {
      onLoginRequired();
    }
    return false;
  }

  // Handle tickets URL navigation
  if (url === ticketsUrl && onNavigateToTickets) {
    onNavigateToTickets();
    return false;
  }

  // Handle reservation pages without auth
  // Exception: allow service-fee URLs as they handle payment completion for guest orders
  if (url.includes('/reservation/') && !authCookie && !allowReservationNavigation && !url.includes('handle-service-fee')) {
    if (onReservationWithoutAuth) {
      onReservationWithoutAuth(url);
    }
    return false;
  }

  if (url.toLowerCase().includes('terms') && !url.includes('terms=olympiacos')) {
    Linking.openURL(url);
    return false;
  }
  if (url.toLowerCase().includes('www.vodafone.gr')) {
    Linking.openURL(url);
    return false;
  }

  if (url.includes('physical-spots')) {
    Linking.openURL(url);
    return false;
  }

  if (
    url.includes('spotify.app.link') ||
    url.includes('open.spotify.com/artist') ||
    url.includes('instagram.com') ||
    url.includes('tiktok.com') ||
    url.includes('youtube.com') ||
    url.includes('facebook.com')
  ) {
    Linking.openURL(url);
    return false;
  }

  // Handle receipt/invoice downloads
  if (isReceiptOrInvoiceLink(url)) {
    openReceiptOrInvoice(url, webViewRef);
    return false;
  }

  return true;
};
