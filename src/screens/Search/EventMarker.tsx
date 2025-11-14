import React, { useCallback, useEffect } from 'react';
import { StyleSheet, View, Platform } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withSequence } from 'react-native-reanimated';
import FastImage from 'react-native-fast-image';

import { Theme } from '@theme';

const EventMarker = React.memo(
  ({ selected, imageUrl, onLoadEnd }: { selected: boolean; imageUrl: string; onLoadEnd?: () => void }) => {
    const size = selected ? 56 : 40;
    const borderRadius = size / 2;
    const scale = useSharedValue(1);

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

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
    }));

    const handleLoadEnd = useCallback(() => {
      onLoadEnd?.();
    }, [onLoadEnd]);

    const handleError = useCallback(() => {
      console.log('Event marker image failed to load:', imageUrl);
      // Still call onLoadEnd to stop tracking view changes
      onLoadEnd?.();
    }, [imageUrl, onLoadEnd]);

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

    return (
      <MarkerContainer style={Platform.OS === 'ios' ? [...containerStyle, animatedStyle] : containerStyle}>
        {imageUrl ? (
          <FastImage
            source={{ uri: imageUrl, priority: FastImage.priority.high }}
            style={{ height: size, width: size, borderRadius: borderRadius }}
            resizeMode={FastImage.resizeMode.cover}
            onLoadEnd={handleLoadEnd}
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
