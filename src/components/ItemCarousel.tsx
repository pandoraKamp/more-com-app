import React, { useRef, useState, ReactNode } from 'react';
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
}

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
}: ItemCarouselProps<T>) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const screenWidth = useWindowDimensions().width;
  const flatListRef = useRef<FlatList>(null);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0 && viewableItems[0].index !== null) {
      const newIndex = viewableItems[0].index;
      setCurrentIndex(newIndex);
      onIndexChange?.(newIndex);
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  const renderCarouselItem = ({ item }: { item: T }) => (
    <View style={{ width: screenWidth - 32 }}>{renderItem(item)}</View>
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
        horizontal
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        decelerationRate="fast"
        snapToInterval={screenWidth - 16}
        snapToAlignment="start"
        ListHeaderComponent={<Spacer spacing={16} horizontal />}
        ListFooterComponent={<Spacer spacing={16} horizontal />}
        ItemSeparatorComponent={() => <Spacer spacing={16} horizontal />}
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

export default ItemCarousel;
