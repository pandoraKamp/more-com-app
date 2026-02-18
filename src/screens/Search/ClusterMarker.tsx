import React, { useEffect, useRef } from 'react';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { StyleSheet, Text, View, Platform } from 'react-native';
import FastImage from 'react-native-fast-image';
import Svg, { Image as SvgImage } from 'react-native-svg';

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
    // On iOS: base size is 40px, scale animates to 1.4 when selected (40 * 1.4 = 56px)
    // On Android: size changes directly from 40 to 56
    const baseSize = 40;
    const scale = useSharedValue(1);
    const size = Platform.OS === 'ios' ? baseSize : (selected ? 56 : 40);
    const borderRadius = Platform.OS === 'ios' ? baseSize / 2 : size / 2;
    const loadEndCalledRef = useRef(false);

    useEffect(() => {
      if (Platform.OS === 'ios') {
        // Single smooth animation: 1.0 (40px) -> 1.4 (56px) when selected
        // Using withTiming instead of withSpring to avoid bounce/overshoot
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

    // Image fills the content area inside the border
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
      <ClusterContainer style={Platform.OS === 'ios' ? [...containerStyle, animatedStyle] : containerStyle}>
        {renderImage()}
        <View style={[styles.overlay, { height: innerSize, width: innerSize, borderRadius: innerRadius }]} />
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
    left: 0,
    right: 0,
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.h6,
    fontFamily: Theme.fonts.fontFamily.semibold,
    zIndex: 10,
    textAlign: 'center',
  },
});

export default ClusterMarker;
