import React from 'react';
import { StyleSheet, Text } from 'react-native';

import type { MappedVenue } from '../../../mappings/getVenueDetails';

import Spacer from '@components/Spacer';
import VenueCover from './VenueCover';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';

import { Theme } from '@theme';

type Props = {
  venue: MappedVenue;
  /** Tint for the name and location — matches the header icons over the banner. */
  contentColor: string;
  /** The cover's banner and logo have loaded. */
  onCoverReady?: () => void;
};

/** Square cover (banner + white logo), venue name and location line. */
const VenueProfileHeader: React.FC<Props> = ({ venue, onCoverReady }) => {
  const location = [venue.address, venue.area, venue.city].filter(Boolean).join(', ');
  const eventLocation = venue.address ? `${venue.address}, ${venue.city}` : venue.city;

  return (
    <>
      <VenueCover bannerUrl={venue.bannerUrl} logoUrl={venue.logoUrl} onReady={onCoverReady} />
      <Spacer spacing={16} />
      <Text style={styles.name}>{venue.name}</Text>
      {location ? (
        <OrderListItemRow title={eventLocation} icon={'location-marker'} color={Theme.colors.darkBlue[900]} />
      ) : null}
    </>
  );
};

const styles = StyleSheet.create({
  name: {
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
  },
  location: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
});

export default VenueProfileHeader;
