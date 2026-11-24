import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import type { MappedVenue } from '../../../mappings/getVenueDetails';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

type Props = {
  venue: MappedVenue;
  /** Tint for the name and location — matches the header icons over the banner. */
  contentColor: string;
};

/** Circular logo (or placeholder), centered venue name and location line. */
const VenueProfileHeader: React.FC<Props> = ({ venue, contentColor }) => {
  const location = [venue.address, venue.area, venue.city].filter(Boolean).join(', ');

  return (
    <>
      {venue.logoUrl ? (
        <FastImage source={{ uri: venue.logoUrl }} style={styles.logo} resizeMode={FastImage.resizeMode.cover} />
      ) : (
        <View style={[styles.logo, styles.logoPlaceholder]}>
          <MoreIcons name="location-marker" size={48} color={Theme.colors.white} />
        </View>
      )}

      <Spacer spacing={8} />

      <Text style={[styles.name, { color: contentColor }]}>{venue.name}</Text>
      {location ? (
        <>
          <Spacer spacing={8} />
          <Text style={[styles.location, { color: contentColor }]}>{location}</Text>
        </>
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  logo: {
    height: 140,
    width: 140,
    alignSelf: 'center',
    borderRadius: 70,
    borderWidth: 1,
    borderColor: Theme.colors.white,
  },
  logoPlaceholder: {
    backgroundColor: Theme.colors.darkBlue[900],
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    textAlign: 'center',
  },
  location: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
});

export default VenueProfileHeader;
