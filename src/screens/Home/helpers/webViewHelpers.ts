import { WebView } from 'react-native-webview';
import { FileDownloadEvent } from 'react-native-webview/lib/WebViewTypes';
import { Linking } from 'react-native';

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
    url.includes('pdf')
  );
};

/**
 * Navigates to a URL in the WebView using JavaScript injection
 */
export const navigateToUrl = (webViewRef: React.RefObject<WebView>, url: string, delay = 0): void => {
  if (delay > 0) {
    setTimeout(() => {
      webViewRef.current?.injectJavaScript(`window.location.href = "${url}";`);
    }, delay);
  } else {
    webViewRef.current?.injectJavaScript(`window.location.href = "${url}";`);
  }
};
