import React, { use } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView from 'react-native-webview';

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
    var tag = document.createElement('script');
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
    function onYouTubeIframeAPIReady() {
      new YT.Player('player', {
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
        },
        events: {
          onReady: function(e) { e.target.playVideo(); }
        }
      });
    }
  </script>
</body>
</html>`;
}

type Props = {
  trailerUrl: string;
  height: number;
};

const YoutubeTrailerBanner: React.FC<Props> = ({ trailerUrl, height }) => {
  const youtubeId = getYoutubeId(trailerUrl);
  const insets = useSafeAreaInsets();
  if (!youtubeId) return null;

  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      <WebView
        source={{
          html: buildYoutubeHtml(youtubeId),
          baseUrl: 'https://lonelycpp.github.io/react-native-youtube-iframe/iframe_v2.html',
        }}
        style={[StyleSheet.absoluteFillObject, { marginHorizontal: -100, marginVertical: -(insets.top + 40) }]}
        scrollEnabled={false}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled
        originWhitelist={['*']}
      />
      <LinearGradient
        colors={['transparent', 'white']}
        style={[styles.gradient, { height: Platform.OS === 'ios' ? 220 : 110 }]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  gradient: { position: 'absolute', bottom: 0, left: 0, right: 0 },
});

export default YoutubeTrailerBanner;
