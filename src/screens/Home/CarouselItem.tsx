import { memo, useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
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
    const opacity = useRef(new Animated.Value(0)).current;
    const navigation = useNavigation();
    const { setCurrentUrl } = useUserStore();

    useEffect(() => {
      if (isImageLoaded) {
        Animated.timing(opacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }).start();
      }
    }, [isImageLoaded]);

    const handleOnPress = () => {
      if (isCarouselDragging) return;
      setCurrentUrl(url);
      navigation.navigate('EventDetails');
    };

    return (
      <Pressable style={{ paddingHorizontal: 16 }} onPress={handleOnPress} disabled={isCarouselDragging}>
        <View style={styles.card}>
          {!isImageLoaded && <CarouselItemSkeleton />}
          <Animated.View style={[StyleSheet.absoluteFillObject, { opacity }]}>
            <FastImage
              source={{ uri, cache: FastImage.cacheControl.immutable }}
              style={styles.image} 
              onLoadEnd={onLoad}
              resizeMode={FastImage.resizeMode.cover}
            />
          </Animated.View>
        </View>
      </Pressable>
    );
  },
);

  const styles = StyleSheet.create({
  card: {
    height: 204,
    width: '100%',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#000',       // opaque to avoid brief transparent flashes
    // iOS-only hints to reduce flicker during animation
    shadowColor: 'transparent',
    shouldRasterizeIOS: true,
  },
  image: {
    width: '100%',
    height: '100%',
    // borderRadius removed here to avoid double clipping
  },
});

export default CarouselItem;
