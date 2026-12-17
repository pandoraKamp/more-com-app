import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { DOT } from '../helpers/floorplanHelper';
import { playBagPulse, type FlyToBag, type SeatFlight } from '../helpers/useFlyToBag';

export type { SeatFlight };

const FLIGHT_MS = 650;
// How high the arc rises above the straight line between seat and bag.
const MIN_ARC_H = 60;
const MAX_ARC_H = 160;
const ARC_H_PER_DISTANCE = 0.35;

// The dot is laid out once at this size and scaled to the seat's on-screen size,
// so a launch never changes layout. Proportions match SeatGrid's selected seat:
// a ring (outer edge r = DOT/2 + 2.5, 1-unit stroke) around a filled dot
// (r = DOT/2 + 0.5), i.e. ring Ø = DOT + 5 units, dot Ø = DOT + 1 units.
const BASE_RING = 24;
const BASE_UNIT = BASE_RING / (DOT + 5);
const BASE_DOT = (DOT + 1) * BASE_UNIT;

type Props = {
  slot: SharedValue<SeatFlight | null>;
  pulse: SharedValue<number>;
};

/**
 * One pooled flying dot: idle and invisible until a flight is written to its slot,
 * then flies from the seat to the bag along an upward elliptical arc and pulses
 * the bag on landing. Entirely on the UI thread.
 */
const PooledFlyingDot: React.FC<Props> = React.memo(({ slot, pulse }) => {
  const progress = useSharedValue(1);

  // A new flight in the slot: (re)start from the seat.
  useAnimatedReaction(
    () => slot.value?.id,
    (id, prevId) => {
      if (id == null || id === prevId) return;
      progress.value = 0;
      // Linear progress: the cosine terms below already ease in and out.
      progress.value = withTiming(1, { duration: FLIGHT_MS, easing: Easing.linear }, (finished) => {
        if (!finished) return; // superseded by a newer flight in this slot
        playBagPulse(pulse);
      });
    },
  );

  const ringStyle = useAnimatedStyle(() => {
    const f = slot.value;
    const t = progress.value;
    if (!f || t >= 1) return { opacity: 0, transform: [{ translateX: -1000 }] };

    // Half-ellipse lifted above the seat->bag line: travel along the line eases in
    // and out, while a sine bump of height arcH is subtracted from y. At t=0 the
    // velocity is straight up and at t=1 straight down, so the dot always rises
    // first and drops into the bag, wherever the seat is relative to the bag.
    const arcH = Math.min(
      MAX_ARC_H,
      Math.max(MIN_ARC_H, Math.hypot(f.toX - f.fromX, f.toY - f.fromY) * ARC_H_PER_DISTANCE),
    );
    const a = t * Math.PI;
    const along = (1 - Math.cos(a)) / 2;
    const x = f.fromX + (f.toX - f.fromX) * along;
    const y = f.fromY + (f.toY - f.fromY) * along - arcH * Math.sin(a);
    return {
      borderColor: f.color,
      // Fades as it drops into the bag.
      opacity: interpolate(t, [0, 0.8, 1], [1, 1, 0]),
      transform: [
        { translateX: x - BASE_RING / 2 },
        { translateY: y - BASE_RING / 2 },
        // Seat size on screen, shrinking slightly as it's absorbed into the bag.
        { scale: (f.unit / BASE_UNIT) * (1 - 0.3 * t) },
      ],
    };
  });

  const dotStyle = useAnimatedStyle(() => ({ backgroundColor: slot.value?.color ?? 'transparent' }));

  return (
    <Animated.View pointerEvents="none" style={[styles.ring, ringStyle]}>
      <Animated.View style={[styles.dot, dotStyle]} />
    </Animated.View>
  );
});

/** The pool of flying dots, above everything; never intercepts touches. */
export const FlyingSeatsLayer: React.FC<{ flyToBag: FlyToBag }> = React.memo(({ flyToBag }) => (
  <View style={StyleSheet.absoluteFill} pointerEvents="none">
    {flyToBag.slots.map((slot, i) => (
      <PooledFlyingDot key={i} slot={slot} pulse={flyToBag.pulse} />
    ))}
  </View>
));

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: BASE_RING,
    height: BASE_RING,
    borderRadius: BASE_RING / 2,
    borderWidth: BASE_UNIT,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0,
  },
  dot: {
    width: BASE_DOT,
    height: BASE_DOT,
    borderRadius: BASE_DOT / 2,
  },
});
