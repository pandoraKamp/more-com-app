import React, { useEffect, useMemo, useRef } from 'react';
import { View, Image, StyleSheet, Animated, Dimensions } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { GestureDetector } from 'react-native-gesture-handler';
import Reanimated from 'react-native-reanimated';

import { usePinchZoom } from '../helpers/usePinchZoom';

import SeatGrid from './SeatGrid';
import SplitCircle from './SplitCircle';

import { FLOORPLAN_WIDTH, computeFloorplanDimensions } from '../helpers/floorplanHelper';
import { Theme } from '@theme';
import type { SectionOffer } from '../../../types/ticketing';
import { useBooking, useEventData } from '../helpers/SectionPickerContext';

const MAX_SEAT_GRID_HEIGHT = Dimensions.get('window').height * 0.4;

type Props = {
  /** Two-level venue with a section chosen: show only its seat grid, not the floorplan. */
  seatsOnly: boolean;
  onLayout?: (height: number) => void;
  maxHeight?: number;
  onZoomChange?: (isZoomed: boolean, resetZoom: () => void) => void;
};

function polygonCentroid(points: { x: number; y: number }[]): { x: number; y: number } {
  const n = points.length;
  if (n === 0) return { x: 0, y: 0 };
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / n, y: sum.y / n };
}


