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

  // Only the selected section is drawn — outlining every section cost one SVG
  // node per section for a thumbnail this small.
  const selected = floorplan.sections.find((s) => s.sectionCode === selectedSectionCode);
  const selectedPoints = selected?.points.map((p) => `${p.x * scaleX},${p.y * scaleY}`).join(' ') ?? null;
  const selectedFill =
    offers.find((o) => o.section.sectionCode === selectedSectionCode)?.zone.colorHex ??
    selected?.primaryColorHex ??
    Theme.colors.grey[200];

  return (
    <View style={[styles.container, { width: THUMB_WIDTH, height: thumbH }]}>
      <View style={{ width: thumbW, height: thumbH }}>
        <Image
          source={{ uri: imageUrl }}
          style={{ width: thumbW, height: thumbH }}
          resizeMode="contain"
        />
        {selectedPoints ? (
          <Svg style={StyleSheet.absoluteFill} width={thumbW} height={thumbH}>
            <Polygon
              points={selectedPoints}
              fill={selectedFill}
              fillOpacity={0.5}
              stroke={Theme.colors.white}
              strokeWidth={1}
            />
          </Svg>
        ) : null}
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
    backgroundColor: Theme.colors.grey[200],
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
});

export default React.memo(FloorplanThumbnail);
