import React from 'react';

import type { EventPage } from '../components/useEventPage';
import { useDetailsPage } from '../components/useDetailsPage';

import DetailsScaffold from '../components/DetailsScaffold';
import EventDetailsSkeleton from '../components/EventDetailsSkeleton';
import LoginPrompt from '@screens/Home/LoginPrompt';
import EventDetailsInfo from './EventDetailsInfo';

type Props = {
  event: EventPage;
};

/** Regular event: poster over a blurred backdrop, sticky buy button, favouritable. */
const EventView: React.FC<Props> = ({ event }) => {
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
        onSharePress={event.share}
      >
        <EventDetailsInfo
          content={event.content}
          bannerImageUrl={page.bannerImageUrl}
          bannerHeight={page.bannerHeight}
          onContentHeight={page.setInfoContentBottom}
        />
      </DetailsScaffold>
      <LoginPrompt ref={event.loginRef} onDismiss={() => event.loginRef.current?.hide()} />
    </>
  );
};

export default EventView;
