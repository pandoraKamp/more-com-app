import { useState } from 'react';
import { Gesture } from 'react-native-gesture-handler';
// eslint-disable-next-line deprecation/deprecation
import { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const MIN_SCALE = 1;
const MAX_SCALE = 4;

type Options = {
  contentW: number;
  contentH: number;
};

export const usePinchZoom = ({ contentW, contentH }: Options) => {
  const zoomScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedScale = useSharedValue(1);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const [isZoomed, setIsZoomed] = useState(false);

  const clamp = (tx: number, ty: number, s: number) => {
    'worklet';
    const maxX = (contentW * (s - 1)) / 2;
    const maxY = (contentH * (s - 1)) / 2;
    return {
      x: Math.min(maxX, Math.max(-maxX, tx)),
      y: Math.min(maxY, Math.max(-maxY, ty)),
    };
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      'worklet';
      zoomScale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, savedScale.value * e.scale));

    })
    .onEnd(() => {
      'worklet';
      savedScale.value = zoomScale.value;
      if (zoomScale.value <= 1.05) {
        zoomScale.value = withTiming(1, { duration: 200 });
        translateX.value = withTiming(0, { duration: 200 });
        translateY.value = withTiming(0, { duration: 200 });
        savedScale.value = 1;
        savedX.value = 0;
        savedY.value = 0;
        runOnJS(setIsZoomed)(false);
      } else {
        runOnJS(setIsZoomed)(true);
      }
    });

  const panGesture = Gesture.Pan()
    .minDistance(10)
    .onUpdate((e) => {
      'worklet';
      if (savedScale.value <= 1) return;
      const clamped = clamp(savedX.value + e.translationX, savedY.value + e.translationY, savedScale.value);
      translateX.value = clamped.x;
      translateY.value = clamped.y;
    })
    .onEnd((e) => {
      'worklet';
      if (savedScale.value <= 1) return;
      const clamped = clamp(savedX.value + e.translationX, savedY.value + e.translationY, savedScale.value);
      savedX.value = clamped.x;
      savedY.value = clamped.y;
    });

  const gesture = Gesture.Simultaneous(pinchGesture, panGesture);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: zoomScale.value },
    ],
  }));

  const resetZoom = () => {
    zoomScale.value = withTiming(1, { duration: 250 });
    translateX.value = withTiming(0, { duration: 250 });
    translateY.value = withTiming(0, { duration: 250 });
    savedScale.value = 1;
    savedX.value = 0;
    savedY.value = 0;
    setIsZoomed(false);
  };

  return { gesture, animStyle, isZoomed, resetZoom, zoomScale };
};
