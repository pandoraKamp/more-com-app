import { useState } from 'react';
import { StyleSheet, View, Linking } from 'react-native';
import WebView from 'react-native-webview';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { Theme } from '@theme';

interface VenueMapWebViewProps {
  venueMapUrl: string;
}

const VenueMapWebView = ({ venueMapUrl }: VenueMapWebViewProps) => {
  const [mapLoaded, setMapLoaded] = useState(false);

  const handleWebViewNavigation = (request: any) => {
    if (request.url === 'about:blank' || request.url === venueMapUrl || request.url.includes('google.com/maps/embed')) {
      return true;
    }
    Linking.openURL(request.url);
    return false;
  };

  return (
    <View style={styles.mapContainer}>
      {!mapLoaded && (
        <SkeletonContent
          boneColor={Theme.colors.grey[600]}
          isLoading={true}
          layout={[{ key: 'map', height: 200, width: '100%', borderRadius: 8 }]}
        />
      )}
      <WebView
        originWhitelist={['*']}
        source={{
          html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <style>
                body, html {
                  margin: 0;
                  padding: 0;
                  height: 100;
                  overflow: hidden;
                }
                iframe {
                  border: 0;
                  width: 100%;
                  height: 100;
                  display: block;
                }
              </style>
            </head>
            <body>
              <iframe
                src="${venueMapUrl}"
                allowfullscreen>
              </iframe>
            </body>
          </html>
        `,
        }}
        style={[styles.webView, !mapLoaded && styles.hiddenWebView]}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        scrollEnabled={false}
        onShouldStartLoadWithRequest={handleWebViewNavigation}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent;
          console.warn('WebView error: ', nativeEvent);
        }}
        onLoad={() => setMapLoaded(true)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  mapContainer: {
    height: 100,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  hiddenWebView: {
    opacity: 0,
    position: 'absolute',
  },
});

export default VenueMapWebView;
