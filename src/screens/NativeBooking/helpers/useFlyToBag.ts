import { useCallback, useRef, useState } from 'react';
import type { View } from 'react-native';

import type { SeatFlight } from '../components/FlyingSeatDot';

type Point = { x: number; y: number };

/** A flight start: window coordinates, px per seat-SVG unit, and dot colour. */
export type FlightLaunch = Point & { unit: number; color: string };

/**
 * State for the "seat flies into the bag" animation.
 *
 * Seat taps, the "Select seats" button and the cart bar all report window
 * coordinates. Flights are drawn in an overlay positioned relative to `rootRef`,
 * so the root's own window offset is subtracted when a flight launches.
 */
export function useFlyToBag() {
  const rootRef = useRef<View>(null);
  const rootOffsetRef = useRef<Point | null>(null);
  const bagCentreRef = useRef<Point | null>(null);
  const flightIdRef = useRef(0);
  const [flights, setFlights] = useState<SeatFlight[]>([]);
  // Incrementing this plays the lilac pulse around the bag.
  const [bagPulseKey, setBagPulseKey] = useState(0);

  const measureRoot = useCallback(() => {
    rootRef.current?.measureInWindow((x, y) => {
      rootOffsetRef.current = { x, y };
    });
  }, []);

  const handleBagLayout = useCallback((centre: Point) => {
    bagCentreRef.current = centre;
  }, []);

  const launchFlight = useCallback((p: FlightLaunch) => {
    const root = rootOffsetRef.current;
    const bag = bagCentreRef.current;
    if (!root || !bag) return;
    flightIdRef.current += 1;
    const flight: SeatFlight = {
      id: flightIdRef.current,
      fromX: p.x - root.x,
      fromY: p.y - root.y,
      toX: bag.x - root.x,
      toY: bag.y - root.y,
      unit: p.unit,
      color: p.color,
    };
    setFlights((prev) => [...prev, flight]);
  }, []);

  const pulseBag = useCallback(() => setBagPulseKey((k) => k + 1), []);

  // Landing: drop the dot and pulse the bag.
  const handleFlightArrive = useCallback((id: number) => {
    setFlights((prev) => prev.filter((f) => f.id !== id));
    setBagPulseKey((k) => k + 1);
  }, []);

  return { rootRef, measureRoot, handleBagLayout, launchFlight, pulseBag, flights, bagPulseKey, handleFlightArrive };
}
