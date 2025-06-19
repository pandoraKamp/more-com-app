import { memo, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useNavigation } from '@react-navigation/native';

import CarouselItemSkeleton from './CarouselItemSkeleton';
import { useUserStore } from '@store';

const CarouselItem = memo(
  ({
    uri,
    url,
    isImageLoaded,
    onLoad,
  }: {
    uri: string | undefined;
    url: string;
    isImageLoaded: boolean;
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
      setCurrentUrl(url);
      navigation.navigate('EventDetails');
    };

    return (
      <Pressable style={{ paddingHorizontal: 16 }} onPress={handleOnPress}>
        <View style={styles.imageWrapper}>
          <CarouselItemSkeleton />
          <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: isImageLoaded ? opacity : 0 }]}>
            <FastImage source={{ uri }} style={styles.image} onLoadEnd={onLoad} />
          </Animated.View>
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
