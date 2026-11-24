import React, { useRef } from 'react';

import { useDetailsPage } from '../components/useDetailsPage';
import useArtistDetailsData from './useArtistDetailsData';

import { BottomSheetRef } from '@components/BottomSheet';
import DetailsScaffold from '../components/DetailsScaffold';
import LoginPrompt from '@screens/Home/LoginPrompt';
import ArtistDetailsSkeleton from './ArtistDetailsSkeleton';
import ArtistDetailsInfo from './ArtistDetailsInfo';

type Props = {
  artistNodeId: number;
};

/** Artist profile: avatar over the blurred profile image, upcoming events, Spotify, socials, bio, media. */
const ArtistView: React.FC<Props> = ({ artistNodeId }) => {
  const { loading, artist, eventGroups, media } = useArtistDetailsData(artistNodeId);
  const page = useDetailsPage(artist?.profileImg ?? undefined);
  const loginRef = useRef<BottomSheetRef>(null);

  return (
    <>
      {/* No sticky buy button and no heart on artist pages */}
      <DetailsScaffold page={page} loading={loading} skeleton={<ArtistDetailsSkeleton />} title={artist?.title}>
        {artist ? (
          <ArtistDetailsInfo
            artist={artist}
            eventGroups={eventGroups}
            media={media}
            bannerImageUrl={page.bannerImageUrl}
            bannerHeight={page.bannerHeight}
            isDarkImage={page.isDarkImage}
            onAuthRequired={() => loginRef.current?.show()}
            onContentHeight={page.setInfoContentBottom}
          />
        ) : null}
      </DetailsScaffold>
      <LoginPrompt ref={loginRef} onDismiss={() => loginRef.current?.hide()} />
    </>
  );
};

export default ArtistView;
