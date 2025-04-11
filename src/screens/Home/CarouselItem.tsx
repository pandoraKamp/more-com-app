import { memo, useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import CarouselItemSkeleton from './CarouselItemSkeleton';

const CarouselItem = memo(
  ({ uri, isImageLoaded, onLoad }: { uri: string | undefined; isImageLoaded: boolean; onLoad: () => void }) => {
    const opacity = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (isImageLoaded) {
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }
    }, [isImageLoaded]);

    return (
      <View style={{ paddingHorizontal: 16 }}>
        <View style={styles.imageWrapper}>
          <CarouselItemSkeleton/>
          <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: isImageLoaded ? opacity : 0 }]}>
            <FastImage source={{ uri }} style={styles.image} onLoadEnd={onLoad} />
          </Animated.View>
        </View>
      </View>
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
