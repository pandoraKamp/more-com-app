import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Reanimated from 'react-native-reanimated';
import Svg, { Circle, Rect, Text as SvgText } from 'react-native-svg';

import type { SeatOverview } from '../../../utils/tellerParser';
import { DOT, STEP, buildZoneColorMap, computeGridLayout, computeStageLayout } from '../helpers/floorplanHelper';
import { usePinchZoom } from '../helpers/usePinchZoom';

import { IconButton } from '@components/buttons';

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
};

const SeatGrid: React.FC<SeatGridProps> = ({
  seatOverview,
  availability,
  selectedSeatIds,
  onSeatToggle,
  selectedZoneId,
  dimAnim,
  maxHeight,
}) => {
  const layout = computeGridLayout(seatOverview, maxHeight);
  const stage = computeStageLayout(seatOverview);
  if (!layout) return null;

  const { gridW, gridH, svgW, svgH } = layout;
  const zoneColor = buildZoneColorMap(availability);
  const { seats, stageStartRow } = seatOverview;

  const scale = gridW > 0 ? svgW / gridW : 1;
  const ringPad = 3;
  const paddedSvgH = svgH + 2 * ringPad * scale;

  const { gesture, animStyle, isZoomed, resetZoom } = usePinchZoom({ contentW: svgW, contentH: paddedSvgH });

  return (
    <View style={styles.root}>
      <View style={{ width: svgW, height: paddedSvgH }}>
        <GestureDetector gesture={gesture}>
          <Reanimated.View style={styles.gestureArea}>
            <Reanimated.View style={animStyle}>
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
                        onPress={isTappable ? () => onSeatToggle(seat.seatId) : undefined}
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
              {stageStartRow == null && stage && (
                <View style={[styles.stageBar, { width: svgW * 0.6, marginTop: 8, alignSelf: 'center' }]}>
                  <Text style={styles.stageLabel}>{stage.label}</Text>
                </View>
              )}
            </Reanimated.View>
          </Reanimated.View>
        </GestureDetector>
        {isZoomed ? (
          <View style={styles.resetZoomBtn}>
            <IconButton name="reset" color={Theme.colors.darkBlue[900]} onPress={resetZoom} size={24} />
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: 'relative',
  },
  gestureArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageBar: {
    height: 22,
    borderRadius: 4,
    backgroundColor: Theme.colors.darkBlue[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageLabel: {
    fontSize: 10,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.white,
  },
  resetZoomBtn: {
    position: 'absolute',
    bottom: -16,
    left: 0,
    backgroundColor: Theme.colors.white,
    borderRadius: 24,
    padding: 8,
    zIndex: 10,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
});

export default SeatGrid;
