import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Rect, Text as SvgText } from 'react-native-svg';

import type { OverviewSeat } from '../../../utils/tellerParser';
import { DOT, STEP, type computeStageLayout } from '../helpers/floorplanHelper';
import { Theme } from '@theme';

/**
 * The seat grid is drawn as three stacked SVGs. Only the top one depends on the
 * selection, so toggling a seat re-renders the few selected seats instead of
 * every seat in the venue (which blocked the JS thread for ~170ms in dev and
 * stalled the fly-to-bag animation).
 *
 *   1. AllSeats       every seat in its unselected look (+ a stage inside the grid)
 *   2. DimSeats       grey overlay on out-of-zone seats (SeatGrid fades it in)
 *   3. SelectedSeats  ring + solid dot per selected seat, above the dim overlay
 *   4. OrphanSeats    red dashed ring + "!" on seats the selection leaves empty
 */

/** Space above/below the grid (SVG units) so the selection ring isn't clipped. */
export const RING_PAD = 3;

/** On-screen size and SVG viewBox shared by all layers. */
export type SvgFrame = { width: number; height: number; viewBox: string };

type StageLayout = NonNullable<ReturnType<typeof computeStageLayout>>;

const NA_COLOUR = '#E5E7EB';
const TAKEN_COLOUR = '#CCCCCC';
const DIM_FILL = Theme.colors.grey[400];
const DIM_STROKE = Theme.colors.grey[600];
// A selected seat in another zone (selected earlier, before switching zones).
const OTHER_ZONE_SELECTED = Theme.colors.grey[600];

/** Centre of a seat's dot, in SVG units. */
export const seatCentre = (seat: OverviewSeat) => ({
  cx: (seat.columnIndex - 1) * STEP + DOT / 2,
  cy: (seat.rowIndex - 1) * STEP + DOT / 2,
});

export const isTappableSeat = (seat: OverviewSeat) => seat.status === 'available' && seat.seatId !== 0;

export function seatColour(seat: OverviewSeat, zoneColor: Record<number, string>): string {
  if (seat.status === 'na') return NA_COLOUR;
  if (seat.status === 'taken' || seat.status === 'unavailable') return TAKEN_COLOUR;
  return zoneColor[seat.zoneId] ?? TAKEN_COLOUR;
}

// ─── 1. All seats ───────────────────────────────────────────────────────────

type AllSeatsProps = {
  frame: SvgFrame;
  seats: OverviewSeat[];
  zoneColor: Record<number, string>;
  /** A stage drawn inside the grid (between rows), or null. */
  stage: StageLayout | null;
  gridW: number;
};

export const AllSeats = React.memo(({ frame, seats, zoneColor, stage, gridW }: AllSeatsProps) => (
  <Svg width={frame.width} height={frame.height} viewBox={frame.viewBox}>
    {stage ? <InGridStage stage={stage} gridW={gridW} /> : null}
    {seats.map((seat, i) => {
      const { cx, cy } = seatCentre(seat);
      const fill = seatColour(seat, zoneColor);
      return (
        <Circle
          key={i}
          cx={cx}
          cy={cy}
          r={DOT / 2}
          fill={fill}
          // Free seats are drawn faint; they turn solid when selected (layer 3).
          fillOpacity={isTappableSeat(seat) ? 0.2 : 1}
          stroke={fill}
          strokeWidth={1}
        />
      );
    })}
  </Svg>
));

const InGridStage: React.FC<{ stage: StageLayout; gridW: number }> = ({ stage, gridW }) => (
  <>
    <Rect
      x={stage.stageBarX}
      y={stage.stageBarY}
      width={stage.stageBarW}
      height={stage.stageBarH}
      rx={4}
      fill={Theme.colors.darkBlue[200]}
    />
    <SvgText
      x={gridW / 2}
      y={stage.stageBarY + stage.stageBarH / 2 + 4}
      fontSize={10}
      fontFamily="600"
      fill={Theme.colors.white}
      textAnchor="middle"
    >
      {stage.label}
    </SvgText>
  </>
);

// ─── 2. Dim overlay ─────────────────────────────────────────────────────────

type DimSeatsProps = { frame: SvgFrame; seats: OverviewSeat[]; selectedZoneId: number | null };

export const DimSeats = React.memo(({ frame, seats, selectedZoneId }: DimSeatsProps) => (
  <Svg width={frame.width} height={frame.height} viewBox={frame.viewBox}>
    {seats.map((seat, i) => {
      if (seat.zoneId === selectedZoneId) return null;
      const { cx, cy } = seatCentre(seat);
      return <Circle key={i} cx={cx} cy={cy} r={DOT / 2} fill={DIM_FILL} stroke={DIM_STROKE} strokeWidth={1} />;
    })}
  </Svg>
));

// ─── 3. Selected seats ──────────────────────────────────────────────────────

type SelectedSeatsProps = {
  frame: SvgFrame;
  seats: OverviewSeat[];
  selectedSeatIds: Set<number>;
  zoneColor: Record<number, string>;
  selectedZoneId: number | null;
};

export const SelectedSeats = React.memo(
  ({ frame, seats, selectedSeatIds, zoneColor, selectedZoneId }: SelectedSeatsProps) => {
    const seatById = useMemo(() => {
      const m = new Map<number, OverviewSeat>();
      for (const seat of seats) if (seat.seatId !== 0) m.set(seat.seatId, seat);
      return m;
    }, [seats]);

    return (
      <Svg
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        width={frame.width}
        height={frame.height}
        viewBox={frame.viewBox}
      >
        {[...selectedSeatIds].map((seatId) => {
          const seat = seatById.get(seatId);
          if (!seat) return null;
          const { cx, cy } = seatCentre(seat);
          const isOtherZone = selectedZoneId != null && seat.zoneId !== selectedZoneId;
          const colour = isOtherZone ? OTHER_ZONE_SELECTED : seatColour(seat, zoneColor);
          return (
            <React.Fragment key={seatId}>
              <Circle cx={cx} cy={cy} r={DOT / 2 + 2} fill="transparent" stroke={colour} strokeWidth={1} />
              <Circle cx={cx} cy={cy} r={DOT / 2} fill={colour} stroke={colour} strokeWidth={1} />
            </React.Fragment>
          );
        })}
      </Svg>
    );
  },
);

// ─── 4. Seats left empty ────────────────────────────────────────────────────

const ORPHAN_STROKE = Theme.colors.red[500];
const ORPHAN_FILL = Theme.colors.red[50];

type OrphanSeatsProps = { frame: SvgFrame; seats: OverviewSeat[]; orphanSeatIds: Set<number> };

/** A free seat the selection strands: light red dot, dashed red ring and a red "!". */
export const OrphanSeats = React.memo(({ frame, seats, orphanSeatIds }: OrphanSeatsProps) => {
  if (orphanSeatIds.size === 0) return null;
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      width={frame.width}
      height={frame.height}
      viewBox={frame.viewBox}
    >
      {seats.map((seat) => {
        if (!orphanSeatIds.has(seat.seatId)) return null;
        const { cx, cy } = seatCentre(seat);
        return (
          <React.Fragment key={seat.seatId}>
            <Circle
              cx={cx}
              cy={cy}
              r={DOT / 2}
              fill={ORPHAN_FILL}
              stroke={ORPHAN_STROKE}
              strokeWidth={0.8}
              strokeDasharray="1.6 1.2"
            />
            <SvgText
              x={cx}
              y={cy + DOT * 0.22}
              fontSize={DOT * 0.62}
              fontWeight="700"
              fill={ORPHAN_STROKE}
              textAnchor="middle"
            >
              !
            </SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
});
