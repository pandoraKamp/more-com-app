import React, { useRef, useEffect } from 'react';
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { StyleSheet, Text, Platform, Image, View } from 'react-native';

import { Theme } from '@theme';

const ClusterMarker = React.memo(
  ({ pointCount, selected, imageUrl }: { pointCount: number; selected: boolean; imageUrl: string }) => {
    const scale = useSharedValue(1);
    const is3Digit = pointCount.toString().length === 3;
    const size = selected ? 56 : 40;
    const borderRadius = size / 2;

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
            height: size,
            width: size,
            borderRadius: borderRadius,
            borderColor: selected ? Theme.colors.purple[500] : Theme.colors.white,
            overflow: 'hidden',
          },
          Platform.OS === 'android' ? {} : { animatedStyle },
        ]}
      >
        <Image source={{ uri: imageUrl }} style={{ height: size, width: size, borderRadius }} />
        <View style={[styles.overlay, { height: size, width: size, borderRadius }]} />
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
  overlay: {
    position: 'absolute',
    backgroundColor: Theme.colors.darkBlue[900],
    opacity: 0.6,
  },
  clusterText: {
    position: 'absolute',
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.h6,
    fontFamily: Theme.fonts.fontFamily.semibold,
    zIndex: 10,
    textAlign: 'center',
  },
});

export default ClusterMarker;
