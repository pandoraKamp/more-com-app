import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import type { MappedEventArtist } from '../../../types/eventDetails';

import { Theme } from '@theme';

const CARD_SIZE = 140;
const avatarPlaceholder = require('../../../../assets/images/placeholder.png');

type Props = {
  artist: MappedEventArtist;
};

/** Actor tile for "Starring": photo, name and character. Not pressable. */
const CinemaCastCard: React.FC<Props> = ({ artist }) => (
  <View style={styles.card}>
    <FastImage
      source={artist.imageUrl ? { uri: artist.imageUrl } : avatarPlaceholder}
      style={styles.image}
      resizeMode={FastImage.resizeMode.cover}
    />
    <Text style={styles.name} numberOfLines={1}>
      {artist.name}
    </Text>
    {artist.character ? (
      <Text style={styles.character} numberOfLines={1}>
        {artist.character}
      </Text>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  card: { width: CARD_SIZE },
  image: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    borderRadius: 8,
  },
  name: {
    marginTop: 8,
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
  character: {
    marginTop: 4,
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
});

export default CinemaCastCard;
