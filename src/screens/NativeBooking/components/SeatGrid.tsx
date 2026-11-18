import React, { useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated from 'react-native-reanimated';
import Svg, { Circle, Rect, Text as SvgText } from 'react-native-svg';

import type { OverviewSeat, SeatOverview } from '../../../utils/tellerParser';
import { DOT, STEP, buildZoneColorMap, computeGridLayout, computeStageLayout } from '../helpers/floorplanHelper';
import { usePinchZoom } from '../helpers/usePinchZoom';

import { Theme } from '@theme';
import type { EventAvailability } from '../../../types/ticketing';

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
  onSeatAdded?: (p: { x: number; y: number; unit: number; color: string }) => void;
  /** Called when a tap REMOVES a seat. Must be stable (SeatGrid is memoized). */
  onSeatRemoved?: () => void;
};

// One seat in the main grid. Memoized on primitive props so toggling a seat only
// re-renders that seat instead of every <Circle> in the section.
const SeatDot = React.memo(
  ({ cx, cy, fill, fillOpacity, selected }: { cx: number; cy: number; fill: string; fillOpacity: number; selected: boolean }) => (
    <>
      {selected ? <Circle cx={cx} cy={cy} r={DOT / 2 + 2} fill="transparent" stroke={fill} strokeWidth={1} /> : null}
      <Circle cx={cx} cy={cy} r={DOT / 2} fill={fill} fillOpacity={fillOpacity} stroke={fill} strokeWidth={1} />
    </>
  ),
);

