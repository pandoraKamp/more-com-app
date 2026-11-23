import React, { useMemo } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import RenderHTML from 'react-native-render-html';
import FastImage from 'react-native-fast-image';
import { WebView } from 'react-native-webview';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';

import { useEventStore } from '@store';
import { useHeartToggle } from '../../../hooks/useHeartToggle';
import type { MappedArtist, MappedArtistEventGroup } from '../../../mappings/getArtistDetails';

import Spacer from '@components/Spacer';
import FollowButton from '@components/buttons/FollowButton';
import HomeCard from '@screens/Home/HomeCard';

import { Theme } from '@theme';
import { HomeToastTypes } from '../../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

type Props = {
  artist: MappedArtist;
  eventGroups: MappedArtistEventGroup[];
  bannerImageUrl: string | null;
  bannerHeight: number;
  isDarkImage: boolean;
  onAuthRequired: () => void;
  onContentHeight: (height: number) => void;
};

const SOCIAL_LABELS: Record<string, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  tikTok: 'TikTok',
  youTube: 'YouTube',
  twitter: 'Twitter / X',
  website: 'Website',
};

const ArtistDetailsInfo: React.FC<Props> = ({
  artist,
  eventGroups,
  bannerImageUrl,
  bannerHeight,
  isDarkImage,
  onAuthRequired,
  onContentHeight,
}) => {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Same color as the header icons over the banner
  const headerContentColor = isDarkImage ? Theme.colors.white : Theme.colors.darkBlue[900];
  const favouriteIds = useEventStore((state) => state.favourites.ids);
  const events = useEventStore((state) => state.events.byId);

  // Favourites are keyed by the event id from the events list, so resolve each
  // event group code to that id. Groups not in the loaded list get no heart.
  const { onHeartPress } = useHeartToggle({
    onAuthRequired,
    onError: () => Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]),
  });

  const socialLinks = Object.entries(artist.social).filter(([, url]) => !!url) as [string, string][];

  return (
    <>
      {/* Blurred background — same as event case */}
      {bannerImageUrl && (
        <View style={[styles.blurredBanner, { height: bannerHeight }]} pointerEvents="none">
          <FastImage
            source={{ uri: bannerImageUrl }}
            style={StyleSheet.absoluteFillObject}
            resizeMode={FastImage.resizeMode.cover}
          />
          <BlurView
            blurType={Platform.OS === 'ios' ? 'regular' : 'light'}
            blurAmount={10}
            reducedTransparencyFallbackColor="white"
            style={StyleSheet.absoluteFillObject}
          />
          <LinearGradient
            colors={['transparent', 'white']}
            style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: Platform.OS === 'ios' ? 220 : 110 }}
          />
        </View>
      )}

      {/* Content — same absolute positioning offset as EventDetailsInfo */}
      <View
        style={{ paddingHorizontal: 16, position: 'absolute', top: top + 60, left: 0, right: 0 }}
        onLayout={(e) => onContentHeight(top + 60 + e.nativeEvent.layout.height)}
      >
        {/* Profile image — circular avatar */}
        {artist.profileImg ? (
          <FastImage
            source={{ uri: artist.profileImg }}
            style={styles.profileImage}
            resizeMode={FastImage.resizeMode.cover}
          />
        ) : (
          <View style={[styles.profileImage, styles.profilePlaceholder]} />
        )}

        <Spacer spacing={8} />

        {/* Title + followers — centered, tinted like the header icons */}
        <Text style={[styles.title, { color: headerContentColor }]}>{artist.title}</Text>
        {artist.followers > 0 && (
          <>
            <Spacer spacing={8} />
            <Text style={[styles.followers, { color: headerContentColor }]}>
              {artist.followers.toLocaleString()} {t('followers')}
            </Text>
          </>
        )}
        <Spacer spacing={8} />
        <FollowButton artistId={artist.nodeId} onAuthRequired={onAuthRequired} style={styles.followButton} />
        <Spacer spacing={50} />
        <Spacer spacing={24} />
        {/* Upcoming events */}
        {eventGroups.length > 0 && (
          <>
            <Spacer spacing={24} />
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>{t('Upcoming Events')}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.eventsRow}>
              {eventGroups.map((eg, index) => {
                const isFavourite = favouriteIds.some((id) => Number(id) === Number(eg.code));
                return (
                  <HomeCard
                    key={eg.code}
                    id={eg.code}
                    onPressHeart={eg.code != null ? onHeartPress : undefined}
                    code={events[eg.code]?.code ?? undefined}
                    title={eg.title}
                    imageUrl={eg.imageUrl ?? undefined}
                    customDateLabel={eg.dates}
                    venue={eg.venue}
                    url={eg.url}
                    push
                    isFavorite={isFavourite}
                  />
                );
              })}
            </ScrollView>
            {/* Spotify embed */}
            {!!artist.spotifyId && (
              <>
                <Spacer spacing={24} />
                <Text style={styles.sectionHeaderText}>{t('Discover')}</Text>
                <Spacer spacing={12} />
                <WebView
                  source={{ uri: `https://open.spotify.com/embed/artist/${artist.spotifyId}?theme=0` }}
                  style={styles.spotifyEmbed}
                  allowsInlineMediaPlayback
                  mediaPlaybackRequiresUserAction={false}
                  scrollEnabled={false}
                />
              </>
            )}
            {/* Social links */}
            {socialLinks.length > 0 && (
              <>
                <Spacer spacing={8} />
                <View style={styles.socialRow}>
                  {socialLinks.map(([key, url]) => (
                    <Pressable key={key} style={styles.socialChip} onPress={() => Linking.openURL(url)}>
                      <Text style={styles.socialChipText}>{SOCIAL_LABELS[key] ?? key}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}
            {/* Description */}
            {!!artist.description && (
              <>
                <Spacer spacing={24} />
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionHeaderText}>{t('Description')}</Text>
                </View>
                <RenderHTML
                  contentWidth={width - 32}
                  enableExperimentalMarginCollapsing
                  source={{ html: artist.description }}
                  baseStyle={{
                    color: Theme.colors.darkBlue[900],
                    fontFamily: Theme.fonts.fontFamily.normal,
                    fontSize: Theme.fonts.fontSize.body2,
                  }}
                  tagsStyles={{
                    p: { marginTop: 0, marginBottom: 12 },
                    body: { margin: 0, padding: 0 },
                  }}
                  systemFonts={[Theme.fonts.fontFamily.normal, Theme.fonts.fontFamily.semibold]}
                />
              </>
            )}
          </>
        )}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  blurredBanner: { overflow: 'hidden' },
  profileImage: {
    height: 140,
    width: 140,
    alignSelf: 'center',
    borderRadius: 70,
    borderWidth: 1,
    borderColor: Theme.colors.white,
  },
  profilePlaceholder: { backgroundColor: Theme.colors.darkBlue[900] },
  title: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    textAlign: 'center',
  },
  followers: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  followButton: { alignSelf: 'center' },
  sectionHeader: { paddingBottom: 8 },
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  socialRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  socialChip: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[500] ?? Theme.colors.darkBlue[900],
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  socialChipText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  eventsRow: { gap: 12, paddingVertical: 8, paddingHorizontal: 4 },
  spotifyEmbed: {
    minHeight: 211,
    borderRadius: 8,
  },
});

export default ArtistDetailsInfo;
