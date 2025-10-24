import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useNavigation } from '@react-navigation/native';
import { Pressable } from 'react-native-gesture-handler';

import CarouselItemSkeleton from './CarouselItemSkeleton';
import { useUserStore } from '@store';

const CarouselItem = memo(
  ({
    uri,
    url,
    isImageLoaded,
    isCarouselDragging,
    onLoad,
  }: {
    uri: string | undefined;
    url: string;
    isImageLoaded: boolean;
    isCarouselDragging: boolean;
    onLoad: () => void;
  }) => {
    const navigation = useNavigation();
    const { setCurrentUrl } = useUserStore();

    const handleOnPress = () => {
      if (isCarouselDragging) return;
      setCurrentUrl(url);
      navigation.navigate('EventDetails');
    };

    return (
      <Pressable style={{ paddingHorizontal: 16 }} onPress={handleOnPress}>
        <View>
          {!isImageLoaded && <CarouselItemSkeleton />}
          <FastImage
            source={{ uri, cache: FastImage.cacheControl.immutable }}
            style={styles.image}
            onLoadEnd={onLoad}
            resizeMode={FastImage.resizeMode.cover}
          />
        </View>
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  image: {
    height: 204,
    borderRadius: 8,
    overflow: 'hidden',
  },
  imageWrapper: {
    height: 204,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
  },
});

export default CarouselItem;
