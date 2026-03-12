import React from 'react';
import { StyleSheet, View } from 'react-native';
import AnimatedDotsCarousel from 'react-native-animated-dots-carousel';

import { Theme } from '@theme';

type CarouselDotsProps = {
  length: number;
  currentIndex: number;
};

const CarouselDots = ({ length, currentIndex }: CarouselDotsProps) => {
  if (length <= 1) return null;

  // Clamp currentIndex to valid range to prevent crash when data length changes
  // while carousel animation is in progress (e.g., during loading transitions)
  const safeIndex = Math.max(0, Math.min(currentIndex, length - 1));

  return (
    <View style={styles.dotsContainer}>
      <AnimatedDotsCarousel
        length={length}
        currentIndex={safeIndex}
        maxIndicators={3}
        interpolateOpacityAndColor={true}
        activeIndicatorConfig={styles.activeDots}
        inactiveIndicatorConfig={styles.inactiveDots}
        decreasingDots={[
          {
            config: styles.mediumDots,
            quantity: 2,
          },
          {
            config: styles.smallDots,
            quantity: 1,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  dotsContainer: { alignItems: 'center' },
  activeDots: {
    color: Theme.colors.purple[500],
    margin: 3.33,
    opacity: 1,
    size: 6.66,
  },
  inactiveDots: {
    color: Theme.colors.grey[600],
    margin: 3.33,
    opacity: 1,
    size: 6.66,
  },
  mediumDots: { color: Theme.colors.grey[600], margin: 3.33, opacity: 1, size: 4.44 },
  smallDots: { color: Theme.colors.grey[600], margin: 3.33, opacity: 1, size: 2.22 },
});

export default CarouselDots;
