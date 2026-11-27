import React, { useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Reanimated from 'react-native-reanimated';

import type { SeatOverview } from '../../../utils/tellerParser';
import type { EventAvailability } from '../../../types/ticketing';
import { buildZoneColorMap, computeGridLayout, computeStageLayout } from '../helpers/floorplanHelper';
import { usePinchZoom } from '../helpers/usePinchZoom';
import { useSeatTap, type SeatAddedEvent } from '../helpers/useSeatTap';
import {
  AllSeats,
  DimSeats,
  OrphanSeats,
  RING_PAD,
  SelectedSeats,
  seatCentre,
  seatColour,
  type SvgFrame,
} from './SeatGridLayers';

import { Theme } from '@theme';

export type SeatGridProps = {
  seatOverview: SeatOverview;
  availability: EventAvailability;
  selectedSeatIds: Set<number>;
  onSeatToggle: (seatId: number) => void;
  selectedZoneId: number | null;
  dimAnim: Animated.Value;
  maxHeight?: number;
  onZoomChange?: (isZoomed: boolean, resetZoom: () => void) => void;
  /**
   * Called when a tap ADDS a seat, with its centre in window coordinates, the
   * screen size of one SVG unit (zoom included) and its zone colour. Used to fly a
   * copy of the dot to the cart. Must be stable (SeatGrid is memoized).
   */
  onSeatAdded?: (e: SeatAddedEvent) => void;
  /** Called when a tap REMOVES a seat. Must be stable (SeatGrid is memoized). */
  onSeatRemoved?: () => void;
  /**
   * Seats picked for the user (e.g. "Find my seats"): each one launches a dot
   * through `onSeatAdded`, staggered. A new `id` launches again.
   */
  flyRequest?: SeatFlyRequest | null;
  /** Free seats the selection leaves stranded: drawn as an error (dashed red ring + "!"). */
  orphanSeatIds?: Set<number>;
  /** False once the order's ticket limit is reached: taps can then only remove seats. */
  canAddSeats?: boolean;
};

const NO_ORPHANS = new Set<number>();

export type SeatFlyRequest = { id: number; seatIds: number[] };

// The fly-to-bag pool has 6 dots, each flying ~650ms: launching one every 110ms
// never reuses a dot still in the air, however many seats were picked.
const FLY_STAGGER_MS = 110;

const STAGE_THICKNESS = 22;

/**
 * Where the stage label goes: inside the grid (it has a row position), as a bar
 * beside it, or as a bar above/below it.
 */
type StagePlacement = 'inGrid' | 'left' | 'right' | 'top' | 'bottom';

function stagePlacement({ stageStartRow, stagePosition }: SeatOverview): StagePlacement {
  if (stageStartRow != null) return 'inGrid';
  if (stagePosition === 'left' || stagePosition === 'right' || stagePosition === 'top') return stagePosition;
  return 'bottom';
}

/**
 * Zoomable seat map of one section (or a flat venue). Tapping a free seat in the
 * selected zone toggles it; see SeatGridLayers for how it's drawn and useSeatTap
 * for hit-testing.
 */
const SeatGrid: React.FC<SeatGridProps> = ({
  seatOverview,
  availability,
  selectedSeatIds,
  onSeatToggle,
  selectedZoneId,
  dimAnim,
  maxHeight,
  onZoomChange,
  onSeatAdded,
  onSeatRemoved,
  flyRequest,
  orphanSeatIds = NO_ORPHANS,
  canAddSeats = true,
}) => {
  const { seats } = seatOverview;
  const layout = useMemo(() => computeGridLayout(seatOverview, maxHeight), [seatOverview, maxHeight]);
  const stage = useMemo(() => computeStageLayout(seatOverview), [seatOverview]);
  const zoneColor = useMemo(() => buildZoneColorMap(availability), [availability]);
  const placement = stagePlacement(seatOverview);

  // ─── Geometry ─────────────────────────────────────────────────────────────
  // SVG units → screen px. The SVG is padded by RING_PAD units on every side so
  // the selection ring of the first/last rows and columns isn't clipped.
  const gridW = layout?.gridW ?? 0;
  const gridH = layout?.gridH ?? 0;
  const svgW = layout?.svgW ?? 0;
  const scale = gridW > 0 ? svgW / gridW : 1;
  const svgH = (layout?.svgH ?? 0) + 2 * RING_PAD * scale;
  // Padded on the sides too, so the selection ring of the first/last columns isn't clipped.
  const paddedW = svgW + 2 * RING_PAD * scale;
  const frame = useMemo<SvgFrame>(
    () => ({
      width: paddedW,
      height: svgH,
      viewBox: `-${RING_PAD} -${RING_PAD} ${gridW + 2 * RING_PAD} ${gridH + 2 * RING_PAD}`,
    }),
    [paddedW, svgH, gridW, gridH],
  );

  // ─── Gestures ─────────────────────────────────────────────────────────────
  const {
    gesture: zoomGesture,
    animStyle: zoomStyle,
    isZoomed,
    resetZoom,
    zoomScale,
  } = usePinchZoom({
    contentW: paddedW,
    contentH: svgH,
  });
  useEffect(() => {
    onZoomChange?.(isZoomed, resetZoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isZoomed]);

  const gridViewRef = useRef<View>(null);
  const tapGesture = useSeatTap({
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
  });

  // Fly a dot from every seat in flyRequest to the bag. Measured once, after the
  // commit that rendered the request; same maths as a seat tap (see useSeatTap).
  useEffect(() => {
    const gridView = gridViewRef.current;
    if (!flyRequest || !onSeatAdded || !gridView) return;
    const wanted = new Set(flyRequest.seatIds);
    const picked = seats.filter((s) => wanted.has(s.seatId));
    const timers: ReturnType<typeof setTimeout>[] = [];
    let cancelled = false;
    gridView.measureInWindow((wx, wy) => {
      if (cancelled) return;
      const unit = scale * zoomScale.value;
      picked.forEach((seat, i) => {
        const { cx, cy } = seatCentre(seat);
        const launch = () =>
          onSeatAdded({
            x: wx + (cx + RING_PAD) * unit,
            y: wy + (cy + RING_PAD) * unit,
            unit,
            color: seatColour(seat, zoneColor),
          });
        if (i === 0) launch();
        else timers.push(setTimeout(launch, i * FLY_STAGGER_MS));
      });
    });
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
    // Only a new request launches; seats/scale changing mid-flight doesn't relaunch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyRequest?.id]);

  if (!layout) return null;

  const isSideStage = placement === 'left' || placement === 'right';

  return (
    <View style={styles.root}>
      <View style={[{ height: svgH }, isSideStage ? [styles.row, { width: paddedW + STAGE_THICKNESS }] : { width: paddedW }]}>
        {placement === 'left' && stage ? <SideStage label={stage.label} length={svgH} /> : null}

        <GestureDetector gesture={zoomGesture}>
          <Reanimated.View style={[styles.zoomArea, isSideStage && { width: paddedW, flex: undefined }]}>
            <Reanimated.View style={[styles.zoomContent, zoomStyle]}>
              {placement === 'top' && stage ? (
                <TopBottomStage label={stage.label} width={svgW} style={styles.stageAbove} />
              ) : null}

              <GestureDetector gesture={tapGesture}>
                <View ref={gridViewRef} collapsable={false} style={{ width: paddedW, height: svgH }}>
                  <AllSeats
                    frame={frame}
                    seats={seats}
                    zoneColor={zoneColor}
                    stage={placement === 'inGrid' ? stage : null}
                    gridW={gridW}
                  />
                  <Animated.View style={[StyleSheet.absoluteFill, { opacity: dimAnim }]} pointerEvents="none">
                    <DimSeats frame={frame} seats={seats} selectedZoneId={selectedZoneId} />
                  </Animated.View>
                  <SelectedSeats
                    frame={frame}
                    seats={seats}
                    selectedSeatIds={selectedSeatIds}
                    zoneColor={zoneColor}
                    selectedZoneId={selectedZoneId}
                  />
                  <OrphanSeats frame={frame} seats={seats} orphanSeatIds={orphanSeatIds} />
                </View>
              </GestureDetector>

              {placement === 'bottom' && stage ? (
                <TopBottomStage label={stage.label} width={svgW} style={styles.stageBelow} />
              ) : null}
            </Reanimated.View>
          </Reanimated.View>
        </GestureDetector>

        {placement === 'right' && stage ? <SideStage label={stage.label} length={svgH} /> : null}
      </View>
    </View>
  );
};

// ─── Stage bars outside the grid ────────────────────────────────────────────

const TopBottomStage: React.FC<{ label: string; width: number; style: object }> = ({ label, width, style }) => (
  <View style={[styles.stageBar, styles.stageBarHorizontal, { width }, style]}>
    <Text style={styles.stageLabel}>{label}</Text>
  </View>
);

const SideStage: React.FC<{ label: string; length: number }> = ({ label, length }) => (
  <View style={[styles.stageBar, styles.stageBarVertical, { height: length }]}>
    <Text numberOfLines={1} style={[styles.stageLabel, styles.stageLabelRotated, { width: length }]}>
      {label}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  root: {
    width: '100%',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  zoomArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomContent: {
    alignItems: 'center',
  },
  stageBar: {
    borderRadius: 4,
    backgroundColor: Theme.colors.darkBlue[200],
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 40
  },
  stageBarHorizontal: {
    height: STAGE_THICKNESS,
  },
  stageBarVertical: {
    width: STAGE_THICKNESS,
    marginHorizontal: 8,
  },
  stageAbove: {
    marginBottom: 8,
  },
  stageBelow: {
    marginTop: 8,
  },
  stageLabel: {
    fontSize: 10,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.white,
    textAlign: 'center',
  },
  stageLabelRotated: {
    transform: [{ rotate: '90deg' }],
  },
});

// Re-renders only when its inputs change (e.g. not on every drawer-height frame or
// unrelated SectionPicker state). Requires stable callbacks from the parent.
export default React.memo(SeatGrid);
