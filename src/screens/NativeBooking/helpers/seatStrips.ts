import type { SeatOverview } from '../../../utils/tellerParser';

/** A run of adjacent seats in one row and one zone, drawn as a single bar. */
export type SeatStrip = { row: number; colStart: number; colEnd: number; zoneId: number };

// Per venue, shared by every row's thumbnail: computed once, not per row/render.
const stripCache = new WeakMap<SeatOverview, SeatStrip[]>();

/**
 * Merges each row's consecutive seats of the same zone into strips. At thumbnail
 * size a seat is narrower than a pixel, so this looks the same as one rect per
 * seat while drawing a few hundred SVG nodes instead of one per seat — every row
 * of the section list draws its own thumbnail.
 */
export function seatStrips(seatOverview: SeatOverview): SeatStrip[] {
  const cached = stripCache.get(seatOverview);
  if (cached) return cached;

  const seats = seatOverview.seats
    .filter((seat) => seat.status !== 'na')
    .sort((a, b) => a.rowIndex - b.rowIndex || a.columnIndex - b.columnIndex);

  const strips: SeatStrip[] = [];
  let current: SeatStrip | null = null;
  for (const seat of seats) {
    const continues =
      current &&
      current.row === seat.rowIndex &&
      current.zoneId === seat.zoneId &&
      current.colEnd + 1 === seat.columnIndex; // an aisle (gap) starts a new strip
    if (continues) {
      current!.colEnd = seat.columnIndex;
    } else {
      current = { row: seat.rowIndex, colStart: seat.columnIndex, colEnd: seat.columnIndex, zoneId: seat.zoneId };
      strips.push(current);
    }
  }

  stripCache.set(seatOverview, strips);
  return strips;
}
