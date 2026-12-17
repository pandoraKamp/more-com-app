import { useMemo, useRef, type RefObject } from 'react';
import type { View } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';

import type { OverviewSeat } from '../../../utils/tellerParser';
import { DOT, STEP } from './floorplanHelper';
import { RING_PAD, isTappableSeat, seatCentre, seatColour } from '../components/SeatGridLayers';

export type SeatAddedEvent = { x: number; y: number; unit: number; color: string };

type Params = {
  seats: OverviewSeat[];
  /** Screen px per SVG unit at zoom 1. */
  scale: number;
  zoomScale: SharedValue<number>;
  /** The view the tap gesture is attached to (measured for the fly-to-bag start). */
  gridViewRef: RefObject<View | null>;
  zoneColor: Record<number, string>;
  selectedZoneId: number | null;
  selectedSeatIds: Set<number>;
  /** False once the order's ticket limit is reached: taps can then only remove seats. */
  canAddSeats: boolean;
  onSeatToggle: (seatId: number) => void;
  onSeatAdded?: (e: SeatAddedEvent) => void;
  onSeatRemoved?: () => void;
};

/**
 * One tap gesture for the whole seat grid, instead of an onPress per <Circle>.
 *
 * A per-circle hit area is just the dot (a few pixels on Android once scaled to
 * fit); here a tap snaps to the nearest grid cell, so each seat owns its whole
 * STEP x STEP cell. Tap coordinates are in the grid view's own space, so zoom and
 * pan are already accounted for.
 */
export function useSeatTap({
  seats,
  scale,
  zoomScale,
  gridViewRef,
  zoneColor,
  selectedZoneId,
  selectedSeatIds,
  canAddSeats,
  onSeatToggle,
  onSeatAdded,
  onSeatRemoved,
}: Params) {
  const seatByCell = useMemo(() => {
    const m = new Map<string, OverviewSeat>();
    for (const seat of seats) m.set(`${seat.rowIndex}:${seat.columnIndex}`, seat);
    return m;
  }, [seats]);

  // Seats being added, between the tap and their measurement (ignores double taps).
  const pendingAddsRef = useRef(new Set<number>());

  /** The seat whose cell contains view point (x, y), if any. */
  const seatAt = (x: number, y: number) => {
    // The viewBox starts at (-RING_PAD, -RING_PAD): padding on every side
    const gx = x / scale - RING_PAD;
    const gy = y / scale - RING_PAD;
    const col = Math.round((gx - DOT / 2) / STEP) + 1;
    const row = Math.round((gy - DOT / 2) / STEP) + 1;
    return seatByCell.get(`${row}:${col}`);
  };

  const handleTap = (x: number, y: number) => {
    const seat = seatAt(x, y);
    if (!seat || !isTappableSeat(seat)) return;
    if (selectedZoneId != null && seat.zoneId !== selectedZoneId) return;

    const { seatId } = seat;
    if (pendingAddsRef.current.has(seatId)) return;

    const adding = !selectedSeatIds.has(seatId);
    if (adding && !canAddSeats) return;
    const gridView = gridViewRef.current;
    if (!adding || !onSeatAdded || !gridView) {
      onSeatToggle(seatId);
      if (!adding) onSeatRemoved?.();
      return;
    }

    // Measure first, then select and launch together: the seat is measured before
    // the selection starts moving the grid (the drawer collapses), and the selected
    // seat and its flying copy appear in the same frame.
    // measureInWindow gives the view's top-left after transforms (zoom/pan) but its
    // *size* untransformed on Android, so the zoom factor comes from zoomScale.
    const { cx, cy } = seatCentre(seat);
    const unit = scale * zoomScale.value;
    const color = seatColour(seat, zoneColor);
    pendingAddsRef.current.add(seatId);
    gridView.measureInWindow((wx, wy) => {
      pendingAddsRef.current.delete(seatId);
      onSeatToggle(seatId);
      onSeatAdded({ x: wx + (cx + RING_PAD) * unit, y: wy + (cy + RING_PAD) * unit, unit, color });
    });
  };

  // Fails as soon as the finger moves >10px, so pan/pinch on the outer detector win.
  return Gesture.Tap()
    .maxDistance(10)
    .runOnJS(true)
    .onEnd((e, success) => {
      if (success) handleTap(e.x, e.y);
    });
}
