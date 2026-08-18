import { memo, useRef, useCallback } from 'react';
import { StyleSheet, Pressable } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useNavigation } from '@react-navigation/native';

import CarouselItemSkeleton from './CarouselItemSkeleton';
import { useEventStore, useUserStore } from '@store';
import { COMMON_ROUTES } from '../../constants/routes';

const CarouselItem = memo(
  ({
    uri,
    url,
    code,
    eventTitle,
    isImageLoaded,
    isCarouselDragging,
    onLoad,
    onBannerClick,
  }: {
    uri: string | undefined;
    code: string;
    url: string;
    eventTitle: string;
    isImageLoaded: boolean;
    isCarouselDragging: boolean;
    onLoad: () => void;
    onBannerClick?: (eventTitle: string, url: string) => void;
  }) => {
    const navigation = useNavigation<any>();
    const { setCurrentUrl } = useUserStore();
    const setSelectedEventGroupCode = useEventStore((state) => state.setSelectedEventGroupCode);
    const setSelectedEntityType = useEventStore((state) => state.setSelectedEntityType);
    const setSelectedArtistNodeId = useEventStore((state) => state.setSelectedArtistNodeId);
    // CRASH-004 fix: Track if onLoadEnd already fired for THIS component instance
    // Prevents infinite loop when parent re-renders with new onLoad reference
    const hasCalledOnLoad = useRef(false);

    const handleOnPress = () => {
      if (isCarouselDragging) return;
      onBannerClick?.(eventTitle, url);
      setCurrentUrl(url);
      setSelectedEventGroupCode(code);
      setSelectedEntityType('event');
      setSelectedArtistNodeId(null);
      navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
    };

    const handleLoadEnd = useCallback(() => {
      if (!hasCalledOnLoad.current) {
        hasCalledOnLoad.current = true;
        onLoad();
      }
    }, [onLoad]);

    return (
      <Pressable style={styles.container} onPress={handleOnPress}>
        {!isImageLoaded && <CarouselItemSkeleton />}
        <FastImage
          source={{ uri, cache: FastImage.cacheControl.immutable }}
          style={styles.image}
          onLoadEnd={handleLoadEnd}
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
