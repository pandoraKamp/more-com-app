import React, { useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DETAILS_HEADER_HEIGHT, useDetailsPage } from '../components/useDetailsPage';
import useArtistDetailsData from './useArtistDetailsData';
import { useEntryUrlPath } from '../components/useEntryUrlPath';
import { useDetailsShare } from '../components/useDetailsShare';

import { BottomSheetRef } from '@components/BottomSheet';
import DetailsScaffold from '../components/DetailsScaffold';
import LoginPrompt from '@screens/Home/LoginPrompt';
import ArtistDetailsSkeleton from './ArtistDetailsSkeleton';
import ArtistDetailsInfo from './ArtistDetailsInfo';
import Spacer from '@components/Spacer';

const BANNER_BELOW_FOLLOW_BUTTON = 50;

type Props = {
  artistNodeId: number;
};

/** Artist profile: avatar over the blurred profile image, upcoming events, Spotify, socials, bio, media. */
const ArtistView: React.FC<Props> = ({ artistNodeId }) => {
  const { loading, artist, eventGroups, media } = useArtistDetailsData(artistNodeId);
  const { top } = useSafeAreaInsets();
  const [profileHeaderHeight, setProfileHeaderHeight] = useState<number | null>(null);
  // Banner (and its white fade) ends 50px below the follow button. Content starts at top + header (60).
  const bannerHeight =
    profileHeaderHeight != null
      ? top + DETAILS_HEADER_HEIGHT + profileHeaderHeight + BANNER_BELOW_FOLLOW_BUTTON
      : undefined;
  const page = useDetailsPage(artist?.profileImg ?? undefined, { bannerHeight });
  const loginRef = useRef<BottomSheetRef>(null);
  const share = useDetailsShare(useEntryUrlPath(), artist?.title);

  return (
    <>
      {/* No sticky buy button and no heart on artist pages */}
      <DetailsScaffold
        page={page}
        loading={loading}
        skeleton={<ArtistDetailsSkeleton />}
        title={artist?.title}
        onSharePress={share}
      >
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
            onProfileHeaderHeight={setProfileHeaderHeight}
          />
        ) : null}
        <Spacer spacing={64}/>
      </DetailsScaffold>
      <LoginPrompt ref={loginRef} onDismiss={() => loginRef.current?.hide()} />
    </>
  );
};

export default ArtistView;