// One seat in the grey dim overlay (out-of-zone, unselected seats).
const DimDot = React.memo(({ cx, cy }: { cx: number; cy: number }) => (
  <Circle cx={cx} cy={cy} r={DOT / 2} fill={Theme.colors.grey[400]} stroke={Theme.colors.grey[600]} strokeWidth={1} />
));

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
}) => {
  const layout = useMemo(() => computeGridLayout(seatOverview, maxHeight), [seatOverview, maxHeight]);
  const stage = useMemo(() => computeStageLayout(seatOverview), [seatOverview]);
  const zoneColor = useMemo(() => buildZoneColorMap(availability), [availability]);
  const { seats, stageStartRow, stagePosition } = seatOverview;

  const gridW = layout?.gridW ?? 0;
  const gridH = layout?.gridH ?? 0;
  const svgW = layout?.svgW ?? 0;
  const svgH = layout?.svgH ?? 0;
  const scale = gridW > 0 ? svgW / gridW : 1;
  const ringPad = 3;
  const paddedSvgH = svgH + 2 * ringPad * scale;

  // Hooks must run before the early return below (rules of hooks).
  const { gesture, animStyle, isZoomed, resetZoom, zoomScale } = usePinchZoom({
    contentW: svgW,
    contentH: paddedSvgH,
  });
  const gridViewRef = useRef<View>(null);

  useEffect(() => {
    onZoomChange?.(isZoomed, resetZoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isZoomed]);

  const seatByCell = useMemo(() => {
    const m = new Map<string, OverviewSeat>();
    for (const seat of seats) m.set(`${seat.rowIndex}:${seat.columnIndex}`, seat);
    return m;
  }, [seats]);

  if (!layout) return null;

  const isSideStage = stageStartRow == null && (stagePosition === 'left' || stagePosition === 'right');

  // ─── Seat taps ────────────────────────────────────────────────────────────
  // One tap gesture for the whole grid instead of an onPress per <Circle>. The
  // per-circle hit area was just the dot (DOT units, scaled down to fit), which is
  // a few pixels on Android; here the tap snaps to the nearest grid cell, so each
  // seat owns its whole STEP x STEP cell. It also drops hundreds of SVG touch
  // responders. Tap coords are in the grid view's own space, so zoom/pan is
  // already accounted for.
  const handleGridTap = (x: number, y: number) => {
    const gx = x / scale;
    const gy = y / scale - ringPad; // viewBox starts at y = -ringPad
    const col = Math.round((gx - DOT / 2) / STEP) + 1;
    const row = Math.round((gy - DOT / 2) / STEP) + 1;
    const seat = seatByCell.get(`${row}:${col}`);
    if (!seat) return;
    const isTappable = seat.status === 'available' && seat.seatId !== 0;
    const isOutOfZone = selectedZoneId != null && seat.zoneId !== selectedZoneId;
    if (!isTappable || isOutOfZone) return;

    const adding = !selectedSeatIds.has(seat.seatId);
    onSeatToggle(seat.seatId);
    if (!adding) {
      onSeatRemoved?.();
      return;
    }
    if (!onSeatAdded) return;

    // Window position of the dot's centre. measureInWindow gives the grid view's
    // top-left after transforms (zoom/pan), but its *size* untransformed on
    // Android, so the zoom factor comes from the pinch-zoom value instead.
    const cx = (seat.columnIndex - 1) * STEP + DOT / 2;
    const cy = (seat.rowIndex - 1) * STEP + DOT / 2;
    const unit = scale * zoomScale.value;
    const color = zoneColor[seat.zoneId] ?? '#CCCCCC';
    gridViewRef.current?.measureInWindow((wx, wy) => {
      onSeatAdded({ x: wx + cx * unit, y: wy + (cy + ringPad) * unit, unit, color });
    });
  };

  // Fails as soon as the finger moves >10px, so pan/pinch on the outer detector win.
  const tapGesture = Gesture.Tap()
    .maxDistance(10)
    .runOnJS(true)
    .onEnd((e, success) => {
      if (success) handleGridTap(e.x, e.y);
    });

  const sideStageBar =
    isSideStage && stage ? (
      <View style={[styles.stageBarSide, { height: paddedSvgH }]}>
        <Text numberOfLines={1} style={[styles.stageLabel, styles.stageLabelRotated, { width: paddedSvgH }]}>
          {stage.label}
        </Text>
      </View>
    ) : null;

  return (
    <View style={styles.root}>
      <View style={[{ height: paddedSvgH }, isSideStage ? [styles.rowWrap, { width: svgW + 22 }] : { width: svgW }]}>
        {stagePosition === 'left' ? sideStageBar : null}
        <GestureDetector gesture={gesture}>
          <Reanimated.View style={[styles.gestureArea, isSideStage && { width: svgW, flex: undefined }]}>
            <Reanimated.View style={[animStyle, { alignItems: 'center' }]}>
              {stageStartRow == null && stage && !isSideStage && stagePosition === 'top' && (
                <View style={[styles.stageBar, { width: svgW, marginBottom: 8 }]}>
                  <Text style={styles.stageLabel}>{stage.label}</Text>
                </View>
              )}
              <GestureDetector gesture={tapGesture}>
                <View ref={gridViewRef} collapsable={false} style={{ width: svgW, height: paddedSvgH }}>
                  <Svg width={svgW} height={paddedSvgH} viewBox={`0 -${ringPad} ${gridW} ${gridH + 2 * ringPad}`}>
                    {stage && stageStartRow != null && (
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
                    )}
                    {seats.map((seat, i) => {
                      const cx = (seat.columnIndex - 1) * STEP + DOT / 2;
                      const cy = (seat.rowIndex - 1) * STEP + DOT / 2;
                      const isSelected = selectedSeatIds.has(seat.seatId);
                      const isTappable = seat.status === 'available' && seat.seatId !== 0;
                      const isOutOfZone = selectedZoneId != null && seat.zoneId !== selectedZoneId;
                      let fill: string;
                      if (isOutOfZone && isSelected) fill = Theme.colors.grey[600];
                      else if (seat.status === 'na') fill = '#E5E7EB';
                      else if (seat.status === 'taken' || seat.status === 'unavailable') fill = '#CCCCCC';
                      else fill = zoneColor[seat.zoneId] ?? '#CCCCCC';
                      return (
                        <SeatDot
                          key={i}
                          cx={cx}
                          cy={cy}
                          fill={fill}
                          fillOpacity={isTappable ? (isSelected ? 1 : 0.2) : 1}
                          selected={isSelected}
                        />
                      );
                    })}
                  </Svg>
                  <Animated.View style={[StyleSheet.absoluteFill, { opacity: dimAnim }]} pointerEvents="none">
                    <Svg width={svgW} height={paddedSvgH} viewBox={`0 -${ringPad} ${gridW} ${gridH + 2 * ringPad}`}>
                      {seats.map((seat, i) => {
                        if (seat.zoneId === selectedZoneId) return null;
                        if (selectedSeatIds.has(seat.seatId)) return null;
                        const cx = (seat.columnIndex - 1) * STEP + DOT / 2;
                        const cy = (seat.rowIndex - 1) * STEP + DOT / 2;
                        return <DimDot key={i} cx={cx} cy={cy} />;
                      })}
                    </Svg>
                  </Animated.View>
                </View>
              </GestureDetector>
              {stageStartRow == null && stage && !isSideStage && stagePosition !== 'top' && (
                <View style={[styles.stageBar, { width: svgW, marginTop: 8 }]}>
                  <Text style={styles.stageLabel}>{stage.label}</Text>
                </View>
              )}
            </Reanimated.View>
          </Reanimated.View>
        </GestureDetector>
        {stagePosition === 'right' ? sideStageBar : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    width: '100%',
    alignItems: 'center',
  },
  gestureArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stageBar: {
    height: 22,
    borderRadius: 4,
    backgroundColor: Theme.colors.darkBlue[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageBarSide: {
    width: 22,
    borderRadius: 4,
    backgroundColor: Theme.colors.darkBlue[200],
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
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
// unrelated SectionPicker state). Requires a stable onSeatToggle from the parent.
export default React.memo(SeatGrid);
