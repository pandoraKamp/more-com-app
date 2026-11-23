import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEventDetailsStore } from '@store';

import Spacer from '@components/Spacer';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';
import { BottomSheetRef } from '@components/BottomSheet';
import HTMLText from '@components/HTMLText';
import ArtistSection from './ArtistSection';
import EventDescriptionSheet from './EventDescriptionSheet';
import EventInfoSections from './EventInfoSections';
import MediaSection from './MediaSection';
import YoutubeTrailerBanner from './YoutubeTrailerBanner';
import CastSection from './CastSection';
import AdditionalInfoSection from './AdditionalInfoSection';
import MapSection from './MapSection';

import { Theme } from '@theme';

type EventDetailsInfoProps = {
  bannerUrl?: string;
  bannerImageUrl?: string;
  bannerHeight?: number;
  title?: string;
  subtitle?: string;
  venue?: string;
  venueAddress?: string;
  venueCity?: string;
  multipleVenues?: boolean;
  description?: string;
  isMovie?: boolean;
  trailerUrl?: string;
  onContentHeight?: (height: number) => void;
};

const EventDetailsInfo = ({
  bannerUrl,
  bannerImageUrl,
  bannerHeight,
  title,
  venue,
  venueAddress,
  subtitle,
  venueCity,
  multipleVenues,
  description,
  isMovie,
  trailerUrl,
  onContentHeight,
}: EventDetailsInfoProps) => {
  const { top } = useSafeAreaInsets();
  const t = useT();
  const [descriptionHeight, setDescriptionHeight] = useState(0);
  const [titleHeight, setTitleHeight] = useState(0);
  const descriptionSheetRef = useRef<BottomSheetRef>(null);
  const bannerImage = bannerUrl
    ? bannerUrl.startsWith('http')
      ? bannerUrl
      : `${Config.BASE_URL_HOME}/${bannerUrl.replace(/^\/+/, '')}`
    : null;
  const displayDate = subtitle ?? '';
  const eventLocation = multipleVenues
    ? t('Multiple Venues')
    : `${venue ?? ''}, ${venueAddress ? `${venueAddress}, ` : ''}${venueCity ?? ''}`;
  const eventCast = useEventDetailsStore((state) => state.content?.cast);
  const showTrailer = isMovie && !!trailerUrl;

  return (
    <>
      {showTrailer ? (
        <YoutubeTrailerBanner trailerUrl={trailerUrl!} height={bannerHeight ?? 300} />
      ) : bannerImageUrl ? (
        <View style={[styles.blurredBanner, { height: bannerHeight, paddingHorizontal: 16 }]} pointerEvents="none">
          <FastImage
            source={{ uri: bannerImageUrl }}
            style={StyleSheet.absoluteFillObject}
            resizeMode={FastImage.resizeMode.cover}
          />
          <BlurView
            blurType={Platform.OS === 'ios' ? 'dark' : 'light'}
            blurAmount={10}
            reducedTransparencyFallbackColor="white"
            style={StyleSheet.absoluteFillObject}
          />
          <LinearGradient
            colors={['transparent', 'white']}
            style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: Platform.OS === 'ios' ? 220 : 110 }}
          />
        </View>
      ) : null}

      <View
        style={{ paddingHorizontal: 16, position: 'absolute', top: top + 60, left: 0, right: 0 }}
        onLayout={(e) => onContentHeight?.(top + 60 + e.nativeEvent.layout.height)}
      >
        {!showTrailer && (
          <>
            {bannerImage ? (
              <FastImage source={{ uri: bannerImage }} style={styles.banner} resizeMode={FastImage.resizeMode.cover} />
            ) : (
              <View style={[styles.banner, styles.bannerPlaceholder]} />
            )}
            <Spacer spacing={16} />
          </>
        )}
        {showTrailer && <Spacer spacing={(bannerHeight ?? 0) - (top + 60) - (titleHeight > 40 ? 110 : 90)} />}
        <Text
          style={[styles.title, showTrailer && styles.titleLight]}
          numberOfLines={2}
          onLayout={(e) => setTitleHeight(e.nativeEvent.layout.height)}
        >
          {title}
        </Text>
        <Spacer spacing={8} />
        <View>
          {displayDate ? (
            <OrderListItemRow title={displayDate} icon={'calendar'} color={showTrailer ? 'white' : undefined} />
          ) : null}
          <OrderListItemRow title={eventLocation} icon={'location-marker'} color={showTrailer ? 'white' : undefined} />
        </View>
        <Spacer spacing={24} />
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionHeaderText}>{t('Description')}</Text>
        </View>
        <View style={styles.descriptionClip} onLayout={(e) => setDescriptionHeight(e.nativeEvent.layout.height)}>
          <HTMLText html={description ?? ''} />
        </View>
        <Spacer spacing={8} />
        {descriptionHeight >= 390 ? (
          <Pressable onPress={() => descriptionSheetRef.current?.show()}>
            {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.pressableText}>{t('See more')}</Text>}
          </Pressable>
        ) : null}
        {eventCast ? <CastSection /> : null}
        <ArtistSection />
        <MediaSection />
        <AdditionalInfoSection />
        <Spacer spacing={24} />
        <EventInfoSections />
        <MapSection />
      </View>
      <EventDescriptionSheet ref={descriptionSheetRef} description={description} />
    </>
  );
};

const styles = StyleSheet.create({
  banner: {
    aspectRatio: 1,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 8,
  },
  blurredBanner: { overflow: 'hidden' },
  bannerPlaceholder: { backgroundColor: Theme.colors.darkBlue[900] },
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
  pressedText: {
    color: Theme.colors.purple[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  pressableText: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  descriptionClip: {
    maxHeight: 396,
    overflow: 'hidden',
  },
});

export default EventDetailsInfo;
