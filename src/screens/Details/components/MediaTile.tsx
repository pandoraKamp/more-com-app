import React from 'react';
import { Linking, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import FastImage from 'react-native-fast-image';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

export type MediaTileItem = {
  /** Absolute image URL (photo or video thumbnail). */
  uri: string;
  /** Set for videos — the tile shows a play badge and opens this URL on press. */
  videoUrl?: string;
};

type Props = {
  item: MediaTileItem;
  style: StyleProp<ViewStyle>;
};

/** A single photo or video thumbnail in MediaSection's collage. */
const MediaTile: React.FC<Props> = ({ item, style }) => {
  if (!item.videoUrl) {
    return <FastImage source={{ uri: item.uri }} style={style as any} resizeMode={FastImage.resizeMode.cover} />;
  }

  const videoUrl = item.videoUrl;

  return (
    <Pressable style={[style, styles.video]} onPress={() => Linking.openURL(videoUrl)}>
      {({ pressed }) => (
        <>
          <FastImage
            source={{ uri: item.uri }}
            style={StyleSheet.absoluteFillObject}
            resizeMode={FastImage.resizeMode.cover}
          />
          <View style={[styles.playBadge, pressed && styles.playBadgePressed]}>
            <MoreIcons name="youtube" size={20} color={Theme.colors.darkBlue[900]} />
          </View>
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  video: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.darkBlue[900],
  },
  playBadge: {
    height: 40,
    width: 40,
    borderRadius: 20,
    backgroundColor: Theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBadgePressed: {
    opacity: 0.7,
  },
});

export default MediaTile;
