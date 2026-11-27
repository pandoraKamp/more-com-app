import React, { useEffect, useRef, useState, ReactNode } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions, ViewToken } from 'react-native';

import Spacer from '@components/Spacer';
import CarouselDots from '@components/CarouselDots';

interface ItemCarouselProps<T> {
  data: T[];
  renderItem: (item: T) => ReactNode;
  keyExtractor: (item: T, index: number) => string;
  HeaderComponent?: ReactNode;
  showDots?: boolean;
  onIndexChange?: (index: number) => void;
  /** The item the carousel opens on, read once when it mounts; the first item by default. */
  initialIndex?: number;
}

/**
 * The item on screen. The list reports viewable items only after it has scrolled, so the item it opens on is reported
 * once, on mount; after that, every item the list reports. The dots mount on the first item and step to the start
 * then, as a swipe would: mounted on a later item they would draw the dots before it too small.
 */
const useVisibleIndex = (initialIndex: number, onIndexChange?: (index: number) => void) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0 && viewableItems[0].index !== null) {
      const newIndex = viewableItems[0].index;
      setCurrentIndex(newIndex);
      onIndexChange?.(newIndex);
    }
  }).current;
  const startRef = useRef({ index: initialIndex, onIndexChange });
  useEffect(() => {
    setCurrentIndex(startRef.current.index);
    startRef.current.onIndexChange?.(startRef.current.index);
  }, []);
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;
  return { currentIndex, onViewableItemsChanged, viewabilityConfig };
};

// Item i starts at i pages, exactly where the list snaps, so a start index lands on its page
const pageLayout = (pageWidth: number) => (_: unknown, index: number) => ({
  length: pageWidth,
  offset: pageWidth * index,
  index,
});

/**
 * Generic carousel component for displaying items (tickets, products, etc.)
 * Provides horizontal scrolling with pagination and optional dot indicators
 */
const ItemCarousel = <T,>({
  data,
  renderItem,
  keyExtractor,
  HeaderComponent,
  showDots = true,
  onIndexChange,
  initialIndex = 0,
}: ItemCarouselProps<T>) => {
  const startIndex = useRef(initialIndex).current;
  const { currentIndex, onViewableItemsChanged, viewabilityConfig } = useVisibleIndex(startIndex, onIndexChange);
  // One page is a card (screenWidth - 32) and the 16 gap before it
  const pageWidth = useWindowDimensions().width - 16;
  const flatListRef = useRef<FlatList>(null);

  const renderCarouselItem = ({ item }: { item: T }) => (
    <View style={[styles.page, { width: pageWidth }]}>{renderItem(item)}</View>
  );

  return (
    <View>
      {HeaderComponent}
      {HeaderComponent && <Spacer spacing={8} />}
      <FlatList
        ref={flatListRef}
        data={data}
        renderItem={renderCarouselItem}
        keyExtractor={keyExtractor}
        getItemLayout={pageLayout(pageWidth)}
        initialScrollIndex={startIndex}
        horizontal
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        decelerationRate="fast"
        snapToInterval={pageWidth}
        snapToAlignment="start"
        ListFooterComponent={<Spacer spacing={16} horizontal />}
        bounces={data.length > 1}
      />
      {showDots && data.length > 1 && (
        <>
          <Spacer spacing={8} />
          <CarouselDots length={data.length} currentIndex={currentIndex} />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  page: { paddingLeft: 16 },
});

export default ItemCarousel;
