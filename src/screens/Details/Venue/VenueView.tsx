import React from 'react';

import { useDetailsPage } from '../components/useDetailsPage';
import useVenueDetailsData from './useVenueDetailsData';

import DetailsScaffold from '../components/DetailsScaffold';
import VenueDetailsSkeleton from './VenueDetailsSkeleton';
import VenueDetailsInfo from './VenueDetailsInfo';

type Props = {
  venueCode: string;
};

/** Venue profile: logo + name over the blurred banner, contact, info and location map. */
const VenueView: React.FC<Props> = ({ venueCode }) => {
  const { loading, venue } = useVenueDetailsData(venueCode);
  const page = useDetailsPage(venue?.bannerUrl ?? undefined);

  return (
    // No sticky buy button and no heart on venue pages
    <DetailsScaffold page={page} loading={loading} skeleton={<VenueDetailsSkeleton />} title={venue?.name}>
      {venue ? (
        <VenueDetailsInfo
          venue={venue}
          bannerImageUrl={page.bannerImageUrl}
          bannerHeight={page.bannerHeight}
          isDarkImage={page.isDarkImage}
          onContentHeight={page.setInfoContentBottom}
        />
      ) : null}
    </DetailsScaffold>
  );
};

export default VenueView;
