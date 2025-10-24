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
        style={[styles.markerWrapper, selected && styles.selectedWrapper, animatedStyle]}
      >
        <Animated.View style={[styles.customMarker, selected && styles.selectedMarker]} />
      </Animated.View>
    );
  },
  (prev, next) => prev.selected === next.selected,
);

const styles = StyleSheet.create({
  markerWrapper: {
    height: 16,
    width: 16,
    alignSelf: 'center',
  },
  selectedWrapper: {
    height: 24,
    width: 24,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
  },
  customMarker: {
    height: 16,
    width: 16,
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 12,
  },
  selectedMarker: {
    height: 24,
    width: 24,
    backgroundColor: Theme.colors.purple[900],
    borderRadius: 12,
  },
});

export default EventMarker;
