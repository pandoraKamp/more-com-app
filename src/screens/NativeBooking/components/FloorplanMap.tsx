import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';

import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';

type Props = {
  imageUrl: string;
};

const FloorplanMap: React.FC<Props> = ({ imageUrl }) => {
  const t = useT();
  const [mapOpen, setMapOpen] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(16 / 9);

  const headerBottomRadius = mapOpen ? 0 : 8;

  return (
    <View>
      <View
        style={[
          styles.imageHeader,
          { borderBottomLeftRadius: headerBottomRadius, borderBottomRightRadius: headerBottomRadius },
        ]}
      >
        <Text style={styles.mapHeader}>{t('Map')}</Text>
        <IconButton name={mapOpen ? 'eyeOff' : 'eyeOn'} size={24} onPress={() => setMapOpen((open) => !open)} />
      </View>
      {mapOpen ? (
        <View style={styles.floorplanImageWrapper}>
          <FastImage
            source={{ uri: imageUrl }}
            style={[styles.floorplanImage, { aspectRatio }]}
            resizeMode="contain"
            onLoad={(e) => {
              const { width, height } = e.nativeEvent;
              if (width > 0 && height > 0) setAspectRatio(width / height);
            }}
          />
        </View>
      ) : null}
      <Spacer spacing={16} />
    </View>
  );
};

const BORDER = Theme.colors.grey[700];

const styles = StyleSheet.create({
  imageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderColor: BORDER,
    borderWidth: 1,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  mapHeader: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  floorplanImageWrapper: {
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    overflow: 'hidden',
    borderColor: BORDER,
    borderTopWidth: 0,
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderLeftWidth: 1,
  },
  floorplanImage: {
    width: '100%',
  },
});

export default FloorplanMap;
