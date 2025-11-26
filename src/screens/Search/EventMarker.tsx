import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Platform } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withSequence } from 'react-native-reanimated';
import FastImage from 'react-native-fast-image';

import { Theme } from '@theme';

const EventMarker = React.memo(
  ({ selected, imageUrl, onLoadEnd }: { selected: boolean; imageUrl: string; onLoadEnd?: () => void }) => {
    const size = selected ? 56 : 40;
    const borderRadius = size / 2;
    const scale = useSharedValue(1);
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

    // Immediate callback for cached images and fallback timeout
    // This is critical for deeplink scenarios where images might be cached or slow to load
    useEffect(() => {
      if (imageUrl && !loadEndCalledRef.current) {
        console.log('[EventMarker] Setting timeout');
        // For cached images, call immediately
        const immediateTimeout = setTimeout(() => {
          if (!loadEndCalledRef.current) {
            console.log('[EventMarker] Timeout fired');
            loadEndCalledRef.current = true;
            onLoadEnd?.();
          }
        }, 100); // Very short delay to allow onLoad to fire first if it's going to

        return () => clearTimeout(immediateTimeout);
      }
    }, [imageUrl, onLoadEnd]);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const containerStyle = [
      styles.marker,
      {
        height: size,
        width: size,
        borderRadius: borderRadius,
        borderColor: selected ? Theme.colors.purple[500] : Theme.colors.white,
      },
    ];

    const MarkerContainer = Platform.OS === 'ios' ? Animated.View : View;

    const handleLoadEnd = () => {
      if (!loadEndCalledRef.current) {
        loadEndCalledRef.current = true;
        onLoadEnd?.();
      }
    };

    const handleError = () => {
      console.log('Event marker image failed to load:', imageUrl);
      // Still call onLoadEnd to stop tracking view changes
      if (!loadEndCalledRef.current) {
        loadEndCalledRef.current = true;
        onLoadEnd?.();
      }
    };

    return (
      <MarkerContainer style={Platform.OS === 'ios' ? [...containerStyle, animatedStyle] : containerStyle}>
        {imageUrl ? (
          <FastImage
            source={{ uri: imageUrl, priority: FastImage.priority.high }}
            style={{ height: size, width: size, borderRadius: borderRadius }}
            resizeMode={FastImage.resizeMode.cover}
            onLoad={handleLoadEnd}
            onError={handleError}
          />
        ) : null}
      </MarkerContainer>
    );
  },
);

const styles = StyleSheet.create({
  marker: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    overflow: 'hidden',
  },
});

export default EventMarker;
