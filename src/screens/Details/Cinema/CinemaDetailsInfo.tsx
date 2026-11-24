import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEventDetailsStore } from '@store';
import type { MappedEventContent } from '../../../types/eventDetails';

import Spacer from '@components/Spacer';
import DescriptionSection from '../components/DescriptionSection';
import MediaSection from '../components/MediaSection';
import AdditionalInfoSection from '../components/AdditionalInfoSection';
import EventInfoSections from '../components/EventInfoSections';
import MapSection from '../components/MapSection';
import YoutubeTrailerBanner from './YoutubeTrailerBanner';
import CinemaBannerInfo from './CinemaBannerInfo';
import CinemaCastSection from './CinemaCastSection';

type Props = {
  content: MappedEventContent | null;
  /** Absolute poster URL (movie poster, else event banner) */
  posterUrl?: string;
  trailerUrl?: string;
  /** Minutes */
  duration: number | null;
  bannerHeight: number;
  onContentHeight: (height: number) => void;
};

/** Cinema layout: trailer (or poster) banner with the movie info at its bottom, then summary, cast and media. */
const CinemaDetailsInfo: React.FC<Props> = ({
  content,
  posterUrl,
  trailerUrl,
  duration,
  bannerHeight,
  onContentHeight,
}) => {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const venueLatitude = useEventDetailsStore((state) => state.venueLatitude);
  const venueLongitude = useEventDetailsStore((state) => state.venueLongitude);
  const contentTop = top + 60;

  return (
    <>
      <YoutubeTrailerBanner trailerUrl={trailerUrl} posterUrl={posterUrl} height={bannerHeight} />

      <View
        style={[styles.content, { top: contentTop }]}
        onLayout={(e) => onContentHeight(contentTop + e.nativeEvent.layout.height)}
      >
        {/* Fills the rest of the banner; the movie info sits at its bottom edge */}
        <View style={[styles.bannerArea, { height: bannerHeight - contentTop }]}>
          <CinemaBannerInfo content={content} duration={duration} trailerUrl={trailerUrl} />
        </View>

        {content?.description ? <DescriptionSection description={content.description} title={t('Summary')} /> : null}
        <CinemaCastSection />
        <MediaSection />
        <AdditionalInfoSection />
        <Spacer spacing={24} />
        <EventInfoSections />
        <MapSection
          venueLatitude={venueLatitude}
          venueLongitude={venueLongitude}
          venueName={content?.playVenue}
          venueAddress={content?.venueAddress}
          venueCity={content?.venueCity}
          imageUrl={content?.bannerUrl}
        />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, position: 'absolute', left: 0, right: 0 },
  bannerArea: { justifyContent: 'flex-end', paddingBottom: 24 },
});

export default CinemaDetailsInfo;
