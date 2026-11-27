import { Dimensions } from 'react-native';
import Config from 'react-native-config';
import type { EventAvailability, SectionOffer } from '../../../types/ticketing';
import type { CartEntry } from '../../../store/useSectionPickerStore';
import type { OverviewSeat, SeatOverview } from '../../../utils/tellerParser';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;
export const FLOORPLAN_WIDTH = SCREEN_WIDTH - 32;
// Vertical padding inside FloorplanView wrapper (paddingTop: 12 + paddingBottom: 14).
export const FLOORPLAN_WRAPPER_PADDING = 26;
// Fallback cap when dynamic contentAreaHeight is not yet known.
const MAX_FLOORPLAN_HEIGHT = SCREEN_HEIGHT * 0.4;

export const DOT = 8;
export const GAP = 4;
export const STEP = DOT + GAP;
export const THUMB_SIZE = 44;

/**
 * True when nothing can be booked without a discount code: the pricelist is
 * empty, or its zones are listed without any priced section (every section is
 * hidden behind a campaign). Sold-out sections don't count as locked.
 */
export function isPricelistLocked(availability: EventAvailability): boolean {
  return availability.zones.every((zone) => zone.sections.every((section) => section.discounts.length === 0));
}

/** Full URL of the venue's static floorplan image (events without section polygons), if any. */
export function floorplanImageUrlFor(availability: EventAvailability | null): string | null {
  if (!availability?.floorplanImagePath) return null;
  const base = (Config as any).BASE_URL_HOME_API ?? 'https://www.more.com';
  return `${base}${availability.floorplanImagePath}`;
}

/** zoneId → #hex color */
export function buildZoneColorMap(availability: EventAvailability): Record<number, string> {
  const map: Record<number, string> = {};
  for (const zone of availability.zones) {
    map[zone.id] = zone.colorHex.startsWith('#') ? zone.colorHex : `#${zone.colorHex}`;
  }
  return map;
}

export type GridLayout = {
  gridW: number;
  gridH: number;
  svgW: number;
  svgH: number;
  scale: number;
  containerHeight: number;
};

export function computeGridLayout(seatOverview: SeatOverview, maxHeight?: number): GridLayout | null {
  const { rowCount, columnCount, stageStartRow, stagePosition } = seatOverview;
  if (rowCount === 0 || columnCount === 0) return null;

  const gridW = columnCount * STEP;
  const gridH = (rowCount - 1) * STEP + DOT;
  const FALLBACK_BAR = 30;
  const isSideStage = stageStartRow == null && (stagePosition === 'left' || stagePosition === 'right');
  const isTopBottomStage = stageStartRow == null && !isSideStage;

  // For side stages reserve width, for top/bottom reserve height
  const effectiveMaxW = isSideStage ? FLOORPLAN_WIDTH - FALLBACK_BAR : FLOORPLAN_WIDTH;
  const effectiveMaxH = maxHeight != null
    ? maxHeight - (isTopBottomStage ? FALLBACK_BAR : 0)
    : Infinity;
  const scale = Math.min(1, effectiveMaxW / gridW, effectiveMaxH / gridH);
  const svgW = gridW * scale;
  const svgH = gridH * scale;
  const containerHeight = isTopBottomStage ? svgH + FALLBACK_BAR : svgH;

  return { gridW, gridH, svgW, svgH, scale, containerHeight };
}

export type StageLayout = {
  stageBarX: number;
  stageBarW: number;
  stageBarY: number;
  stageBarH: number;
  label: string;
};

export function computeStageLayout(seatOverview: SeatOverview): StageLayout | null {
  const { seats, stageText, stageStartRow, rowCount, columnCount } = seatOverview;
  if (rowCount === 0 || columnCount === 0) return null;

  const gridW = columnCount * STEP;
  const label = stageText ?? 'ΣΚΗΝΗ';

  const onStageSeats = stageStartRow != null ? seats.filter((s) => s.isOnStage) : [];
  const stageMinRow = onStageSeats.length > 0 ? Math.min(...onStageSeats.map((s) => s.rowIndex)) : 0;
  const stageMaxRow = onStageSeats.length > 0 ? Math.max(...onStageSeats.map((s) => s.rowIndex)) : 0;

  const stageBarY = stageMinRow > 0 ? (stageMinRow - 1) * STEP : 0;
  const stageBarH = stageMaxRow > 0 ? (stageMaxRow - 1) * STEP + DOT - stageBarY : 22;
  const stageBarX = gridW * 0.2;
  const stageBarW = gridW * 0.6;

  return { stageBarX, stageBarW, stageBarY, stageBarH, label };
}

export function computeFloorplanDimensions(imageSize: { width: number; height: number }, maxHeight?: number) {
  const naturalHeight = (imageSize.height / imageSize.width) * FLOORPLAN_WIDTH;
  const cap = maxHeight ?? MAX_FLOORPLAN_HEIGHT;
  const height = Math.min(naturalHeight, cap);
  const scale = height / imageSize.height;
  const width = imageSize.width * scale;
  return {
    height,
    width,
    scaleX: scale,
    scaleY: scale,
  };
}

