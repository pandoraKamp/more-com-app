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

const imageUrl = (url: string) => `${Config.BASE_URL_HOME}${url}`;

const MediaSection = () => {
  const t = useT();
  const navigation = useNavigation<any>();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const media = useEventDetailsStore((state) => state.media);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);

  if (!media || media.images.length === 0) {
    return null;
  }

  const isSingleImage = media.images.length === 1;

  const handleShowImages = () => {
    if (isSingleImage) {
      setGalleryIndex(0);
    } else {
      navigation.navigate(COMMON_ROUTES.EVENT_MEDIA);
    }
  };

  return (
    <View>
      <Spacer spacing={24} />
      <Text style={styles.title} numberOfLines={3}>
        {t('Photos')}
      </Text>
      <Spacer spacing={12} />
      {media.images.length === 1 ? (
        <FastImage source={{ uri: imageUrl(media.images[0].url) }} style={styles.image} />
      ) : media.images.length === 2 ? (
        <View style={styles.imageContainer}>
          <FastImage source={{ uri: imageUrl(media.images[0].url) }} style={styles.halfImage} />
          <FastImage source={{ uri: imageUrl(media.images[1].url) }} style={styles.halfImage} />
        </View>
      ) : (
        <View style={styles.imageContainer}>
          <FastImage source={{ uri: imageUrl(media.images[0].url) }} style={styles.mainImage} />
          <View style={styles.quarterImageContainer}>
            <FastImage source={{ uri: imageUrl(media.images[1].url) }} style={styles.quarterImage} />
            <FastImage source={{ uri: imageUrl(media.images[2].url) }} style={styles.quarterImage} />
          </View>
        </View>
      )}
      <Pressable style={styles.pressable} onPress={handleShowImages}>
        <MoreIcons name={'show_images'} size={17} />
      </Pressable>

      <Modal visible={galleryIndex !== null} animationType="fade" statusBarTranslucent>
        <GestureHandlerRootView style={styles.galleryRoot}>
          <View style={[styles.galleryHeader, { paddingTop: top + 8 }]}>
            <Text style={styles.galleryCounter}>1 {t('of')} 1</Text>
            <Pressable style={styles.galleryCloseButton} onPress={() => setGalleryIndex(null)}>
              <MoreIcons name={'cross'} size={24} />
            </Pressable>
          </View>
          <Zoomable isDoubleTapEnabled style={styles.galleryZoomable}>
            <FastImage
              source={{ uri: imageUrl(media.images[0].url) }}
              style={{ width: width - 32, height: width - 32, borderRadius: 8 }}
              resizeMode="contain"
            />
          </Zoomable>
        </GestureHandlerRootView>
      </Modal>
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
