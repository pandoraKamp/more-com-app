import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';
import FastImage from 'react-native-fast-image';
import LinearGradient from 'react-native-linear-gradient';

import { Theme } from '@theme';

const START_SECONDS = 15;
const PLAY_DURATION_MS = 20000; // play 0:15 → 0:35
const POSTER_HOLD_MS = 700; // how long poster shows before fading
const FADE_MS = 300;

function getYoutubeId(url: string): string | null {
  const m = url.match(/(?:embed\/|watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

function buildYoutubeHtml(videoId: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
  <style>
    * { margin: 0; padding: 0; overflow: hidden; }
    body { background: #000; width: 100vw; height: 100vh; }
    #player { width: 100%; height: 100%; }
  </style>
</head>
<body>
  <div id="player"></div>
  <script>
    var player;
    var tag = document.createElement('script');
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
    function onYouTubeIframeAPIReady() {
      player = new YT.Player('player', {
        videoId: '${videoId}',
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          playsinline: 1,
          loop: 1,
          playlist: '${videoId}',
          rel: 0,
          modestbranding: 1,
          showinfo: 0,
          start: ${START_SECONDS},
          cc_load_policy: 0,
          iv_load_policy: 3,
        },
        events: {
          onReady: function(e) {
            e.target.playVideo();
            try { e.target.unloadModule('captions'); } catch(ex) {}
            try { e.target.unloadModule('cc'); } catch(ex) {}
          }
        }
      });
    }
    // Exposed so RN can seek back to start
    function seekToStart() {
      if (player && player.seekTo) {
        player.seekTo(${START_SECONDS}, true);
        player.playVideo();
      }
    }
  </script>
</body>
</html>`;
}

type Props = {
  trailerUrl: string;
  posterUrl?: string;
  height: number;
};

const YoutubeTrailerBanner: React.FC<Props> = ({ trailerUrl, posterUrl, height }) => {
  const youtubeId = getYoutubeId(trailerUrl);
  const insets = useSafeAreaInsets();
  const posterOpacity = useRef(new Animated.Value(1)).current;
  const webViewRef = useRef<WebView>(null);
  const cycleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!youtubeId) return;

    const runOnce = () => {
      // 1. Fade poster out → reveal video
      Animated.timing(posterOpacity, {
        toValue: 0,
        duration: FADE_MS,
        useNativeDriver: true,
      }).start();

      // 2. After video plays, fade poster back in and stop
      cycleRef.current = setTimeout(() => {
        Animated.timing(posterOpacity, {
          toValue: 1,
          duration: FADE_MS,
          useNativeDriver: true,
        }).start();
      }, PLAY_DURATION_MS);
    };

    // Wait for YT player to load before starting
    const init = setTimeout(runOnce, POSTER_HOLD_MS + 3_000);
    return () => {
      clearTimeout(init);
      if (cycleRef.current) clearTimeout(cycleRef.current);
    };
  }, [youtubeId]);

  if (!youtubeId) return null;

  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      {/* YouTube player — always mounted and playing */}
      <WebView
        ref={webViewRef}
        source={{
          html: buildYoutubeHtml(youtubeId),
          baseUrl: 'https://lonelycpp.github.io/react-native-youtube-iframe/iframe_v2.html',
        }}
        style={[StyleSheet.absoluteFillObject, { top: -insets.top - 60 }, styles.video]}
        scrollEnabled={false}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        originWhitelist={['*']}
      />

      {/* Poster image that fades in/out */}
      {posterUrl ? (
        <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: posterOpacity }]}>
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
  video: { left: -600, right: -600, bottom: -100, position: 'absolute' },
  gradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: Platform.OS === 'ios' ? 400 : 200 },
});

export default YoutubeTrailerBanner;
