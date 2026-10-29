import React, { useEffect, useRef } from 'react';
import { View, Image, StyleSheet, Animated } from 'react-native';
import Svg, { Polygon, Circle, Rect, Text as SvgText } from 'react-native-svg';

import type { SeatOverview } from '../../../utils/tellerParser';
import {
  FLOORPLAN_WIDTH,
  DOT,
  STEP,
  buildZoneColorMap,
  computeGridLayout,
  computeStageLayout,
  computeFloorplanDimensions,
} from '../helpers/floorplanHelper';

import { Theme } from '@theme';
import type { EventAvailability, Floorplan, SectionOffer } from '../../../types/ticketing';

type Props = {
  floorplan: Floorplan | null;
  seatOverview: SeatOverview | null;
  availability: EventAvailability | null;
  imageSize: { width: number; height: number } | null;
  floorplanImageUrl: string | null;
  offers: SectionOffer[];
  eligibleCodes: Set<number>;
  selectedSeatIds: Set<number>;
  onSeatToggle: (seatId: number) => void;
  onSectionPress: (offer: SectionOffer) => void;
  onLayout?: (height: number) => void;
  selectedZoneId: number | null;
};

const FloorplanView: React.FC<Props> = ({
  floorplan,
  seatOverview,
  availability,
  imageSize,
  floorplanImageUrl,
  offers,
  eligibleCodes,
  selectedSeatIds,
  onSeatToggle,
  onSectionPress,
  onLayout,
  selectedZoneId,
}) => {
  const dims = imageSize ? computeFloorplanDimensions(imageSize) : null;
  const floorplanHeight = dims?.height ?? 200;

  const dimAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(dimAnim, {
      toValue: selectedZoneId != null ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [selectedZoneId]);

  return (
    <View style={styles.wrapper} onLayout={onLayout ? (e) => onLayout(e.nativeEvent.layout.height) : undefined}>
      {/* Static floorplan image (non-numbered) */}
      {floorplanImageUrl && imageSize && (
        <View style={[styles.container, { height: floorplanHeight }]}>
          <Image
            source={{ uri: floorplanImageUrl }}
            style={{ width: FLOORPLAN_WIDTH, height: floorplanHeight }}
            resizeMode="contain"
          />
        </View>
      )}

      {/* Interactive zone floorplan */}
      {floorplan && dims && (
        <View style={[styles.container, { height: floorplanHeight }]}>
          <Image
            source={{ uri: floorplan.imageUrl }}
            style={{ width: FLOORPLAN_WIDTH, height: floorplanHeight }}
            resizeMode="contain"
          />
          <Svg style={StyleSheet.absoluteFill} width={FLOORPLAN_WIDTH} height={floorplanHeight}>
            {floorplan.sections.map((section) => {
              const isEligible = eligibleCodes.has(section.sectionCode);
              const offer = offers.find((o) => o.section.sectionCode === section.sectionCode);
              const fill = offer?.zone.colorHex ?? section.primaryColorHex;
              const points = section.points.map((p) => `${p.x * dims.scaleX},${p.y * dims.scaleY}`).join(' ');
              return (
                <Polygon
                  key={section.sectionCode}
                  points={points}
                  fill={fill}
                  fillOpacity={isEligible ? 0.2 : 0.15}
                  stroke={isEligible ? '#FFFFFF' : 'transparent'}
                  strokeWidth={1}
                  onPress={() => {
                    if (!isEligible) return;
                    const matched = offers.find((o) => o.section.sectionCode === section.sectionCode);
                    if (matched) onSectionPress(matched);
                  }}
                />
              );
            })}
          </Svg>
          <Animated.View style={{ position: 'absolute', top: 0, opacity: dimAnim }} pointerEvents="none">
            <Svg width={FLOORPLAN_WIDTH} height={floorplanHeight}>
              {floorplan.sections.map((section) => {
                const offer = offers.find((o) => o.section.sectionCode === section.sectionCode);
                if (offer?.zone.id === selectedZoneId) return null;
                const points = section.points.map((p) => `${p.x * dims.scaleX},${p.y * dims.scaleY}`).join(' ');
                return (
                  <Polygon
                    key={section.sectionCode}
                    points={points}
                    fill={Theme.colors.grey[200]}
                    fillOpacity={0.7}
                    stroke={Theme.colors.grey[600]}
                    strokeWidth={1}
                  />
                );
              })}
            </Svg>
          </Animated.View>
        </View>
      )}

      {/* Flat seat-grid */}
      {seatOverview && availability && (
        <SeatGrid
          seatOverview={seatOverview}
          availability={availability}
          selectedSeatIds={selectedSeatIds}
          onSeatToggle={onSeatToggle}
          selectedZoneId={selectedZoneId}
          dimAnim={dimAnim}
        />
      )}
    </View>
  );
};

// ─── Seat grid sub-component ─────────────────────────────────────────────────

type SeatGridProps = {
  seatOverview: SeatOverview;
  availability: EventAvailability;
  selectedSeatIds: Set<number>;
  onSeatToggle: (seatId: number) => void;
  selectedZoneId: number | null;
  dimAnim: Animated.Value;
};

const SeatGrid: React.FC<SeatGridProps> = ({ seatOverview, availability, selectedSeatIds, onSeatToggle, selectedZoneId, dimAnim }) => {
  const layout = computeGridLayout(seatOverview);
  const stage = computeStageLayout(seatOverview);
  if (!layout) return null;

  const { gridW, gridH, svgW, svgH, containerHeight } = layout;
  const zoneColor = buildZoneColorMap(availability);
  const { seats, stageStartRow } = seatOverview;

  return (
    <View style={[styles.container, { height: containerHeight }]}>
      <Svg width={svgW} height={svgH} viewBox={`0 0 ${gridW} ${gridH}`}>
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
          let fill: string;
          if (isSelected) fill = Theme.colors.yellow[200];
          else if (seat.status === 'na') fill = '#E5E7EB';
          else if (seat.status === 'taken' || seat.status === 'unavailable') fill = '#CCCCCC';
          else fill = zoneColor[seat.zoneId] ?? '#CCCCCC';
          return (
            <Circle
              key={i}
              cx={cx}
              cy={cy}
              r={DOT / 2}
              fill={fill}
              fillOpacity={isTappable ? 0.2 : 1}
              stroke={isSelected ? '#000000' : fill}
              strokeWidth={1}
              onPress={isTappable ? () => onSeatToggle(seat.seatId) : undefined}
            />
          );
        })}
      </Svg>
      <Animated.View style={{ position: 'absolute', top: 0, opacity: dimAnim }} pointerEvents="none">
        <Svg width={svgW} height={svgH} viewBox={`0 0 ${gridW} ${gridH}`}>
          {seats.map((seat, i) => {
            if (seat.zoneId === selectedZoneId) return null;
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
        <View style={[styles.stageBar, { width: svgW * 0.6, marginTop: 8 }]}>
          <SvgText>{stage.label}</SvgText>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  container: {
    width: FLOORPLAN_WIDTH,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
  stageBar: {
    height: 22,
    borderRadius: 4,
    backgroundColor: Theme.colors.darkBlue[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default FloorplanView;
