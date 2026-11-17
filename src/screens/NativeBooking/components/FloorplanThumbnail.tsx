import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';

import { FLOORPLAN_WIDTH, computeFloorplanDimensions } from '../helpers/floorplanHelper';
import { Theme } from '@theme';
import type { Floorplan, SectionOffer } from '../../../types/ticketing';

const THUMB_WIDTH = 100;
const THUMB_SCALE = THUMB_WIDTH / FLOORPLAN_WIDTH;

type Props = {
  floorplan: Floorplan;
  imageUrl: string;
  imageSize: { width: number; height: number } | null;
  selectedSectionCode: number;
  offers: SectionOffer[];
};

const FloorplanThumbnail: React.FC<Props> = ({
  floorplan,
  imageUrl,
  imageSize,
  selectedSectionCode,
  offers,
}) => {
  const dims = imageSize ? computeFloorplanDimensions(imageSize) : null;
  if (!dims) return null;

  const thumbH = dims.height * THUMB_SCALE;
  const thumbW = dims.width * THUMB_SCALE;
  const scaleX = dims.scaleX * THUMB_SCALE;
  const scaleY = dims.scaleY * THUMB_SCALE;

  return (
    <View style={[styles.container, { width: THUMB_WIDTH, height: thumbH }]}>
      <View style={{ width: thumbW, height: thumbH }}>
        <Image
          source={{ uri: imageUrl }}
          style={{ width: thumbW, height: thumbH }}
          resizeMode="contain"
        />
        <Svg style={StyleSheet.absoluteFill} width={thumbW} height={thumbH}>
          {floorplan.sections.map((section) => {
            const isSelected = section.sectionCode === selectedSectionCode;
            const offer = offers.find((o) => o.section.sectionCode === section.sectionCode);
            const fill = isSelected
              ? (offer?.zone.colorHex ?? section.primaryColorHex)
              : Theme.colors.grey[200];
            const points = section.points.map((p) => `${p.x * scaleX},${p.y * scaleY}`).join(' ');
            return (
              <Polygon
                key={section.sectionCode}
                points={points}
                fill={fill}
                fillOpacity={isSelected ? 0.5 : 0.6}
                stroke={isSelected ? Theme.colors.white : 'transparent'}
                strokeWidth={1}
              />
            );
          })}
        </Svg>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
});

export default React.memo(FloorplanThumbnail);
