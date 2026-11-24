import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useT } from '@transifex/react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

// Spotify's player only has two layouts: compact (152) and full with tracklist (352).
// Any height in between renders the compact player and leaves empty space underneath.
const SPOTIFY_EMBED_HEIGHT = 152;

type Props = {
  spotifyId: string;
};

/** "Discover" section with the Spotify artist player. */
const ArtistSpotifyEmbed: React.FC<Props> = ({ spotifyId }) => {
  const t = useT();
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      <Spacer spacing={24} />
      <Text style={styles.sectionHeaderText}>{t('Discover')}</Text>
      <Spacer spacing={12} />
      <View style={styles.embed}>
        {!loaded && (
          <SkeletonContent
            boneColor={Theme.colors.grey[600]}
            isLoading={true}
            layout={[{ key: 'spotify', height: SPOTIFY_EMBED_HEIGHT, width: '100%', borderRadius: 8 }]}
          />
        )}
        <WebView
          source={{ uri: `https://open.spotify.com/embed/artist/${spotifyId}?theme=0` }}
          style={[styles.webView, !loaded && styles.hiddenWebView]}
          onLoad={() => setLoaded(true)}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          scrollEnabled={false}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  embed: {
    height: SPOTIFY_EMBED_HEIGHT,
    borderRadius: 8,
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  // Kept mounted (so it keeps loading) but invisible behind the skeleton
  hiddenWebView: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0,
  },
});

export default ArtistSpotifyEmbed;
