import React, { useEffect, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useT } from '@transifex/react';

import PriceField from '@components/fields/PriceField';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { priceCurvePath, type PricePoint } from '@utils/priceCurve';

export type PriceRange = [number, number];

type Props = {
  /** Available seats per price; drawn as a smoothed curve. */
  points: PricePoint[];
  min: number;
  max: number;
  value: PriceRange;
  onChange: (value: PriceRange) => void;
  currency: string;
  /** Inputs to use for the min/max fields — BottomSheetTextInput inside a bottom sheet. */
  inBottomSheet?: boolean;
};

const CURVE_H = 72;
const THUMB = 28;
const R = THUMB / 2;
const TRACK_H = 2;

const TRACK = Theme.colors.darkBlue[900];
// The curve outside the selected range.
const CURVE_MUTED = Theme.colors.purple[50];

const Grip = () => (
  <View style={styles.grip}>
    <View style={styles.gripBar} />
    <View style={styles.gripBar} />
  </View>
);

/**
 * Price range picker: the seat-price curve, a two-handle slider under it and
 * min/max fields. Handles snap to whole prices and can't cross.
 */
const PriceRangeSlider: React.FC<Props> = ({ points, min, max, value, onChange, currency, inBottomSheet }) => {
  const t = useT();
  const [width, setWidth] = useState(0);
  const usable = Math.max(width - 2 * R, 1);
  const span = Math.max(max - min, 1);

  const xLo = useSharedValue(R);
  const xHi = useSharedValue(R);
  const dragStart = useSharedValue(0);

  const priceToX = (p: number) => R + ((p - min) / span) * usable;

  // Follow value changes from outside (the fields, a reset) and width changes.
  useEffect(() => {
    if (width === 0) return;
    xLo.value = priceToX(value[0]);
    xHi.value = priceToX(value[1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value[0], value[1], width, min, max]);

  const path = useMemo(
    () => priceCurvePath(points, min, max, { width, height: CURVE_H, inset: R }),
    [points, min, max, width],
  );

  const makeGesture = (self: SharedValue<number>, isLow: boolean) =>
    Gesture.Pan()
      .hitSlop({ top: 12, bottom: 12, left: 12, right: 12 })
      .activeOffsetX([-2, 2])
      .onStart(() => {
        dragStart.value = self.value;
      })
      .onUpdate((e) => {
        const lowerBound = isLow ? R : xLo.value;
        const upperBound = isLow ? xHi.value : R + usable;
        const raw = Math.min(Math.max(dragStart.value + e.translationX, lowerBound), upperBound);
        const price = Math.round(min + ((raw - R) / usable) * span);
        const snapped = R + ((price - min) / span) * usable;
        if (snapped === self.value) return;
        self.value = snapped;
        const lo = isLow ? price : Math.round(min + ((xLo.value - R) / usable) * span);
        const hi = isLow ? Math.round(min + ((xHi.value - R) / usable) * span) : price;
        runOnJS(onChange)([lo, hi]);
      });

  const loGesture = makeGesture(xLo, true);
  const hiGesture = makeGesture(xHi, false);

  const loThumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: xLo.value - R }] }));
  const hiThumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: xHi.value - R }] }));
  // The gradient curve is shown through a window between the handles; its content
  // is shifted back by the same amount so it stays aligned with the grey curve.
  const windowStyle = useAnimatedStyle(() => ({ left: xLo.value, width: Math.max(xHi.value - xLo.value, 0) }));
  const windowContentStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -xLo.value }] }));

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View>
      <View style={styles.slider} onLayout={onLayout}>
        {width > 0 ? (
          <>
            <Svg width={width} height={CURVE_H} style={styles.curve}>
              <Path d={path} fill={CURVE_MUTED} />
            </Svg>
            <Animated.View style={[styles.window, windowStyle]} pointerEvents="none">
              <Animated.View style={[{ width }, windowContentStyle]}>
                <Svg width={width} height={CURVE_H}>
                  <Defs>
                    <LinearGradient id="priceCurve" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor={Theme.colors.purple[500]} />
                      <Stop offset="1" stopColor={Theme.colors.purple[100]} />
                    </LinearGradient>
                  </Defs>
                  <Path d={path} fill="url(#priceCurve)" />
                </Svg>
              </Animated.View>
            </Animated.View>
            <View style={[styles.track, { width }]} />
            <GestureDetector gesture={loGesture}>
              <Animated.View style={[styles.thumb, loThumbStyle]}>
                <Grip />
              </Animated.View>
            </GestureDetector>
            <GestureDetector gesture={hiGesture}>
              <Animated.View style={[styles.thumb, hiThumbStyle]}>
                <Grip />
              </Animated.View>
            </GestureDetector>
          </>
        ) : null}
      </View>
      <Spacer spacing={24} />
      <View style={styles.fields}>
        <PriceField
          label={t('Minimum')}
          value={value[0]}
          currency={currency}
          inBottomSheet={inBottomSheet}
          style={styles.field}
          onCommit={(n) => onChange([Math.min(Math.max(n, min), value[1]), value[1]])}
        />
        <Spacer spacing={16} horizontal />
        <PriceField
          label={t('Maximum')}
          value={value[1]}
          currency={currency}
          inBottomSheet={inBottomSheet}
          style={styles.field}
          onCommit={(n) => onChange([value[0], Math.max(Math.min(n, max), value[0])])}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  slider: {
    height: CURVE_H + R,
  },
  curve: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  window: {
    position: 'absolute',
    top: 0,
    height: CURVE_H,
    overflow: 'hidden',
  },
  track: {
    position: 'absolute',
    left: 0,
    top: CURVE_H - TRACK_H / 2,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    backgroundColor: TRACK,
  },
  thumb: {
    position: 'absolute',
    top: CURVE_H - R,
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: R,
    backgroundColor: TRACK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grip: {
    flexDirection: 'row',
    gap: 3,
  },
  gripBar: {
    width: 2,
    height: 10,
    borderRadius: 1,
    backgroundColor: Theme.colors.white,
  },
  fields: {
    flexDirection: 'row',
  },
  field: {
    flex: 1,
  },
});

export default PriceRangeSlider;
