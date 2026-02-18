import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Platform } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import FastImage from 'react-native-fast-image';
import Svg, { Image as SvgImage } from 'react-native-svg';

import { Theme } from '@theme';

const EventMarker = React.memo(
  ({ selected, imageUrl, onLoadEnd }: { selected: boolean; imageUrl: string; onLoadEnd?: () => void }) => {
    // On iOS: base size is 40px, scale animates to 1.4 when selected (40 * 1.4 = 56px)
    // On Android: size changes directly from 40 to 56
    const baseSize = 40;
    const size = Platform.OS === 'ios' ? baseSize : (selected ? 56 : 40);
    const borderRadius = Platform.OS === 'ios' ? baseSize / 2 : size / 2;
    const scale = useSharedValue(1);
    const loadEndCalledRef = useRef(false);

    useEffect(() => {
      if (Platform.OS === 'ios') {
        scale.value = withTiming(selected ? 1.4 : 1, {
          duration: 200,
          easing: Easing.out(Easing.ease),
        });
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
        overflow: 'hidden' as const,
      },
    ];

    const MarkerContainer = Platform.OS === 'ios' ? Animated.View : View;

    const handleLoadEnd = () => {
      if (!loadEndCalledRef.current) {
        loadEndCalledRef.current = true;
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
      if (!loadEndCalledRef.current) {
        loadEndCalledRef.current = true;
        onLoadEnd?.();
      }
    };

    const borderWidth = 2;
    const innerSize = size - borderWidth * 2;
    const innerRadius = innerSize / 2;

    const imageStyle = {
      height: innerSize,
      width: innerSize,
      borderRadius: innerRadius,
    };

    const renderImage = () => {
      if (!imageUrl) return null;

      if (Platform.OS === 'android') {
        return (
          <Svg width={size} height={size}>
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
  (prevProps, nextProps) =>
    prevProps.selected === nextProps.selected && prevProps.imageUrl === nextProps.imageUrl,
);

const styles = StyleSheet.create({
  marker: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
});

export default EventMarker;
