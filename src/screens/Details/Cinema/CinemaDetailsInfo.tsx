import React, { useMemo } from 'react';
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

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** "<semibold label> value" as an HTML fragment for the summary (`semibold` class is defined in HTMLText). */
const creditLine = (label: string, value: string) =>
  `<span class="semibold">${escapeHtml(label)}</span> ${escapeHtml(value)}`;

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
  const director = useEventDetailsStore((state) => state.content?.movie?.director);
  const writer = useEventDetailsStore((state) => state.content?.movie?.writer);
  const contentTop = top + 60;

  // Director / Writer on their own lines under the summary, with semibold labels
  const summary = useMemo(() => {
    if (!content?.description) return null;
    const credits = [
      director ? creditLine(t('Director:'), director) : null,
      writer ? creditLine(t('Writer:'), writer) : null,
    ].filter(Boolean);
    return credits.length ? `${content.description}<p>${credits.join('<br/>')}</p>` : content.description;
  }, [content?.description, director, writer, t]);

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

        {summary ? <DescriptionSection description={summary} title={t('Summary')} /> : null}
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
