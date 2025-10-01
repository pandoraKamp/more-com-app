import React, { useRef, useEffect } from 'react';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { StyleSheet, Text, Platform } from 'react-native';

import { Theme } from '@theme';

const ClusterMarker = React.memo(
  ({ pointCount, selected }: { pointCount: number; selected: boolean }) => {
    const scale = useSharedValue(1);
    const is3Digit = pointCount.toString().length === 3;

    useEffect(() => {
      if (selected) {
        scale.value = withTiming(1.5, { duration: 100 }, (finished) => {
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
        style={[
          styles.cluster,
          {
            backgroundColor: selected ? Theme.colors.purple[900] : Theme.colors.purple[500],
            height: is3Digit ? 28 : 22,
            width: is3Digit ? 28 : 22,
            borderRadius: is3Digit ? 14 : 11,
          },
          Platform.OS === 'android' ? {} : { animatedStyle },
        ]}
      >
        <Text style={styles.clusterText}>{pointCount}</Text>
      </Animated.View>
    );
  },
  (prevProps, nextProps) => {
    return prevProps.pointCount === nextProps.pointCount && prevProps.selected === nextProps.selected;
  },
);

const styles = StyleSheet.create({
  cluster: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Theme.colors.white,
  },
  clusterText: {
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
});

export default ClusterMarker;
