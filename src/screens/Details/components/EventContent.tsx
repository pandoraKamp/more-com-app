import React, { useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useEventDetailsStore } from '@store';
import type { MappedEventContent } from '../../../types/eventDetails';

import Spacer from '@components/Spacer';
import HTMLText from '@components/HTMLText';
import { BottomSheetRef } from '@components/BottomSheet';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';
import EventDescriptionSheet from './EventDescriptionSheet';
import CastSection from './CastSection';
import ArtistSection from './ArtistSection';
import MediaSection from './MediaSection';
import AdditionalInfoSection from './AdditionalInfoSection';
import EventInfoSections from './EventInfoSections';
import MapSection from './MapSection';

import { Theme } from '@theme';

const DESCRIPTION_MAX_HEIGHT = 396;
const SEE_MORE_THRESHOLD = 390;

type Props = {
  content: MappedEventContent | null;
  /** White title / rows, for content drawn over a dark banner (cinema trailer). */
  light?: boolean;
  onTitleLayout?: (e: LayoutChangeEvent) => void;
};

/**
 * Body of an event-group page below the banner: title, date/location, description,
 * cast, artists, photos, additional info, info sections and map.
 */
const EventContent: React.FC<Props> = ({ content, light = false, onTitleLayout }) => {
  const t = useT();
  const [descriptionHeight, setDescriptionHeight] = useState(0);
  const descriptionSheetRef = useRef<BottomSheetRef>(null);
  const venueLatitude = useEventDetailsStore((state) => state.venueLatitude);
  const venueLongitude = useEventDetailsStore((state) => state.venueLongitude);
  const additionalInfo = useEventDetailsStore((state) => state.content?.additionalText);
  const artists = useEventDetailsStore((state) => state.artists);
  const hasPhotos = useEventDetailsStore((state) => (state.media?.images?.length ?? 0) > 0);

  const description = content?.description ?? '';
  // Cast sits directly above the event info rows: their top divider closes the cast row,
  // so drop the cast's own bottom divider (two stacked 1px lines read as one dark line).
  const castAdjoinsInfo = !!content?.cast && !additionalInfo && artists.length === 0 && !hasPhotos;
  const rowColor = light ? 'white' : undefined;
  const eventLocation = content?.multipleVenues
    ? t('Multiple Venues')
    : `${content?.playVenue ?? ''}, ${content?.venueAddress ? `${content.venueAddress}, ` : ''}${
        content?.venueCity ?? ''
      }`;

  return (
    <>
      <Text style={[styles.title, light && styles.titleLight]} numberOfLines={2} onLayout={onTitleLayout}>
        {content?.title}
      </Text>
      <Spacer spacing={8} />
      <View>
        {content?.subtitle ? <OrderListItemRow title={content.subtitle} icon={'calendar'} color={rowColor} /> : null}
        <OrderListItemRow title={eventLocation} icon={'location-marker'} color={rowColor} />
      </View>
      <Spacer spacing={24} />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionHeaderText}>{t('Description')}</Text>
      </View>
      <View style={styles.descriptionClip} onLayout={(e) => setDescriptionHeight(e.nativeEvent.layout.height)}>
        <HTMLText html={description} />
      </View>
      <Spacer spacing={8} />
      {descriptionHeight >= SEE_MORE_THRESHOLD ? (
        <Pressable onPress={() => descriptionSheetRef.current?.show()}>
          {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.pressableText}>{t('See more')}</Text>}
        </Pressable>
      ) : null}
      {content?.cast ? <CastSection hideBottomDivider={castAdjoinsInfo} /> : null}
      <ArtistSection />
      <MediaSection />
      <AdditionalInfoSection />
      {castAdjoinsInfo ? null : <Spacer spacing={24} />}
      <EventInfoSections />
      <MapSection
        venueLatitude={venueLatitude}
        venueLongitude={venueLongitude}
        venueName={content?.playVenue}
        venueAddress={content?.venueAddress}
        venueCity={content?.venueCity}
        imageUrl={content?.bannerUrl}
      />
      <EventDescriptionSheet ref={descriptionSheetRef} description={description} />
    </>
  );
};

const styles = StyleSheet.create({
  title: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
  },
  titleLight: {
    color: Theme.colors.white,
  },
  sectionHeader: { paddingBottom: 8 },
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  descriptionClip: {
    maxHeight: DESCRIPTION_MAX_HEIGHT,
    overflow: 'hidden',
  },
  pressableText: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  pressedText: {
    color: Theme.colors.purple[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
});

export default EventContent;