export function computeThumbScale(imageSize: { width: number; height: number }) {
  const scale = Math.min(THUMB_SIZE / imageSize.width, THUMB_SIZE / imageSize.height);
  return {
    scale,
    dx: (THUMB_SIZE - imageSize.width * scale) / 2,
    dy: (THUMB_SIZE - imageSize.height * scale) / 2,
  };
}

type BookableSeat = OverviewSeat & { seatId: number };

const isBookable = (s: OverviewSeat, excludeIds: Set<number>): s is BookableSeat =>
  s.status === 'available' && s.seatId > 0 && !excludeIds.has(s.seatId);

/** Seats grouped by row, rows front to back (ascending rowIndex = front for bottom-stage layouts), each row left to right. */
function rowsFrontToBack(seats: BookableSeat[]): BookableSeat[][] {
  const byRow = new Map<number, BookableSeat[]>();
  for (const seat of seats) {
    const row = byRow.get(seat.rowIndex);
    if (row) row.push(seat);
    else byRow.set(seat.rowIndex, [seat]);
  }
  return [...byRow.keys()]
    .sort((a, b) => a - b)
    .map((rowIdx) => byRow.get(rowIdx)!.sort((a, b) => a.columnIndex - b.columnIndex));
}

/**
 * The free seats directly next to row[from] going `step` (-1 left, +1 right), side by side
 * with no gap. 0 when that neighbour is taken, an aisle or the row's end.
 */
function freeRunLength(row: BookableSeat[], from: number, step: -1 | 1): number {
  let n = 0;
  for (let i = from + step; i >= 0 && i < row.length; i += step) {
    if (Math.abs(row[i].columnIndex - row[i - step].columnIndex) !== 1) break;
    n++;
  }
  return n;
}

/**
 * The best block of `quantity` side-by-side seats in the front-most row that has one,
 * or null if no row does.
 *
 * Within the row, blocks that leave a single free seat stranded next to them are
 * avoided whenever another block doesn't: those seats are what the orphan-seat
 * check (orphanSeats.ts) flags, and an auto-pick must never trip it. Among the
 * rest, the most centred block wins.
 */
function findTogetherBlock(rows: BookableSeat[][], quantity: number): BookableSeat[] | null {
  for (const row of rows) {
    const blocks: { seats: BookableSeat[]; strandsSeat: boolean }[] = [];
    for (let start = 0; start <= row.length - quantity; start++) {
      const seats = row.slice(start, start + quantity);
      const consecutive = seats.every((s, i) => i === 0 || s.columnIndex === seats[i - 1].columnIndex + 1);
      if (!consecutive) continue;
      const strandsSeat =
        freeRunLength(row, start, -1) === 1 || freeRunLength(row, start + quantity - 1, 1) === 1;
      blocks.push({ seats, strandsSeat });
    }
    if (blocks.length === 0) continue;

    const rowMid = (row[0].columnIndex + row[row.length - 1].columnIndex) / 2;
    const offCentre = ({ seats }: { seats: BookableSeat[] }) =>
      Math.abs((seats[0].columnIndex + seats[seats.length - 1].columnIndex) / 2 - rowMid);
    const clean = blocks.filter((b) => !b.strandsSeat);
    const candidates = clean.length > 0 ? clean : blocks;
    return candidates.reduce((best, cur) => (offCentre(cur) < offCentre(best) ? cur : best)).seats;
  }
  return null;
}

/**
 * Auto-select `quantity` optimal seats for a zone.
 * Strategy: find the first row (closest to stage) that has a consecutive
 * block of `quantity` available seats, preferring the most centered block.
 * Falls back to first `quantity` available seats in the zone if no row qualifies.
 */
export function autoSelectSeats(
  seatOverview: SeatOverview,
  zoneId: number,
  quantity: number,
  excludeIds: Set<number> = new Set(),
): number[] {
  const available = seatOverview.seats.filter(
    (s): s is BookableSeat => s.zoneId === zoneId && isBookable(s, excludeIds),
  );
  if (available.length < quantity) return available.slice(0, quantity).map((s) => s.seatId);

  const block = findTogetherBlock(rowsFrontToBack(available), quantity);
  return (block ?? available.slice(0, quantity)).map((s) => s.seatId);
}

export type SeatFilterCriteria = {
  /** Zones whose price is inside the requested range. */
  zoneIds: Set<number>;
  quantity: number;
  /** Seats must be side by side in one row. */
  together: boolean;
};

