import React, { useEffect, useRef } from 'react';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withSequence } from 'react-native-reanimated';
import { StyleSheet, Text, View, Platform } from 'react-native';
import FastImage from 'react-native-fast-image';

import { Theme } from '@theme';

const ClusterMarker = React.memo(
  ({
    pointCount,
    selected,
    imageUrl,
    onLoadEnd,
  }: {
    pointCount: number;
    selected: boolean;
    imageUrl: string;
    onLoadEnd?: () => void;
  }) => {
    const scale = useSharedValue(1);
    const is3Digit = pointCount.toString().length === 3;
    const size = selected ? 56 : 40;
    const borderRadius = size / 2;
    const loadEndCalledRef = useRef(false);

    useEffect(() => {
      if (Platform.OS === 'ios') {
        if (selected) {
          scale.value = withSequence(
            withSpring(1.4, {
              damping: 15,
              stiffness: 150,
            }),
            withSpring(1, {
              damping: 15,
              stiffness: 150,
            }),
          );
        } else {
          scale.value = withSpring(1);
        }
      }
    }, [selected]);

    // Reset loadEndCalled when imageUrl changes (e.g., when navigating back to screen)
    useEffect(() => {
      loadEndCalledRef.current = false;
    }, [imageUrl]);

    // Fallback timeout for images that take too long or fail to load
    // Critical for low-end Android devices with slow network
    // Increased to 500ms to give sufficient time for image loading
    useEffect(() => {
      if (imageUrl && !loadEndCalledRef.current) {
        const fallbackTimeout = setTimeout(() => {
          if (!loadEndCalledRef.current) {
            loadEndCalledRef.current = true;
            onLoadEnd?.();
          }
        }, 500); // 500ms allows time for slow networks while preventing indefinite tracking

        return () => clearTimeout(fallbackTimeout);
      }
    }, [imageUrl, onLoadEnd]);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const handleLoadEnd = () => {
      if (!loadEndCalledRef.current) {
        loadEndCalledRef.current = true;
        onLoadEnd?.();
      }
    };

    const handleError = () => {
      // Still call onLoadEnd to stop tracking view changes
      if (!loadEndCalledRef.current) {
        loadEndCalledRef.current = true;
        onLoadEnd?.();
      }
    };

    const containerStyle = [
      styles.cluster,
      {
        height: size,
        width: size,
        borderRadius: borderRadius,
        borderColor: selected ? Theme.colors.purple[500] : Theme.colors.white,
        overflow: 'hidden' as const,
      },
    ];

    const ClusterContainer = Platform.OS === 'ios' ? Animated.View : View;

    return (
      <ClusterContainer style={Platform.OS === 'ios' ? [...containerStyle, animatedStyle] : containerStyle}>
        {imageUrl ? (
          <FastImage
            source={{ uri: imageUrl, priority: FastImage.priority.high }}
            style={{ height: size, width: size, borderRadius }}
            resizeMode={FastImage.resizeMode.cover}
            onLoadEnd={handleLoadEnd}
            onError={handleError}
          />
        ) : null}
        <View style={[styles.overlay, { height: size, width: size, borderRadius }]} />
        <Text style={styles.clusterText} allowFontScaling={false}>{pointCount}</Text>
      </ClusterContainer>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.pointCount === nextProps.pointCount &&
      prevProps.selected === nextProps.selected &&
      prevProps.imageUrl === nextProps.imageUrl
    );
  },
);

const styles = StyleSheet.create({
  cluster: {
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: Theme.colors.white,
    borderWidth: 2,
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
