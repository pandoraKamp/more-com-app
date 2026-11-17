import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Reanimated from 'react-native-reanimated';
import Svg, { Circle, Rect, Text as SvgText } from 'react-native-svg';

import type { SeatOverview } from '../../../utils/tellerParser';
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
};

const SeatGrid: React.FC<SeatGridProps> = ({
  seatOverview,
  availability,
  selectedSeatIds,
  onSeatToggle,
  selectedZoneId,
  dimAnim,
  maxHeight,
  onZoomChange,
}) => {
  const layout = computeGridLayout(seatOverview, maxHeight);
  const stage = computeStageLayout(seatOverview);
  if (!layout) return null;

  const { gridW, gridH, svgW, svgH } = layout;
  const zoneColor = buildZoneColorMap(availability);
  const { seats, stageStartRow, stagePosition } = seatOverview;
  const isSideStage = stageStartRow == null && (stagePosition === 'left' || stagePosition === 'right');

  const scale = gridW > 0 ? svgW / gridW : 1;
  const ringPad = 3;
  const paddedSvgH = svgH + 2 * ringPad * scale;

  const { gesture, animStyle, isZoomed, resetZoom } = usePinchZoom({ contentW: svgW, contentH: paddedSvgH });

  useEffect(() => {
    onZoomChange?.(isZoomed, resetZoom);
  }, [isZoomed]);

  const sideStageBar = isSideStage && stage ? (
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
              <View style={{ width: svgW, height: paddedSvgH }}>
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
                      <React.Fragment key={i}>
                        {isSelected ? (
                          <Circle cx={cx} cy={cy} r={DOT / 2 + 2} fill="transparent" stroke={fill} strokeWidth={1} />
                        ) : null}
                        <Circle
                          cx={cx}
                          cy={cy}
                          r={DOT / 2}
                          fill={fill}
                          fillOpacity={isTappable ? (isSelected ? 1 : 0.2) : 1}
                          stroke={fill}
                          strokeWidth={1}
                          onPress={isTappable && !isOutOfZone ? () => onSeatToggle(seat.seatId) : undefined}
                        />
                      </React.Fragment>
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
                      return (
                        <Circle
                          key={i}
                          cx={cx}
                          cy={cy}
                          r={DOT / 2}
                          fill={Theme.colors.grey[400]}
                          stroke={Theme.colors.grey[600]}
                          strokeWidth={1}
                        />
                      );
                    })}
                  </Svg>
                </Animated.View>
              </View>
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
    marginHorizontal: 8
  },
  stageLabel: {
    fontSize: 10,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.white,
    textAlign: 'center'
  },
  stageLabelRotated: {
    transform: [{ rotate: '90deg' }],
  },
});

export default SeatGrid;