/**
 * Seats for "Find my seats", across every zone in `zoneIds`.
 *
 * - together: the most centred block of `quantity` side-by-side seats in the
 *   front-most row that has one, or [] when no row has one.
 * - otherwise: a side-by-side block still wins if there is one; if not, the best
 *   individual seats (front rows first, then closest to the row's centre).
 *   Fewer than `quantity` only when fewer are free.
 */
export function autoSelectSeatsFiltered(
  seatOverview: SeatOverview,
  { zoneIds, quantity, together }: SeatFilterCriteria,
  excludeIds: Set<number> = new Set(),
): number[] {
  if (quantity <= 0) return [];
  const available = seatOverview.seats.filter(
    (s): s is BookableSeat => zoneIds.has(s.zoneId) && isBookable(s, excludeIds),
  );
  if (available.length === 0) return [];

  const rows = rowsFrontToBack(available);
  const block = findTogetherBlock(rows, quantity);
  if (block) return block.map((s) => s.seatId);
  if (together) return [];

  return fillRunsWithoutStrandedSeats(rows, quantity).map((s) => s.seatId);
}

/**
 * Splits a row into runs: seats side by side in the same zone (a gap, a taken seat or
 * another zone ends one). The same blocks the orphan-seat check works on.
 */
function runsOf(row: BookableSeat[]): BookableSeat[][] {
  const runs: BookableSeat[][] = [];
  for (const seat of row) {
    const run = runs[runs.length - 1];
    const prev = run?.[run.length - 1];
    if (prev && seat.columnIndex === prev.columnIndex + 1 && seat.zoneId === prev.zoneId) run.push(seat);
    else runs.push([seat]);
  }
  return runs;
}

/**
 * "Find my seats" without "together" when no row has `quantity` seats side by side:
 * fills whole runs of free seats, front rows first and the most central run of a row first,
 * one side-by-side group per run.
 *
 * Each group goes where it leaves no single seat on either side within its run. That's the
 * orphan-seat rule (orphanSeats.ts: a seat is only flagged when such a placement existed),
 * so the picked seats never trip the check. If no such placement exists the group is
 * centred instead — the check doesn't flag that.
 */
function fillRunsWithoutStrandedSeats(rows: BookableSeat[][], quantity: number): BookableSeat[] {
  const picked: BookableSeat[] = [];
  for (const row of rows) {
    const rowMid = (row[0].columnIndex + row[row.length - 1].columnIndex) / 2;
    const midOf = (seats: BookableSeat[]) => (seats[0].columnIndex + seats[seats.length - 1].columnIndex) / 2;
    const runs = runsOf(row).sort((a, b) => Math.abs(midOf(a) - rowMid) - Math.abs(midOf(b) - rowMid));

    for (const run of runs) {
      const take = Math.min(quantity - picked.length, run.length);
      if (take <= 0) return picked;
      // Offsets s leave s seats on the left and run.length - s - take on the right
      const offsets = Array.from({ length: run.length - take + 1 }, (_, s) => s);
      const clean = offsets.filter((s) => s !== 1 && run.length - s - take !== 1);
      const best = (clean.length > 0 ? clean : offsets).reduce((a, b) =>
        Math.abs(midOf(run.slice(b, b + take)) - rowMid) < Math.abs(midOf(run.slice(a, a + take)) - rowMid) ? b : a,
      );
      picked.push(...run.slice(best, best + take));
    }
    if (picked.length >= quantity) break;
  }
  return picked;
}

/**
 * Every seat of a section's overview with the zone x section offer it's booked
 * under, for the shared cart (so it can show and reserve them from any screen).
 */
export function cartEntriesForSection(
  seatOverview: SeatOverview,
  floorplanOffers: SectionOffer[],
  sectionCode: number,
): Record<number, CartEntry> {
  const entries: Record<number, CartEntry> = {};
  for (const seat of seatOverview.seats) {
    if (seat.seatId === 0) continue;
    const seatOffer =
      floorplanOffers.find((o) => o.zone.id === seat.zoneId && o.section.sectionCode === sectionCode) ??
      floorplanOffers.find((o) => o.zone.id === seat.zoneId);
    if (seatOffer) entries[seat.seatId] = { seat, offer: seatOffer };
  }
  return entries;
}

/** An offer whose section has no numbered seats: its tickets are booked by quantity. */
export function isUnnumberedOffer(offer: SectionOffer, availability: EventAvailability | null | undefined): boolean {
  return !offer.zoneSection.hasNumberedSeats || !!availability?.unnumberedSectionCodes.has(offer.section.sectionCode);
}

/** The cart seats booked under `offer`'s section and zone (those NonNumberedSheet added). */
export function cartSeatIdsForOffer(
  offer: SectionOffer,
  cartSeatIds: Set<number>,
  cartEntries: Record<number, CartEntry>,
): number[] {
  return [...cartSeatIds].filter((seatId) => {
    const entry = cartEntries[seatId];
    return entry?.seat.zoneId === offer.zone.id && entry.offer.section.sectionCode === offer.section.sectionCode;
  });
}
