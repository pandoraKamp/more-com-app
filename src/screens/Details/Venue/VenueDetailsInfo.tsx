import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MappedVenue } from '../../../mappings/getVenueDetails';

import BlurredBanner from '../components/BlurredBanner';
import DescriptionSection from '../components/DescriptionSection';
import MapSection from '../components/MapSection';
import VenueProfileHeader from './VenueProfileHeader';
import VenueContactInfo from './VenueContactInfo';

import { Theme } from '@theme';

type Props = {
  venue: MappedVenue;
  bannerImageUrl: string | null;
  bannerHeight: number;
  isDarkImage: boolean;
  onContentHeight: (height: number) => void;
};

/** Venue layout: logo + name over the (optional) blurred banner, then contact, info and location. */
const VenueDetailsInfo: React.FC<Props> = ({ venue, bannerImageUrl, bannerHeight, isDarkImage, onContentHeight }) => {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const headerContentColor = isDarkImage ? Theme.colors.white : Theme.colors.darkBlue[900];

  return (
    <>
      {bannerImageUrl ? <BlurredBanner imageUrl={bannerImageUrl} height={bannerHeight} /> : null}

      <View
        style={[styles.content, { top: top + 60 }]}
        onLayout={(e) => onContentHeight(top + 60 + e.nativeEvent.layout.height)}
      >
        <VenueProfileHeader venue={venue} contentColor={headerContentColor} />
        <VenueContactInfo phones={venue.phones} email={venue.email} />
        {venue.info ? <DescriptionSection description={venue.info} title={t('Info')} /> : null}
        <MapSection
          venueLatitude={venue.latitude}
          venueLongitude={venue.longitude}
          venueName={venue.name}
          venueAddress={venue.address}
          venueCity={venue.city}
          imageUrl={venue.logoUrl ?? venue.bannerUrl}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, position: 'absolute', left: 0, right: 0 },
});

export default VenueDetailsInfo;
