import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import FastImage from 'react-native-fast-image';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Zoomable } from '@likashefqet/react-native-image-zoom';

import { useEventDetailsStore } from '@store';
import type { MappedEventMedia } from '../../../types/eventDetails';

import { Theme } from '@theme';
import { MoreIcons } from '@components/icons';

const imageUrl = (url: string) => `${Config.BASE_URL_HOME_API}${url}`;

const renderRow = (images: { url: string }[], key: number, startIndex: number, onPress: (index: number) => void) => (
  <View key={key} style={styles.rowContainer}>
    {images.map((img, idx) => (
      <Pressable key={idx} style={styles.halfImagePressable} onPress={() => onPress(startIndex + idx)}>
        <FastImage source={{ uri: imageUrl(img.url) }} style={styles.halfImage} />
      </Pressable>
    ))}
  </View>
);

const buildRows = (images: { url: string }[], onPress: (index: number) => void) => {
  const rows: React.ReactElement[] = [];
  // Pattern repeats: [1 full], [2 side-by-side], [1 full], [2×2 grid of 4]
  const pattern = [1, 2, 1, 4];
  let i = 0;
  let patternIndex = 0;
  while (i < images.length) {
    const count = pattern[patternIndex % pattern.length];
    const slice = images.slice(i, i + count);

    if (count === 1) {
      const index = i;
      rows.push(
        <Pressable key={index} onPress={() => onPress(index)}>
          <FastImage source={{ uri: imageUrl(slice[0].url) }} style={styles.fullImage} />
        </Pressable>,
      );
    } else if (count === 2) {
      rows.push(renderRow(slice, i, i, onPress));
    } else {
      rows.push(
        <View key={i} style={styles.gridContainer}>
          {renderRow(slice.slice(0, 2), 0, i, onPress)}
          {slice.length > 2 && renderRow(slice.slice(2, 4), 1, i + 2, onPress)}
        </View>,
      );
    }

    i += slice.length;
    patternIndex += 1;
  }
  return rows;
};

const EventMediaScreen = ({ route }: any) => {
  const t = useT();
  const navigation = useNavigation<any>();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const eventMedia = useEventDetailsStore((state) => state.media);
  // Artist page passes its own media; otherwise show the current event's
  const media: MappedEventMedia | null = route?.params?.media ?? eventMedia;
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const galleryScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (containerHeight > 0 && galleryIndex !== null) {
      galleryScrollRef.current?.scrollTo({ x: width * galleryIndex, animated: false });
    }
  }, [containerHeight]);

  useEffect(() => {
    if (galleryIndex !== null) setCurrentPage(galleryIndex);
  }, [galleryIndex]);

  if (!media) return null;

  const rows = buildRows(media.images, setGalleryIndex);

  return (
    <View style={[styles.container, { paddingTop: top }]}>
      <Pressable style={styles.backButton} onPress={() => navigation.goBack()}>
        <MoreIcons name={'chevron-left'} size={24} />
      </Pressable>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {rows}
      </ScrollView>

      <Modal visible={galleryIndex !== null} animationType="fade" statusBarTranslucent>
        <GestureHandlerRootView style={styles.galleryRoot}>
          <View style={[styles.galleryHeader, { paddingTop: top + 24 }]}>
            <Text style={styles.galleryCounter}>
              {currentPage + 1} {t('of')} {media.images.length}
            </Text>
            <Pressable style={styles.galleryCloseButton} onPress={() => setGalleryIndex(null)}>
              <MoreIcons name={'cross'} size={24} />
            </Pressable>
          </View>

          <View style={styles.galleryBody} onLayout={(e) => setContainerHeight(e.nativeEvent.layout.height)}>
            <ScrollView
              ref={galleryScrollRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={{ flex: 1 }}
              onMomentumScrollEnd={(e) => setCurrentPage(Math.round(e.nativeEvent.contentOffset.x / width))}
            >
              {media.images.map((img, idx) => (
                <View key={idx} style={[styles.galleryPage, { width, height: containerHeight }]}>
                  {/* Zoomable must fill its page at (0, 0): the library takes its zoom center from the layout's
                      x/y, while double-tap points are relative to the Zoomable, so an offset one zooms off-center */}
                  <Zoomable isDoubleTapEnabled style={[styles.galleryZoomable, { width, height: containerHeight }]}>
                    <FastImage
                      source={{ uri: imageUrl(img.url) }}
                      style={{ width: width - 32, height: width - 32, borderRadius: 8 }}
                      resizeMode="contain"
                    />
                  </Zoomable>
                </View>
              ))}
            </ScrollView>
          </View>
        </GestureHandlerRootView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
  backButton: {
    padding: 16,
  },
  scrollContent: {
    gap: 4,
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  fullImage: {
    width: '100%',
    height: 240,
    borderRadius: 8,
  },
  rowContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  gridContainer: {
    gap: 4,
  },
  halfImagePressable: {
    flex: 1,
  },
  halfImage: {
    height: 180,
    width: '100%',
    borderRadius: 8,
  },
  galleryRoot: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
  // Floats over the full-screen pages (no background), so a zoomed image is never cut off
  galleryHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  galleryCounter: {
    flex: 1,
    textAlign: 'center',
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.grey[900],
  },
  galleryBody: {
    flex: 1,
  },
  // Keeps a zoomed image inside its own page, so it doesn't spill onto the neighbouring images
  galleryPage: {
    overflow: 'hidden',
  },
  galleryZoomable: {
    flex: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  galleryCloseButton: {
    position: 'absolute',
    right: 16,
    bottom: 8,
  },
});

export default EventMediaScreen;
