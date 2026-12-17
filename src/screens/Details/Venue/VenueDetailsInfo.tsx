import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MappedVenue } from '../../../mappings/getVenueDetails';

import BlurredBanner from '../components/BlurredBanner';
import DescriptionSection from '../components/DescriptionSection';
import MapSection from '../components/MapSection';
import VenueProfileHeader from './VenueProfileHeader';

import { Theme } from '@theme';

type Props = {
  venue: MappedVenue;
  bannerImageUrl: string | null;
  bannerHeight: number;
  isDarkImage: boolean;
  onContentHeight: (height: number) => void;
  /** The cover's banner and logo have loaded. */
  onCoverReady?: () => void;
};

/** Venue layout: logo + name over the (optional) blurred banner, then contact, info and location. */
const VenueDetailsInfo: React.FC<Props> = ({
  venue,
  bannerImageUrl,
  bannerHeight,
  isDarkImage,
  onContentHeight,
  onCoverReady,
}) => {
  const { top } = useSafeAreaInsets();
  const headerContentColor = isDarkImage ? Theme.colors.white : Theme.colors.darkBlue[900];

  return (
    <>
      {bannerImageUrl ? (
        <BlurredBanner imageUrl={bannerImageUrl} height={bannerHeight} blurType="light" blurAmount={50} />
      ) : null}

      <View
        style={[styles.content, { top: top + 60 }]}
        onLayout={(e) => onContentHeight(top + 60 + e.nativeEvent.layout.height)}
      >
        <VenueProfileHeader venue={venue} contentColor={headerContentColor} onCoverReady={onCoverReady} />
        {venue.description ? <DescriptionSection description={venue.description} /> : null}
        <MapSection
          venueLatitude={venue.latitude}
          venueLongitude={venue.longitude}
          venueName={venue.name}
          venueAddress={venue.address}
          venueCity={venue.city}
          imageUrl={venue.logoUrl ?? venue.bannerUrl}
          isLogo={!!venue.logoUrl}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, position: 'absolute', left: 0, right: 0 },
});

export default VenueDetailsInfo;
