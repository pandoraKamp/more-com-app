import { Dimensions } from 'react-native';
import Config from 'react-native-config';
import type { EventAvailability } from '../../../types/ticketing';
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
    (s): s is OverviewSeat & { seatId: number } =>
      s.status === 'available' && s.zoneId === zoneId && s.seatId > 0 && !excludeIds.has(s.seatId),
  );
  if (available.length < quantity) return available.slice(0, quantity).map((s) => s.seatId);

  // Group by row
  const byRow = new Map<number, typeof available>();
  for (const seat of available) {
    if (!byRow.has(seat.rowIndex)) byRow.set(seat.rowIndex, []);
    byRow.get(seat.rowIndex)!.push(seat);
  }

  // Sort rows front-to-back (ascending rowIndex = front for bottom-stage layouts)
  const sortedRows = [...byRow.keys()].sort((a, b) => a - b);

  for (const rowIdx of sortedRows) {
    const row = byRow.get(rowIdx)!.sort((a, b) => a.columnIndex - b.columnIndex);
    // Collect all consecutive blocks of exactly `quantity`
    const blocks: (typeof available)[] = [];
    let start = 0;
    while (start <= row.length - quantity) {
      const block = row.slice(start, start + quantity);
      const consecutive = block.every(
        (s, i) => i === 0 || s.columnIndex === block[i - 1].columnIndex + 1,
      );
      if (consecutive) blocks.push(block);
      start++;
    }
    if (blocks.length === 0) continue;

    // Pick most centered block
    const mid = (row[0].columnIndex + row[row.length - 1].columnIndex) / 2;
    const best = blocks.reduce((prev, cur) => {
      const prevMid = (cur[0].columnIndex + cur[cur.length - 1].columnIndex) / 2;
      const curMid = (prev[0].columnIndex + prev[prev.length - 1].columnIndex) / 2;
      return Math.abs(prevMid - mid) < Math.abs(curMid - mid) ? cur : prev;
    });
    return best.map((s) => s.seatId);
  }

  // Fallback
  return available.slice(0, quantity).map((s) => s.seatId);
}
