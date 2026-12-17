import { findOrphanSeats } from '../orphanSeats';
import type { OverviewSeat, SeatOverview } from '../../../../utils/tellerParser';

jest.mock('react-native-config', () => ({}));

/**
 * One row per string, front row first: 1 = free seat (zone 1), x = taken, . = no seat (aisle).
 * Seat ids are `row * 100 + column` so tests can name them.
 */
function overview(rows: string[]): SeatOverview {
  const seats: OverviewSeat[] = [];
  rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === '.') return;
      seats.push({
        seatId: (r + 1) * 100 + (c + 1),
        rowIndex: r + 1,
        columnIndex: c + 1,
        zoneId: 1,
        status: ch === 'x' ? 'taken' : 'available',
        isOnStage: false,
        rowLabel: String(r + 1),
        seatLabel: String(c + 1),
        sectionName: 'A',
      } as OverviewSeat);
    }),
  );
  return {
    seats,
    rowCount: rows.length,
    columnCount: rows[0].length,
    stageStartRow: null,
    stagePosition: 'bottom',
  } as SeatOverview;
}

const ids = (...list: number[]) => new Set(list);

describe('findOrphanSeats', () => {
  it('flags a single seat left between two selected seats', () => {
    expect(findOrphanSeats(overview(['11111']), ids(101, 103), 1)).toEqual([102]);
  });

  it('flags a single seat left between a selected seat and a taken one', () => {
    expect(findOrphanSeats(overview(['x1111']), ids(103), 1)).toEqual([102]);
  });

  it('flags a single seat left at the row end next to a selection', () => {
    expect(findOrphanSeats(overview(['11111']), ids(102), 1)).toEqual([101]);
  });

  it('flags a single seat left next to an aisle', () => {
    expect(findOrphanSeats(overview(['1.1111']), ids(104), 1)).toEqual([103]);
  });

  it('does not flag gaps of two or more seats', () => {
    expect(findOrphanSeats(overview(['111111']), ids(101, 104), 1)).toEqual([]);
  });

  it('does not flag seats the selection does not touch', () => {
    // 102 is stranded by taken seats only: not the user's doing
    expect(findOrphanSeats(overview(['x1x111']), ids(104, 105, 106), 1)).toEqual([]);
  });

  it('does not flag when the row has no other free seat to move to', () => {
    expect(findOrphanSeats(overview(['111']), ids(101, 103), 1)).toEqual([]);
  });

  it('ignores other rows and empty selections', () => {
    expect(findOrphanSeats(overview(['11111', '11111']), ids(), 1)).toEqual([]);
    expect(findOrphanSeats(overview(['11111', '11111']), ids(201, 203), 1)).toEqual([202]);
  });

  it('flags seats left empty on both sides of a selection', () => {
    // x 1 S 1 1 1: selecting 103 strands 102 (next to a taken seat); 104 still has 105 beside it
    expect(findOrphanSeats(overview(['x11111']), ids(103), 1)).toEqual([102]);
    // x 1 S 1 x 1 1: 102 and 104 are both stranded
    expect(findOrphanSeats(overview(['x111x11']), ids(103), 1)).toEqual([102, 104]);
  });

  it('checks every zone when no zone is selected (flat venue)', () => {
    expect(findOrphanSeats(overview(['x111x11']), ids(103), null)).toEqual([102, 104]);
  });

  it('does not flag when no placement of that many seats avoids a gap', () => {
    // three free seats, two wanted: any pair leaves one empty
    expect(findOrphanSeats(overview(['x111x']), ids(102, 103), 1)).toEqual([]);
    // two free seats, one wanted (edge seat): the other is always left alone
    expect(findOrphanSeats(overview(['x11xxx']), ids(102), 1)).toEqual([]);
  });

  it('judges the choice within the block of the seat, not the whole row', () => {
    // the 2-seat block can't avoid a gap; free seats in another block don't count
    expect(findOrphanSeats(overview(['x11x1111']), ids(102), 1)).toEqual([]);
    // a 4-seat block could have fitted one seat cleanly, so picking 107 is flagged
    expect(findOrphanSeats(overview(['x11x1111']), ids(107), 1)).toEqual([108]);
  });
});
