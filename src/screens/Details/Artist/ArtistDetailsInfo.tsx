import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MappedArtist, MappedArtistEventGroup } from '../../../mappings/getArtistDetails';
import type { MappedEventMedia } from '../../../types/eventDetails';

import Spacer from '@components/Spacer';
import BlurredBanner from '../components/BlurredBanner';
import ArtistProfileHeader from './ArtistProfileHeader';
import ArtistUpcomingEvents from './ArtistUpcomingEvents';
import ArtistSpotifyEmbed from './ArtistSpotifyEmbed';
import ArtistSocialLinks from './ArtistSocialLinks';
import DescriptionSection from '../components/DescriptionSection';
import MediaSection from '../components/MediaSection';

import { Theme } from '@theme';

type Props = {
  artist: MappedArtist;
  eventGroups: MappedArtistEventGroup[];
  media: MappedEventMedia | null;
  bannerImageUrl: string | null;
  bannerHeight: number;
  isDarkImage: boolean;
  onAuthRequired: () => void;
  onContentHeight: (height: number) => void;
  /** Height of the avatar → follow button block; the banner ends 50px below it. */
  onProfileHeaderHeight: (height: number) => void;
};

const ArtistDetailsInfo: React.FC<Props> = ({
  artist,
  eventGroups,
  media,
  bannerImageUrl,
  bannerHeight,
  isDarkImage,
  onAuthRequired,
  onContentHeight,
  onProfileHeaderHeight,
}) => {
  const { top } = useSafeAreaInsets();

  // Same color as the header icons over the banner
  const headerContentColor = isDarkImage ? Theme.colors.white : Theme.colors.darkBlue[900];

  return (
    <>
      {bannerImageUrl && <BlurredBanner imageUrl={bannerImageUrl} height={bannerHeight} blurType="light" />}

      {/* Content — same absolute positioning offset as EventDetailsInfo */}
      <View
        style={{ paddingHorizontal: 16, position: 'absolute', top: top + 60, left: 0, right: 0 }}
        onLayout={(e) => onContentHeight(top + 60 + e.nativeEvent.layout.height)}
      >
        <View onLayout={(e) => onProfileHeaderHeight(e.nativeEvent.layout.height)}>
          <ArtistProfileHeader artist={artist} contentColor={headerContentColor} onAuthRequired={onAuthRequired} />
        </View>
        <Spacer spacing={50} />
        <Spacer spacing={24} />
        <ArtistUpcomingEvents eventGroups={eventGroups} onAuthRequired={onAuthRequired} />
        {!!artist.spotifyId && <ArtistSpotifyEmbed spotifyId={artist.spotifyId} />}
        <ArtistSocialLinks social={artist.social} />
        {!!artist.description && <DescriptionSection description={artist.description} />}
        <MediaSection media={media} includeVideos />
      </View>
    </>
  );
};

export default ArtistDetailsInfo;
