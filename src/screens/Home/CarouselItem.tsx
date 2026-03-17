import { memo } from 'react';
import { StyleSheet, Pressable } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useNavigation } from '@react-navigation/native';

import CarouselItemSkeleton from './CarouselItemSkeleton';
import { useUserStore } from '@store';

const CarouselItem = memo(
  ({
    uri,
    url,
    eventTitle,
    isImageLoaded,
    isCarouselDragging,
    onLoad,
    onBannerClick,
  }: {
    uri: string | undefined;
    url: string;
    eventTitle: string;
    isImageLoaded: boolean;
    isCarouselDragging: boolean;
    onLoad: () => void;
    onBannerClick?: (eventTitle: string, url: string) => void;
  }) => {
    const navigation = useNavigation();
    const { setCurrentUrl } = useUserStore();

    const handleOnPress = () => {
      if (isCarouselDragging) return;
      onBannerClick?.(eventTitle, url);
      setCurrentUrl(url);
      navigation.navigate('EventDetails');
    };

    return (
      <Pressable style={styles.container} onPress={handleOnPress}>
        {!isImageLoaded && <CarouselItemSkeleton />}
        <FastImage
          source={{ uri, cache: FastImage.cacheControl.immutable }}
          style={styles.image}
          onLoadEnd={onLoad}
          resizeMode={FastImage.resizeMode.cover}
        />
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  image: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 8,
  },
});

export default CarouselItem;
