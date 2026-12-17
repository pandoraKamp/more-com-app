import React from 'react';

import type { EventPage } from '../components/useEventPage';
import Config from 'react-native-config';

import { useDetailsPage } from '../components/useDetailsPage';
import { usePosterBannerHeight } from './usePosterBannerHeight';

import DetailsScaffold from '../components/DetailsScaffold';
import CinemaDetailsSkeleton from './CinemaDetailsSkeleton';
import LoginPrompt from '@screens/Home/LoginPrompt';
import CinemaDetailsInfo from './CinemaDetailsInfo';

const toAbsolute = (url?: string | null) =>
  url ? (url.startsWith('http') ? url : `${Config.BASE_URL_HOME}/${url.replace(/^\/+/, '')}`) : undefined;

type Props = {
  event: EventPage;
};

/** Movie (isMovie): same event data and actions as EventView, trailer/poster-led layout. */
const CinemaView: React.FC<Props> = ({ event }) => {
  const posterUrl = toAbsolute(event.content?.movie?.posterUrl ?? event.content?.bannerUrl);
  // The banner takes the poster's shape, so the whole poster shows at full width
  const bannerHeight = usePosterBannerHeight(posterUrl);
  const page = useDetailsPage(posterUrl, { bannerHeight });

  return (
    <>
      <DetailsScaffold
        page={page}
        loading={event.loading}
        skeleton={<CinemaDetailsSkeleton />}
        title={event.content?.title}
        buyButtonLabel={event.buyButtonLabel}
        onButtonPress={event.handleBuyPress}
        buyLoading={event.buyLoading}
        isFavorite={event.isFavorite}
        favoriteDisabled={event.favoritePending}
        onFavoritePress={event.toggleFavorite}
        onSharePress={event.share}
        lightHeader
      >
        <CinemaDetailsInfo
          content={event.content}
          posterUrl={posterUrl}
          trailerUrl={event.trailerUrl}
          duration={event.duration}
          bannerHeight={page.bannerHeight}
          onContentHeight={page.setInfoContentBottom}
        />
      </DetailsScaffold>
      <LoginPrompt ref={event.loginRef} onDismiss={() => event.loginRef.current?.hide()} />
    </>
  );
};

export default CinemaView;
