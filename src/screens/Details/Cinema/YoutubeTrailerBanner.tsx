import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, InteractionManager, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView, { WebViewMessageEvent } from 'react-native-webview';
import FastImage from 'react-native-fast-image';
import LinearGradient from 'react-native-linear-gradient';

import { Theme } from '@theme';

import {
  buildEmbedSource,
  buildInjectedJs,
  CROP_BOTTOM,
  CROP_TOP,
  DESKTOP_USER_AGENT,
  getAndroidVideoFrame,
  getYoutubeId,
  IS_ANDROID,
  TRAILER_MESSAGE,
} from './youtubeTrailerHelpers';

const PLAY_DURATION_MS = 20000; // play 0:15 → 0:35
const FADE_MS = 300;
// Android: if the player never comes up, remount the WebView (limited retries)
const ANDROID_RETRY_MS = 5000;
const ANDROID_MAX_RETRIES = 3;

type Props = {
  /** Without a (valid) YouTube link the banner shows the poster only. */
  trailerUrl?: string;
  posterUrl?: string;
  height: number;
};

const YoutubeTrailerBanner: React.FC<Props> = ({ trailerUrl, posterUrl, height }) => {
  const youtubeId = trailerUrl ? getYoutubeId(trailerUrl) : null;
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const posterOpacity = useRef(new Animated.Value(1)).current;
  const cycleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playingRef = useRef(false);
  const playerAliveRef = useRef(false);
  // Android won't autoplay a video that loads during the screen transition,
  // so the player is mounted only once the transition is done.
  const [playerReady, setPlayerReady] = useState(!IS_ANDROID);
  // Bumping this remounts the WebView (Android retry)
  const [attempt, setAttempt] = useState(0);

  // Stable references so parent re-renders never reload the player
  const source = useMemo(() => (youtubeId ? buildEmbedSource(youtubeId) : null), [youtubeId]);
  const injectedJs = useMemo(() => (youtubeId ? buildInjectedJs(youtubeId) : ''), [youtubeId]);

  useEffect(() => {
    if (playerReady || !youtubeId) return;
    const task = InteractionManager.runAfterInteractions(() => setPlayerReady(true));
    return () => task.cancel();
  }, [playerReady, youtubeId]);

  // Android safety net: remount only if YouTube's player never came up — once it reports
  // ready, slow buffering is left alone (remounting would restart a video about to play).
  useEffect(() => {
    if (!IS_ANDROID || !playerReady || !youtubeId || attempt >= ANDROID_MAX_RETRIES) return;
    playerAliveRef.current = false;
    const t = setTimeout(() => {
      if (!playingRef.current && !playerAliveRef.current) setAttempt((a) => a + 1);
    }, ANDROID_RETRY_MS);
    return () => clearTimeout(t);
  }, [playerReady, youtubeId, attempt]);

  // Clear the "fade back in" timer on unmount
  useEffect(
    () => () => {
      if (cycleRef.current) clearTimeout(cycleRef.current);
    },
    [],
  );

  const fadePoster = (toValue: number) =>
    Animated.timing(posterOpacity, { toValue, duration: FADE_MS, useNativeDriver: true }).start();

  // Called the moment the video reports it's playing
  const handlePlaying = () => {
    if (playingRef.current) return;
    playingRef.current = true;
    // Reveal the video, then bring the poster back once the clip has played
    fadePoster(0);
    cycleRef.current = setTimeout(() => fadePoster(1), PLAY_DURATION_MS);
  };

  const handleMessage = (e: WebViewMessageEvent) => {
    const { data } = e.nativeEvent;
    if (data === TRAILER_MESSAGE.READY) playerAliveRef.current = true;
    else if (data === TRAILER_MESSAGE.PLAYING) handlePlaying();
  };

  if (!youtubeId || !source) {
    if (!posterUrl) return null;
    return (
      <View style={[styles.container, { height }]} pointerEvents="none">
        <FastImage
          source={{ uri: posterUrl }}
          style={StyleSheet.absoluteFillObject}
          resizeMode={FastImage.resizeMode.cover}
        />
        <LinearGradient colors={['transparent', 'black']} style={styles.gradient} />
      </View>
    );
  }

  const videoStyle = IS_ANDROID
    ? [styles.videoBackground, getAndroidVideoFrame(height, screenWidth, insets.top)]
    : [StyleSheet.absoluteFillObject, styles.videoIos, styles.videoBackground, { top: -insets.top - CROP_TOP }];

  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      {/* YouTube player — always mounted and playing */}
      {playerReady ? (
        <WebView
          key={attempt}
          source={source}
          style={videoStyle}
          scrollEnabled={false}
          userAgent={DESKTOP_USER_AGENT}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={['*']}
          injectedJavaScriptBeforeContentLoaded={injectedJs}
          injectedJavaScript={injectedJs}
          onMessage={handleMessage}
        />
      ) : null}

      {/* Poster image that fades in/out */}
      {posterUrl ? (
        <Animated.View style={[StyleSheet.absoluteFillObject, styles.poster, { opacity: posterOpacity }]}>
          <FastImage
            source={{ uri: posterUrl }}
            style={StyleSheet.absoluteFillObject}
            resizeMode={FastImage.resizeMode.cover}
          />
        </Animated.View>
      ) : null}
      <LinearGradient colors={['transparent', 'black']} style={styles.gradient} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { overflow: 'hidden', backgroundColor: Theme.colors.black },
  // Black (not the WebView's default white) so nothing light shows before/around the video
  videoBackground: { backgroundColor: Theme.colors.black },
  // iOS: wide WebView so the 16:9 player fills the banner height; the banner clips the sides
  videoIos: { position: 'absolute', left: -600, right: -600, bottom: -CROP_BOTTOM },
  poster: { backgroundColor: Theme.colors.black },
  gradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 200 },
});

export default YoutubeTrailerBanner;
