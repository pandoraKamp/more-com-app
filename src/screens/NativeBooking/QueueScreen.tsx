import React, { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import type { ShouldStartLoadRequest, WebViewNavigation } from 'react-native-webview/lib/WebViewTypes';
import { useT } from '@transifex/react';

import type { MappedEventQueue } from '../../types/queue';
import type { QueueNext } from '../../hooks/useQueueGate';
import { isQueueExitUrl } from '../../mappings/getEventQueue';
import { markQueuePassed } from '../../helpers/queueClearance';
import { IconButton } from '@components/buttons';
import QueueLoadError from './components/QueueLoadError';

import { Theme } from '@theme';

type QueuedEvent = Extract<MappedEventQueue, { isQueued: true }>;

export type QueueScreenParams = { queue: QueuedEvent; next: QueueNext };

type Props = {
  navigation: any;
  route: any;
};

/**
 * Queue-it waiting room for one event date (opened by useQueueGate). When the
 * waiting room hands the user back (return URL or a queueittoken), the pass is
 * remembered and this screen is replaced by the booking screen it was opened for.
 * Back leaves the queue.
 */
const QueueScreen: React.FC<Props> = ({ navigation, route }) => {
  const { queue, next }: QueueScreenParams = route.params;
  const t = useT();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  // Bumped by "Try again" to remount the WebView on the waiting room URL.
  const [attempt, setAttempt] = useState(0);
  const handedOffRef = useRef(false);

  /** Leaves the queue if `url` is its exit; returns true when it is. */
  const leaveIfPassed = (url: string) => {
    if (!isQueueExitUrl(queue.waitingRoomUrl, queue.returnUrl, url)) return false;
    if (!handedOffRef.current) {
      handedOffRef.current = true;
      markQueuePassed(queue.eventId, queue.validityMinutes);
      navigation.replace(next.name, next.params);
    }
    return true;
  };

  const handleShouldStart = (request: ShouldStartLoadRequest) => !leaveIfPassed(request.url);

  const handleNavigationChange = (nav: WebViewNavigation) => {
    if (!leaveIfPassed(nav.url)) setLoading(nav.loading);
  };

  const retry = () => {
    setHasError(false);
    setLoading(true);
    setAttempt((n) => n + 1);
  };

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <IconButton
          name={'chevron-left'}
          onPress={() => navigation.goBack()}
          size={24}
          color={Theme.colors.darkBlue[900]}
        />
        <Text style={styles.title}>{t('Waiting room')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {hasError ? (
        <QueueLoadError onRetry={retry} />
      ) : (
        <View style={styles.body}>
          <WebView
            key={attempt}
            source={{ uri: queue.waitingRoomUrl }}
            originWhitelist={['*']}
            javaScriptEnabled
            sharedCookiesEnabled
            onShouldStartLoadWithRequest={handleShouldStart}
            onNavigationStateChange={handleNavigationChange}
            onLoadEnd={() => setLoading(false)}
            onError={() => {
              if (handedOffRef.current) return;
              setHasError(true);
              setLoading(false);
            }}
            webviewDebuggingEnabled={__DEV__}
          />
          {loading ? (
            <View style={styles.loader} pointerEvents="none">
              <ActivityIndicator color={Theme.colors.darkBlue[900]} />
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: Theme.colors.white,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  // Same width as the back button, so the title stays centred.
  headerSpacer: {
    width: 24,
  },
  body: {
    flex: 1,
  },
  loader: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default QueueScreen;
