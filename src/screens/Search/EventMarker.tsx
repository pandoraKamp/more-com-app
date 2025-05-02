import React, { useEffect } from 'react';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { StyleSheet } from 'react-native';

import { Theme } from '@theme';

const EventMarker = React.memo(
  ({ selected }: { selected: boolean }) => {
    const scale = useSharedValue(1);

    useEffect(() => {
      if (selected) {
        scale.value = withTiming(1.2, { duration: 100 }, (finished) => {
          if (finished) {
            scale.value = withTiming(1, { duration: 100 });
          }
        });
      }
    }, [selected]);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    return (
      <Animated.View
        collapsable={false}
        style={[styles.customMarker, selected && styles.selectedMarker, animatedStyle]}
      />
    );
  },
  (prev, next) => prev.selected === next.selected,
);

const styles = StyleSheet.create({
  customMarker: {
    height: 15,
    width: 15,
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 7.5,
  },
  selectedMarker: {
    height: 24,
    width: 24,
    backgroundColor: Theme.colors.purple[900],
    borderRadius: 12,
  },
});

export default EventMarker;
