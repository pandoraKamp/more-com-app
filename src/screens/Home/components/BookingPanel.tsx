/**
 * BookingPanel
 *
 * Renders the event booking WebView in a self-sizing container so it can live
 * inside a ScrollView without an internal scroll. Hides all page chrome except
 * #workspace, intercepts reservation URL navigation, and auto-scrolls the parent
 * ScrollView when modals or the map appear.
 */

import React, { useMemo, useRef, useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { useAuthStore } from '@store';
import { generateCookieInjectionScript } from '../helpers';
import { ISOLATION_SCRIPT, POST_LOAD_SCRIPT } from './bookingPanelScripts';

const RESERVATION_URL_PATTERN = /\/reservation\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\//i;

type BookingPanelProps = {
  url: string;
  scrollRef: React.RefObject<ScrollView | null>;
  panelY: React.RefObject<number>;
  headerOffset: number;
  onReservationCreated?: (reservationId: string) => void;
};

const BookingPanel = ({ url, scrollRef, panelY, headerOffset, onReservationCreated }: BookingPanelProps) => {
  const { authCookie, tokens } = useAuthStore();
  const [height, setHeight] = useState(600);
  const prevHeightRef = useRef(600);
  const initialHeightSet = useRef(false);
  const reservationHandled = useRef(false);

  const preContentScript = useMemo(
    () => (generateCookieInjectionScript(authCookie, tokens?.accessToken) ?? '') + ISOLATION_SCRIPT,
    [authCookie, tokens?.accessToken],
  );

  return (
    <View style={{ height }}>
      <WebView
        source={{ uri: url }}
        javaScriptEnabled
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        scrollEnabled={false}
        injectedJavaScriptBeforeContentLoaded={preContentScript}
        injectedJavaScript={POST_LOAD_SCRIPT}
        containerStyle={styles.flex1}
        onShouldStartLoadWithRequest={(request) => {
          const match = request.url.match(RESERVATION_URL_PATTERN);
          if (match) {
            if (!reservationHandled.current) {
              reservationHandled.current = true;
              onReservationCreated?.(match[1]);
            }
            return false;
          }
          return true;
        }}
        onMessage={(e) => {
          try {
            const msg = JSON.parse(e.nativeEvent.data);
            if (msg.type === 'height' && msg.value > 0) {
              if (initialHeightSet.current && prevHeightRef.current - msg.value > 200) {
                scrollRef.current?.scrollTo({ y: panelY.current ?? 0, animated: true });
              }
              initialHeightSet.current = true;
              prevHeightRef.current = msg.value;
              setHeight(msg.value);
            } else if (msg.type === 'modal_open') {
              const screenHeight = Dimensions.get('window').height;
              const y = (panelY.current ?? 0) + msg.offsetTop - (screenHeight - msg.height) / 2 + headerOffset;
              scrollRef.current?.scrollTo({ y, animated: true });
            }
          } catch {}
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
});

export default BookingPanel;
