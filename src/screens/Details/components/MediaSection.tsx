import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import FastImage from 'react-native-fast-image';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Zoomable } from '@likashefqet/react-native-image-zoom';

import { useEventDetailsStore } from '@store';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { COMMON_ROUTES } from '../../../constants/routes';
import type { MappedEventMedia } from '../../../types/eventDetails';
import MediaTile, { MediaTileItem } from './MediaTile';

const imageUrl = (url: string) => (/^https?:\/\//.test(url) ? url : `${Config.BASE_URL_HOME}${url}`);

type MediaSectionProps = {
  /** Media to show instead of the current event's (e.g. on the artist page). */
  media?: MappedEventMedia | null;
  /** Also show YouTube thumbnails (first in the collage); tapping one opens the video. */
  includeVideos?: boolean;
};

const MediaSection = ({ media: mediaProp, includeVideos = false }: MediaSectionProps) => {
  const t = useT();
  const navigation = useNavigation<any>();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const eventMedia = useEventDetailsStore((state) => state.media);
  const media = mediaProp !== undefined ? mediaProp : eventMedia;
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);

  const videoTiles: MediaTileItem[] = includeVideos
    ? (media?.videos ?? []).filter((v) => !!v.thumbnailUrl).map((v) => ({ uri: v.thumbnailUrl, videoUrl: v.url }))
    : [];
  const imageTiles: MediaTileItem[] = (media?.images ?? []).map((img) => ({ uri: imageUrl(img.url) }));
  const tiles = [...videoTiles, ...imageTiles];

  if (!media || tiles.length === 0) {
    return null;
  }

  const isSingleImage = media.images.length === 1;

  const handleShowImages = () => {
    if (isSingleImage) {
      setGalleryIndex(0);
    } else {
      // Pass explicit media along so the gallery doesn't fall back to the event's
      navigation.navigate(COMMON_ROUTES.EVENT_MEDIA, mediaProp !== undefined ? { media: mediaProp } : undefined);
    }
  };

  return (
    <View>
      <Spacer spacing={24} />
      <Text style={styles.title} numberOfLines={3}>
        {videoTiles.length > 0 ? t('Media') : t('Photos')}
      </Text>
      <Spacer spacing={12} />
      {tiles.length === 1 ? (
        <MediaTile item={tiles[0]} style={styles.image} />
      ) : tiles.length === 2 ? (
        <View style={styles.imageContainer}>
          <MediaTile item={tiles[0]} style={styles.halfImage} />
          <MediaTile item={tiles[1]} style={styles.halfImage} />
        </View>
      ) : (
        <View style={styles.imageContainer}>
          <MediaTile item={tiles[0]} style={styles.mainImage} />
          <View style={styles.quarterImageContainer}>
            <MediaTile item={tiles[1]} style={styles.quarterImage} />
            <MediaTile item={tiles[2]} style={styles.quarterImage} />
          </View>
        </View>
      )}
      {/* The gallery only lists photos */}
      {media.images.length > 0 ? (
        <Pressable style={styles.pressable} onPress={handleShowImages}>
          <MoreIcons name={'show_images'} size={17} />
        </Pressable>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  title: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
  },
  image: {
    height: 158,
    width: '100%',
    borderRadius: 8,
  },
  halfImage: {
    height: 158,
    width: '50%',
    borderRadius: 8,
  },
  mainImage: {
    height: 158,
    width: 237,
    borderRadius: 8,
  },
  quarterImage: {
    height: 77,
    width: '100%',
    borderRadius: 8,
  },
  quarterImageContainer: { flex: 1, flexDirection: 'column', justifyContent: 'space-between', gap: 4 },
  imageContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  pressable: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    height: 28,
    width: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryRoot: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
  galleryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  galleryCounter: {
    flex: 1,
    textAlign: 'center',
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.black,
  },
  galleryCloseButton: {
    position: 'absolute',
    right: 16,
  },
  galleryZoomable: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default MediaSection;
