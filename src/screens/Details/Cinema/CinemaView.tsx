import React from 'react';

import type { EventPage } from '../components/useEventPage';
import { useDetailsPage } from '../components/useDetailsPage';

import DetailsScaffold from '../components/DetailsScaffold';
import EventDetailsSkeleton from '../components/EventDetailsSkeleton';
import LoginPrompt from '@screens/Home/LoginPrompt';
import CinemaDetailsInfo from './CinemaDetailsInfo';

type Props = {
  event: EventPage & { trailerUrl: string };
};

/** Movie with a trailer: same event data and actions as EventView, trailer-led layout. */
const CinemaView: React.FC<Props> = ({ event }) => {
  const page = useDetailsPage(event.content?.bannerUrl ?? undefined);

  return (
    <>
      <DetailsScaffold
        page={page}
        loading={event.loading}
        skeleton={<EventDetailsSkeleton />}
        title={event.content?.title}
        buyButtonLabel={event.buyButtonLabel}
        onButtonPress={event.handleBuyPress}
        buyLoading={event.buyLoading}
        isFavorite={event.isFavorite}
        favoriteDisabled={event.favoritePending}
        onFavoritePress={event.toggleFavorite}
      >
        <CinemaDetailsInfo
          content={event.content}
          trailerUrl={event.trailerUrl}
          bannerHeight={page.bannerHeight}
          onContentHeight={page.setInfoContentBottom}
        />
      </DetailsScaffold>
      <LoginPrompt ref={event.loginRef} onDismiss={() => event.loginRef.current?.hide()} />
    </>
  );
};

export default CinemaView;
