import type { OverviewSeat, SeatOverview } from '../../../utils/tellerParser';

const isFree = (seat: OverviewSeat | undefined, selectedSeatIds: Set<number>) =>
  !!seat && seat.status === 'available' && seat.seatId !== 0 && !selectedSeatIds.has(seat.seatId);

/**
 * Free seats the selection leaves stranded: a single empty seat (in `zoneId`, or in any
 * zone when no zone is selected, e.g. a flat venue before a section is chosen) with the
 * user's selection on at least one side and no free seat on either side (the other
 * side is selected, taken, an aisle or the row's end) — but only when the user had a
 * better choice: the same number of seats fits somewhere in that row, side by side,
 * without leaving a single seat empty (see hasCleanPlacement).
 *
 * Neighbours are the seats in the adjacent columns of the same row; a missing seat
 * (aisle) counts as a wall.
 */
export function findOrphanSeats(
  seatOverview: SeatOverview | null,
  selectedSeatIds: Set<number>,
  zoneId: number | null,
): number[] {
  if (!seatOverview || selectedSeatIds.size === 0) return [];
  const inScope = (seat: OverviewSeat) => zoneId == null || seat.zoneId === zoneId;
  const isSelected = (seat: OverviewSeat | undefined) => !!seat && selectedSeatIds.has(seat.seatId);

  const seatByCell = new Map<string, OverviewSeat>();
  for (const seat of seatOverview.seats) seatByCell.set(`${seat.rowIndex}:${seat.columnIndex}`, seat);

  const orphans: number[] = [];
  for (const seat of seatOverview.seats) {
    if (!inScope(seat) || !isFree(seat, selectedSeatIds)) continue;

    const left = seatByCell.get(`${seat.rowIndex}:${seat.columnIndex - 1}`);
    const right = seatByCell.get(`${seat.rowIndex}:${seat.columnIndex + 1}`);

    // Fenced in on both sides…
    if (isFree(left, selectedSeatIds) || isFree(right, selectedSeatIds)) continue;
    // …because of the user's selection (not just taken seats / aisles)…
    if (!isSelected(left) && !isSelected(right)) continue;
    // …while the user had a choice within this block that leaves no seat empty.
    if (!hasCleanPlacement(blockAround(seat, seatByCell, selectedSeatIds))) continue;

    orphans.push(seat.seatId);
  }
  return orphans;
}

/** A seat that is part of a block: same zone, and free or selected by the user. */
const isOpen = (seat: OverviewSeat | undefined, zoneId: number, selectedSeatIds: Set<number>) =>
  !!seat &&
  seat.seatId !== 0 &&
  seat.zoneId === zoneId &&
  (selectedSeatIds.has(seat.seatId) || seat.status === 'available');

/**
 * The block a seat sits in: the run of adjacent seats in its row and zone that are free or
 * selected (a taken seat, an aisle or another zone ends it). Returns its length and how
 * many of its seats the user selected.
 */
function blockAround(
  seat: OverviewSeat,
  seatByCell: Map<string, OverviewSeat>,
  selectedSeatIds: Set<number>,
): { length: number; selected: number } {
  const at = (col: number) => seatByCell.get(`${seat.rowIndex}:${col}`);
  let length = 0;
  let selected = 0;
  for (const step of [-1, 1]) {
    for (
      let col = seat.columnIndex + (step === 1 ? 0 : -1);
      isOpen(at(col), seat.zoneId, selectedSeatIds);
      col += step
    ) {
      length++;
      if (selectedSeatIds.has(at(col)!.seatId)) selected++;
    }
  }
  return { length, selected };
}

/**
 * Whether `selected` seats fit side by side in a block of `length` seats without leaving a
 * single seat on either side: starting at offset s they leave s seats on the left and
 * length - s - selected on the right; it's clean when neither is exactly 1.
 */
function hasCleanPlacement({ length, selected }: { length: number; selected: number }): boolean {
  if (selected === 0) return false;
  for (let s = 0; s + selected <= length; s++) {
    if (s !== 1 && length - s - selected !== 1) return true;
  }
  return false;
}
