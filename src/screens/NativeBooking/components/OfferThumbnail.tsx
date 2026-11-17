import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Svg, { Polygon, Rect } from 'react-native-svg';

import { THUMB_SIZE, computeThumbScale } from '../helpers/floorplanHelper';

import { Theme } from '@theme';
import type { SeatOverview } from '../../../utils/tellerParser';
import type { Floorplan, SectionOffer } from '../../../types/ticketing';

type ThumbProps = {
  offer: SectionOffer;
  floorplan: Floorplan | null;
  seatOverview: SeatOverview | null;
  imageSize: { width: number; height: number } | null;
  floorplanImageUrl: string | null;
};

const OfferThumbnail: React.FC<ThumbProps> = ({ offer, floorplan, seatOverview, imageSize, floorplanImageUrl }) => {
  const resolvedImageUrl = floorplanImageUrl ?? floorplan?.imageUrl ?? null;
  if (floorplan && imageSize && resolvedImageUrl) {
    const { scale } = computeThumbScale(imageSize);
    const imgW = imageSize.width * scale;
    const imgH = imageSize.height * scale;
    return (
      <View style={styles.thumb}>
        <View style={{ width: imgW, height: imgH }}>
          <Image
            source={{ uri: resolvedImageUrl as string }}
            style={{ width: imgW, height: imgH }}
            resizeMode="contain"
          />
          <Svg width={imgW} height={imgH} style={StyleSheet.absoluteFill}>
            {floorplan.sections.map((sec) => {
              const isActive = sec.sectionCode === offer.section.sectionCode;
              const points = sec.points.map((p) => `${p.x * scale},${p.y * scale}`).join(' ');
              return (
                <Polygon
                  key={sec.sectionCode}
                  points={points}
                  fill={isActive ? offer.zone.colorHex : Theme.colors.grey[200]}
                  fillOpacity={isActive ? 0.5 : 0.6}
                  stroke={isActive ? '#FFFFFF' : 'transparent'}
                  strokeWidth={0.5}
                />
              );
            })}
          </Svg>
        </View>
      </View>
    );
  }

  if (seatOverview) {
    const { seats, rowCount, columnCount } = seatOverview;
    if (rowCount === 0 || columnCount === 0)
      return <View style={[styles.thumb, { backgroundColor: offer.zone.colorHex + '22' }]} />;
    const PAD = 8,
      STAGE_H = 4;
    const STEP_X = (THUMB_SIZE - PAD * 2) / columnCount;
    const STEP_Y = (THUMB_SIZE - PAD * 2 - STAGE_H - 3) / rowCount;
    const RW = Math.max(1, STEP_X * 0.85);
    const RH = Math.max(1, STEP_Y * 0.6);
    const stageBarX = (THUMB_SIZE - 20) / 2;
    const stageBarY = THUMB_SIZE - PAD - STAGE_H;
    return (
      <View style={styles.thumb}>
        <Svg width={THUMB_SIZE} height={THUMB_SIZE} style={StyleSheet.absoluteFill}>
          <Rect x={stageBarX} y={stageBarY} width={20} height={STAGE_H} rx={0} fill={Theme.colors.grey[900]} />
          {seats.map((seat, i) => {
            if (seat.status === 'na') return null;
            const x = PAD + (seat.columnIndex - 1) * STEP_X + (STEP_X - RW) / 2;
            const y = PAD + (seat.rowIndex - 1) * STEP_Y + (STEP_Y - RH) / 2;
            return (
              <Rect
                key={i}
                x={x}
                y={y}
                width={RW}
                height={RH}
                rx={0.5}
                fill={seat.zoneId === offer.zone.id ? offer.zone.colorHex : Theme.colors.grey[600]}
              />
            );
          })}
        </Svg>
      </View>
    );
  }

  if (floorplanImageUrl) {
    return (
      <View style={styles.thumb}>
        <Image
          source={{ uri: floorplanImageUrl }}
          style={[StyleSheet.absoluteFill, { borderRadius: 8 }]}
          resizeMode="cover"
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: offer.zone.colorHex + '44', borderRadius: 8 }]} />
      </View>
    );
  }

  return (
    <View
      style={[styles.thumb, { backgroundColor: offer.zone.colorHex + '22', borderColor: offer.zone.colorHex + '55' }]}
    />
  );
};

const styles = StyleSheet.create({
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    backgroundColor: Theme.colors.grey[200],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    flexShrink: 0,
    overflow: 'hidden',
  },
});

export default OfferThumbnail;
