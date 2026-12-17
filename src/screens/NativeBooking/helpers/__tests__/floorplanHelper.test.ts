import { autoSelectSeats, autoSelectSeatsFiltered } from '../floorplanHelper';
import { findOrphanSeats } from '../orphanSeats';
import type { OverviewSeat, SeatOverview } from '../../../../utils/tellerParser';

jest.mock('react-native-config', () => ({}));

/**
 * Builds a seat overview from rows of characters, front row first:
 * digit = free seat in that zone, x = taken, . = no seat.
 */
function overview(rows: string[]): SeatOverview {
  const seats: OverviewSeat[] = [];
  let nextId = 1;
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === '.') return;
      const taken = ch === 'x';
      seats.push({
        seatId: nextId++,
        rowIndex: r + 1,
        columnIndex: c + 1,
        zoneId: taken ? 1 : Number(ch),
        status: taken ? 'taken' : 'available',
        isOnStage: false,
        rowLabel: String(r + 1),
        seatLabel: String(c + 1),
        sectionName: 'A',
      } as OverviewSeat);
    }),
  );
  return { seats, rowCount: rows.length, columnCount: rows[0].length, stageStartRow: null, stagePosition: 'bottom' } as SeatOverview;
}

const cells = (o: SeatOverview, ids: number[]) =>
  ids.map((id) => {
    const s = o.seats.find((seat) => seat.seatId === id)!;
    return `${s.rowIndex}:${s.columnIndex}`;
  });

describe('autoSelectSeatsFiltered', () => {
  it('picks the most centred side-by-side block in the front-most row that has one', () => {
    const o = overview(['1x1x1', '1111111']);
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 3, together: true });
    expect(cells(o, ids)).toEqual(['2:3', '2:4', '2:5']);
  });

  it('never leaves a single seat stranded when another block avoids it (orphan-seat check)', () => {
    // Centred would be 2-4, leaving seats 1 and 5 alone
    const o = overview(['11111']);
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 3, together: true });
    expect(cells(o, ids)).toEqual(['1:1', '1:2', '1:3']);
    expect(findOrphanSeats(o, new Set(ids), 1)).toEqual([]);
  });

  it('treats a taken seat as a wall when checking for stranded seats', () => {
    // Free run 2-6: centred 3-5 strands 2 and 6; 2-4 leaves 5-6 (two seats) free
    const o = overview(['x11111x']);
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 3, together: true });
    expect(findOrphanSeats(o, new Set(ids), 1)).toEqual([]);
  });

  it('still picks a block when every block strands a seat (no clean choice exists)', () => {
    const o = overview(['111']);
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 2, together: true });
    expect(ids).toHaveLength(2);
  });

  it('returns nothing with "together" when no row has a block', () => {
    const o = overview(['1x1x1', '1x1x1']);
    expect(autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 2, together: true })).toEqual([]);
  });

  it('without "together", falls back to the best single seats', () => {
    const o = overview(['1x1x1', '1x1x1']);
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 2, together: false });
    expect(ids).toHaveLength(2);
    // Front row, centre seat first.
    expect(cells(o, ids)[0]).toBe('1:3');
  });

  it('without "together", never strands a single seat when filling several runs', () => {
    // No row has 10 side by side, so seats are spread over runs (the max-quantity case)
    const o = overview(['1111x1111', '11111x111', '111x11111', '1111x1111']);
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 10, together: false });
    expect(ids).toHaveLength(10);
    expect(findOrphanSeats(o, new Set(ids), 1)).toEqual([]);
  });

  it('without "together", fills runs whole rather than scattering single seats', () => {
    const o = overview(['111x111']);
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 4, together: false });
    expect(ids).toHaveLength(4);
    expect(findOrphanSeats(o, new Set(ids), 1)).toEqual([]);
  });

  it('only uses zones inside the price range', () => {
    const o = overview(['22222', '11111']);
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 2, together: true });
    expect(cells(o, ids).every((c) => c.startsWith('2:'))).toBe(true);
  });

  it('allows a block to span zones that are both in range', () => {
    const o = overview(['11222']);
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1, 2]), quantity: 5, together: true });
    expect(ids).toHaveLength(5);
  });

  it('skips excluded seats', () => {
    const o = overview(['111']);
    const middle = o.seats[1].seatId;
    const ids = autoSelectSeatsFiltered(o, { zoneIds: new Set([1]), quantity: 2, together: true }, new Set([middle]));
    expect(ids).toEqual([]);
  });
});

describe('autoSelectSeats (Select seats button)', () => {
  it('keeps its fallback when no block exists', () => {
    const o = overview(['1x1x1']);
    expect(autoSelectSeats(o, 1, 2)).toHaveLength(2);
  });

  it('still picks the centred block', () => {
    const o = overview(['11111']);
    expect(cells(o, autoSelectSeats(o, 1, 1))).toEqual(['1:3']);
  });
});
