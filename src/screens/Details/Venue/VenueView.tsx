import React, { useCallback, useEffect, useState } from 'react';

import { useDetailsPage } from '../components/useDetailsPage';
import useVenueDetailsData from './useVenueDetailsData';
import { useVenueBooking } from './useVenueBooking';
import { useEntryUrlPath } from '../components/useEntryUrlPath';
import { useDetailsShare } from '../components/useDetailsShare';

import DetailsScaffold from '../components/DetailsScaffold';
import VenueDetailsSkeleton from './VenueDetailsSkeleton';
import VenueDetailsInfo from './VenueDetailsInfo';
import EventDetailsError from '../components/EventDetailsError';

const COVER_READY_TIMEOUT_MS = 3000;

/** Venue profile: cover, name, description and location map; a tickets button when it has upcoming dates. */
const VenueView: React.FC = () => {
  const { loading, error, retry, venue, dates } = useVenueDetailsData();
  const { buyButtonLabel, onBuyPress } = useVenueBooking(dates);
  const page = useDetailsPage(venue?.bannerUrl ?? undefined);
  const share = useDetailsShare(useEntryUrlPath(), venue?.name);

  // The data is in, but the cover's banner and white logo still decode/draw after mounting: keep
  // the skeleton on top of the mounted content until the cover reports it's ready.
  const [coverReady, setCoverReady] = useState(false);
  const onCoverReady = useCallback(() => setCoverReady(true), []);
  useEffect(() => {
    if (loading) {
      setCoverReady(false);
      return;
    }
    // Safety net: an image that never reports (e.g. a broken logo) can't hold the skeleton forever
    const timeout = setTimeout(() => setCoverReady(true), COVER_READY_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [loading]);

  if (error && !loading) {
    return <EventDetailsError onRetry={retry} />;
  }

  return (
    // No heart on venue pages; the tickets button only with upcoming dates
    <DetailsScaffold
      page={page}
      loading={loading}
      contentReady={coverReady}
      skeleton={<VenueDetailsSkeleton />}
      title={venue?.name}
      onSharePress={share}
      buyButtonLabel={buyButtonLabel}
      onButtonPress={onBuyPress}
      // The store's dates belong to whichever event was opened last, not this venue
      buyDates={dates}
    >
      {venue ? (
        <VenueDetailsInfo
          venue={venue}
          bannerImageUrl={page.bannerImageUrl}
          bannerHeight={page.bannerHeight}
          isDarkImage={page.isDarkImage}
          onContentHeight={page.setInfoContentBottom}
          onCoverReady={onCoverReady}
        />
      ) : null}
    </DetailsScaffold>
  );
};

export default VenueView;