/** The venue: floorplan image, interactive section polygons, or a seat grid. */
const FloorplanView: React.FC<Props> = ({ seatsOnly, onLayout, maxHeight, onZoomChange }) => {
  const data = useEventData();
  const { availability, seatOverview, eligibleCodes, floorplanOffers: offers } = data;
  const floorplan = seatsOnly ? null : data.floorplan;
  const imageSize = seatsOnly ? null : data.imageSize;
  const floorplanImageUrl = seatsOnly ? null : data.floorplanImageUrl;
  const { selectedSeatIds, onSeatToggle, onOfferTap: onSectionPress, selectedOffer, flyToBag, flyRequest, orphanSeatIds, isAtMaxQuantity } =
    useBooking();
  const selectedZoneId = selectedOffer?.zone.id ?? null;

  const dims = imageSize ? computeFloorplanDimensions(imageSize, maxHeight) : null;
  const floorplanHeight = dims?.height ?? 200;

  // sectionCode -> offer, so the polygon loops don't scan `offers` for every section
  const offerBySection = useMemo(() => {
    const m = new Map<number, SectionOffer>();
    for (const o of offers) if (!m.has(o.section.sectionCode)) m.set(o.section.sectionCode, o);
    return m;
  }, [offers]);

  // sectionCode -> zones bookable there. The floorplan's zoneColors also lists zones
  // that can't be booked (hidden behind a discount code, sold out); the split circle
  // shows only these.
  const bookableZonesBySection = useMemo(() => {
    const m = new Map<number, Set<number>>();
    for (const o of offers) {
      if (!m.has(o.section.sectionCode)) m.set(o.section.sectionCode, new Set());
      m.get(o.section.sectionCode)!.add(o.zone.id);
    }
    return m;
  }, [offers]);

  const dimAnim = useRef(new Animated.Value(0)).current;
  const prevZoneId = useRef<number | null>(null);

  useEffect(() => {
    if (seatOverview) {
      // In seat-grid mode: snap dim to 1 immediately on first zone entry, animate on zone switch
      const wasAlreadySelected = prevZoneId.current != null;
      prevZoneId.current = selectedZoneId;
      if (selectedZoneId != null) {
        if (wasAlreadySelected) {
          Animated.timing(dimAnim, { toValue: 1, duration: 150, useNativeDriver: true }).start();
        } else {
          dimAnim.setValue(1);
        }
      } else {
        dimAnim.setValue(0);
      }
      return;
    }
    prevZoneId.current = selectedZoneId;
    Animated.timing(dimAnim, {
      toValue: selectedZoneId != null ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [selectedZoneId, seatOverview]);

  // Pinch zoom for the static image floorplan
  const { gesture: imageGesture, animStyle: imageAnimStyle, isZoomed: imageZoomed, resetZoom: imageReset } =
    usePinchZoom({ contentW: FLOORPLAN_WIDTH, contentH: floorplanHeight });

  // Pinch zoom for the interactive zone floorplan. Pan bounds use the width the
  // image actually renders at (dims.width), which can be narrower than FLOORPLAN_WIDTH.
  const { gesture: floorplanGesture, animStyle: floorplanAnimStyle, isZoomed: floorplanZoomed, resetZoom: floorplanReset } =
    usePinchZoom({ contentW: dims?.width ?? FLOORPLAN_WIDTH, contentH: floorplanHeight });

  useEffect(() => {
    if (floorplanImageUrl && imageSize && !floorplan) {
      onZoomChange?.(imageZoomed, imageReset);
    }
  }, [imageZoomed]);

  useEffect(() => {
    if (floorplan && dims) {
      onZoomChange?.(floorplanZoomed, floorplanReset);
    }
  }, [floorplanZoomed]);

  return (
    <View style={styles.wrapper} onLayout={onLayout ? (e) => onLayout(e.nativeEvent.layout.height) : undefined}>
      {/* Static floorplan image — zoomable */}
      {floorplanImageUrl && imageSize && !seatOverview && !floorplan ? (
        <View style={{ width: FLOORPLAN_WIDTH, height: floorplanHeight }}>
          <GestureDetector gesture={imageGesture}>
            <Reanimated.View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Reanimated.View style={imageAnimStyle}>
                <Image
                  source={{ uri: floorplanImageUrl }}
                  style={{ width: FLOORPLAN_WIDTH, height: floorplanHeight }}
                  resizeMode="contain"
                />
              </Reanimated.View>
            </Reanimated.View>
          </GestureDetector>
        </View>
      ) : null}

      {/* Interactive zone floorplan — zoomable */}
      {floorplan && dims && !seatOverview ? (
        <View style={[styles.container, { height: floorplanHeight }]}>
          <GestureDetector gesture={floorplanGesture}>
            <Reanimated.View style={[{ width: dims.width, height: floorplanHeight }, floorplanAnimStyle]}>
              <Image
                source={{ uri: floorplan.imageUrl }}
                style={[styles.roundedImage, { width: dims.width, height: floorplanHeight }]}
                resizeMode="contain"
              />
              <Svg style={StyleSheet.absoluteFill} width={dims.width} height={floorplanHeight}>
                {floorplan.sections.map((section) => {
                  const isEligible = eligibleCodes.has(section.sectionCode);
                  const offer = offerBySection.get(section.sectionCode);
                  const fill = isEligible
                    ? (offer?.zone.colorHex ?? section.primaryColorHex)
                    : 'transparent';
                  const points = section.points.map((p) => `${p.x * dims.scaleX},${p.y * dims.scaleY}`).join(' ');
                  const bookableZones = bookableZonesBySection.get(section.sectionCode);
                  const zoneIds = Object.keys(section.zoneColors)
                    .map(Number)
                    .filter((id) => bookableZones?.has(id));
                  const isMultiZone = zoneIds.length > 1;
                  const centroid = isMultiZone ? polygonCentroid(section.points) : null;

                  return (
                    <React.Fragment key={section.sectionCode}>
                      <Polygon
                        points={points}
                        fill={fill}
                        fillOpacity={isEligible ? 0.2 : 0.15}
                        stroke={isEligible ? Theme.colors.white : 'transparent'}
                        strokeWidth={1}
                        onPress={() => {
                          if (!isEligible) return;
                          const matched = offerBySection.get(section.sectionCode);
                          if (matched) onSectionPress(matched);
                        }}
                      />
                      {isMultiZone && centroid ? (
                        <SplitCircle
                          cx={centroid.x * dims.scaleX}
                          cy={centroid.y * dims.scaleY}
                          r={8}
                          colors={zoneIds.map((id) => section.zoneColors[id] ?? section.primaryColorHex)}
                        />
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </Svg>
              <Animated.View style={{ position: 'absolute', top: 0, opacity: dimAnim }} pointerEvents="none">
                <Svg width={dims.width} height={floorplanHeight}>
                  {floorplan.sections.map((section) => {
                    const offer = offerBySection.get(section.sectionCode);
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
            </Reanimated.View>
          </GestureDetector>
        </View>
      ) : null}

      {/* Flat seat-grid */}
      {seatOverview ? (
        <SeatGrid
          seatOverview={seatOverview}
          availability={availability}
          selectedSeatIds={selectedSeatIds}
          onSeatToggle={onSeatToggle}
          onSeatAdded={flyToBag.launchFlight}
          onSeatRemoved={flyToBag.pulseBag}
          flyRequest={flyRequest}
          orphanSeatIds={orphanSeatIds}
          canAddSeats={!isAtMaxQuantity}
          selectedZoneId={selectedZoneId}
          dimAnim={dimAnim}
          maxHeight={MAX_SEAT_GRID_HEIGHT}
          onZoomChange={floorplan ? undefined : onZoomChange}
        />
      ) : null}
    </View>
  );
};


const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, alignItems: 'center' },
  // No overflow clipping here: the zoomed floorplan must be free to grow past its
  // resting bounds. Layout stays within FLOORPLAN_WIDTH; only the transform overflows.
  container: {
    width: FLOORPLAN_WIDTH,
    backgroundColor: 'transparent',
    alignItems: 'center',
    overflow: 'visible',
  },
  // Rounded corners at rest, applied to the image instead of clipping the container.
  roundedImage: {
    borderRadius: 8,
  },
});

export default FloorplanView;
