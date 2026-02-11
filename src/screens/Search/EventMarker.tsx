import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Platform } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withSequence } from 'react-native-reanimated';
import FastImage from 'react-native-fast-image';
import Svg, { Image as SvgImage } from 'react-native-svg';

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

    // Fallback timeout for images that take too long or fail to load
    // This ensures tracksViewChanges gets disabled even if onLoad never fires
    useEffect(() => {
      if (imageUrl && !loadEndCalledRef.current) {
        // Reduced timeout to prevent memory buildup from prolonged bitmap tracking
        // 1000ms should be sufficient for most images; slower ones may show placeholder
        const timeout = Platform.OS === 'android' ? 1000 : 500;
        const fallbackTimeout = setTimeout(() => {
          if (!loadEndCalledRef.current) {
            loadEndCalledRef.current = true;
            onLoadEnd?.();
          }
        }, timeout);

        return () => clearTimeout(fallbackTimeout);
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
        // On Android, delay the callback to give the native MapView bitmap time to update
        // FastImage.onLoadEnd fires when JS knows the image is loaded, but the
        // Android MapView marker bitmap needs additional time to re-render
        if (Platform.OS === 'android') {
          setTimeout(() => {
            onLoadEnd?.();
          }, 300);
        } else {
          onLoadEnd?.();
        }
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

    const imageStyle = {
      height: size,
      width: size,
      borderRadius: borderRadius,
      position: 'absolute' as const,
      top: 0,
      left: 0,
    };

    const renderImage = () => {
      if (!imageUrl) return null;

      if (Platform.OS === 'android') {
        return (
          <Svg width={size} height={size} style={{ position: 'absolute', top: 0, left: 0 }}>
            <SvgImage
              href={{ uri: imageUrl }}
              x={0}
              y={0}
              width={size}
              height={size}
              preserveAspectRatio="xMidYMid slice"
              onLoad={handleLoadEnd}
            />
          </Svg>
        );
      }

      return (
        <FastImage
          source={{ uri: imageUrl, priority: FastImage.priority.high }}
          style={imageStyle}
          resizeMode={FastImage.resizeMode.cover}
          onLoadEnd={handleLoadEnd}
          onError={handleError}
        />
      );
    };

    return (
      <MarkerContainer style={Platform.OS === 'ios' ? [...containerStyle, animatedStyle] : containerStyle}>
        {renderImage()}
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
