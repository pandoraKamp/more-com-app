import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { DOT } from '../helpers/floorplanHelper';

export type SeatFlight = {
  id: number;
  /** Start (seat centre) and end (bag centre), in the overlay's coordinate space. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** Screen pixels per seat-grid SVG unit at the moment of the tap (includes zoom). */
  unit: number;
  color: string;
};

type Props = {
  flight: SeatFlight;
  onArrive: (id: number) => void;
};

const FLIGHT_MS = 650;
// How high the arc rises above the straight line between seat and bag.
const MIN_ARC_H = 60;
const MAX_ARC_H = 160;
const ARC_H_PER_DISTANCE = 0.35;

/**
 * A copy of a selected seat dot that flies from the seat to the cart's bag icon
 * along an upward elliptical arc, on the UI thread.
 *
 * Drawn to match SeatGrid's selected seat: a filled dot (r = DOT/2, 1-unit stroke)
 * inside a ring (r = DOT/2 + 2, 1-unit stroke), with a 1-unit gap between them.
 */
const FlyingSeatDot: React.FC<Props> = ({ flight, onArrive }) => {
  const { id, fromX, fromY, toX, toY, unit, color } = flight;
  const progress = useSharedValue(0);

  // Outer edge of the ring's stroke: r = DOT/2 + 2 + 0.5. Dot including its stroke: r = DOT/2 + 0.5.
  const ringD = (DOT + 5) * unit;
  const dotD = (DOT + 1) * unit;

  // Arc height scales with the distance travelled, within sensible bounds.
  const arcH = Math.min(
    MAX_ARC_H,
    Math.max(MIN_ARC_H, Math.hypot(toX - fromX, toY - fromY) * ARC_H_PER_DISTANCE),
  );

  useEffect(() => {
    // Linear progress: the cosine terms below already ease in and out.
    progress.value = withTiming(1, { duration: FLIGHT_MS, easing: Easing.linear }, (finished) => {
      if (finished) runOnJS(onArrive)(id);
    });
    // One flight per mount; the parent removes it on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animStyle = useAnimatedStyle(() => {
    // Half-ellipse lifted above the seat->bag line: travel along the line eases in
    // and out, while a sine bump of height arcH is subtracted from y. At t=0 the
    // velocity is straight up and at t=1 straight down, so the dot always rises
    // first and drops into the bag, wherever the seat is relative to the bag.
    const a = progress.value * Math.PI;
    const along = (1 - Math.cos(a)) / 2;
    const x = fromX + (toX - fromX) * along;
    const y = fromY + (toY - fromY) * along - arcH * Math.sin(a);
    return {
      transform: [
        { translateX: x - ringD / 2 },
        { translateY: y - ringD / 2 },
        // Shrinks slightly as it's absorbed into the bag.
        { scale: 1 - 0.3 * progress.value },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        { width: ringD, height: ringD, borderRadius: ringD / 2, borderWidth: unit, borderColor: color },
        animStyle,
      ]}
    >
      <View style={{ width: dotD, height: dotD, borderRadius: dotD / 2, backgroundColor: color }} />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/** All in-flight dots, above everything; never intercepts touches. */
export const FlyingSeatsLayer: React.FC<{ flights: SeatFlight[]; onArrive: (id: number) => void }> = ({
  flights,
  onArrive,
}) =>
  flights.length > 0 ? (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {flights.map((f) => (
        <FlyingSeatDot key={f.id} flight={f} onArrive={onArrive} />
      ))}
    </View>
  ) : null;

export default FlyingSeatDot;
