import { useMemo, useRef } from 'react';
import type { View } from 'react-native';
import { Easing, makeMutable, withTiming, type SharedValue } from 'react-native-reanimated';

type Point = { x: number; y: number };

/** A flight start: window coordinates, px per seat-SVG unit, and dot colour. */
export type FlightLaunch = Point & { unit: number; color: string };

/** One flight, in the overlay's (SectionPicker root's) coordinate space. */
export type SeatFlight = {
  id: number;
  /** Start (seat centre) and end (bag centre). */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** Screen pixels per seat-grid SVG unit at launch (includes zoom). */
  unit: number;
  color: string;
};

/** Flights that can be in the air at once (each lasts ~650ms). */
export const FLIGHT_POOL_SIZE = 6;
const PULSE_MS = 480;

/** Plays the lilac pulse around the bag. Callable from JS or the UI thread. */
export function playBagPulse(pulse: SharedValue<number>) {
  'worklet';
  pulse.value = 0;
  pulse.value = withTiming(1, { duration: PULSE_MS, easing: Easing.out(Easing.cubic) });
}

export type FlyToBag = ReturnType<typeof useFlyToBag>;

/**
 * The "seat flies into the bag" animation, without React renders.
 *
 * The flying dots are a fixed pool, always mounted (FlyingSeatsLayer). A launch
 * writes the flight into a free slot's shared value; the dot picks it up on the UI
 * thread, flies, and on landing plays the bag pulse — also on the UI thread. So a
 * busy JS thread (the re-render after a seat tap) can neither delay the start nor
 * the pulse.
 *
 * Seat taps, the "Select seats" button and the cart bar all report window
 * coordinates; the root's own window offset is subtracted at launch.
 *
 * The returned object is stable.
 */
export function useFlyToBag() {
  const rootRef = useRef<View>(null);
  const rootOffsetRef = useRef<Point | null>(null);
  const bagCentreRef = useRef<Point | null>(null);

  return useMemo(() => {
    const slots = Array.from({ length: FLIGHT_POOL_SIZE }, () => makeMutable<SeatFlight | null>(null));
    const pulse = makeMutable(0);
    let nextId = 0;

    return {
      rootRef,
      /** One per pooled dot. */
      slots,
      /** 0 → 1 drives the bag pulse (see CartBottomSheet). */
      pulse,

      measureRoot: () => {
        rootRef.current?.measureInWindow((x, y) => {
          rootOffsetRef.current = { x, y };
        });
      },

      handleBagLayout: (centre: Point) => {
        bagCentreRef.current = centre;
      },

      launchFlight: (p: FlightLaunch) => {
        const root = rootOffsetRef.current;
        const bag = bagCentreRef.current;
        if (!root || !bag) return;
        nextId += 1;
        // Round robin: with ~650ms flights the oldest slot is long free.
        slots[nextId % FLIGHT_POOL_SIZE].value = {
          id: nextId,
          fromX: p.x - root.x,
          fromY: p.y - root.y,
          toX: bag.x - root.x,
          toY: bag.y - root.y,
          unit: p.unit,
          color: p.color,
        };
      },

      /** Pulse without a flight (e.g. a seat was removed). */
      pulseBag: () => playBagPulse(pulse),
    };
  }, []);
}
