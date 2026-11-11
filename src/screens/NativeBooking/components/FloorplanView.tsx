import React, { useEffect, useRef } from 'react';
import { View, Image, StyleSheet, Animated, Dimensions } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import type { SeatOverview } from '../../../utils/tellerParser';
import { FLOORPLAN_WIDTH, computeFloorplanDimensions } from '../helpers/floorplanHelper';

const MAX_SEAT_GRID_HEIGHT = Dimensions.get('window').height * 0.4;
import { Theme } from '@theme';
import type { EventAvailability, Floorplan, SectionOffer } from '../../../types/ticketing';
import SeatGrid from './SeatGrid';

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
  maxHeight?: number;
  onZoomChange?: (isZoomed: boolean, resetZoom: () => void) => void;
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
  maxHeight,
  onZoomChange,
}) => {
  const dims = imageSize ? computeFloorplanDimensions(imageSize, maxHeight) : null;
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
      {floorplanImageUrl && imageSize ? (
        <View style={[styles.container, { height: floorplanHeight }]}>
          <Image
            source={{ uri: floorplanImageUrl }}
            style={{ width: FLOORPLAN_WIDTH, height: floorplanHeight }}
            resizeMode="contain"
          />
        </View>
      ) : null}

      {/* Interactive zone floorplan */}
      {floorplan && dims ? (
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
              const fill = isEligible
                ? (offer?.zone.colorHex ?? section.primaryColorHex)
                : 'transparent';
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
      ) : null}

      {/* Flat seat-grid */}
      {seatOverview && availability ? (
        <SeatGrid
          seatOverview={seatOverview}
          availability={availability}
          selectedSeatIds={selectedSeatIds}
          onSeatToggle={onSeatToggle}
          selectedZoneId={selectedZoneId}
          dimAnim={dimAnim}
          maxHeight={MAX_SEAT_GRID_HEIGHT}
          onZoomChange={onZoomChange}
        />
      ) : null}
    </View>
  );
};


const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, alignItems: 'center' },
  container: {
    width: FLOORPLAN_WIDTH,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    alignItems: 'center',
  },
});

export default FloorplanView;
