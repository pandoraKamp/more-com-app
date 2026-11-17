import React from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import RenderHTML from 'react-native-render-html';
import FastImage from 'react-native-fast-image';
import { WebView } from 'react-native-webview';
import { BlurView } from '@react-native-community/blur';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';

import type { MappedArtist, MappedArtistEventGroup } from '../../../mappings/getArtistDetails';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  artist: MappedArtist;
  eventGroups: MappedArtistEventGroup[];
  bannerImageUrl: string | null;
  bannerHeight: number;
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

const ArtistDetailsInfo: React.FC<Props> = ({ artist, eventGroups, bannerImageUrl, bannerHeight, onContentHeight }) => {
  const t = useT();
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();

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
        style={{ paddingHorizontal: 16, position: 'absolute', top: top + 60 }}
        onLayout={(e) => onContentHeight(top + 60 + e.nativeEvent.layout.height)}
      >
        {/* Profile image — square card, same dimensions as event poster */}
        {artist.profileImg ? (
          <FastImage
            source={{ uri: artist.profileImg }}
            style={styles.profileImage}
            resizeMode={FastImage.resizeMode.cover}
          />
        ) : (
          <View style={[styles.profileImage, styles.profilePlaceholder]} />
        )}

        <Spacer spacing={16} />

        {/* Title + followers */}
        <Text style={styles.title}>{artist.title}</Text>
        {artist.followers > 0 && (
          <>
            <Spacer spacing={4} />
            <Text style={styles.followers}>
              {artist.followers.toLocaleString()} {t('followers')}
            </Text>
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

        {/* Social links */}
        {socialLinks.length > 0 && (
          <>
            <Spacer spacing={24} />
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>{t('Find us on')}</Text>
            </View>
            <View style={styles.socialRow}>
              {socialLinks.map(([key, url]) => (
                <Pressable key={key} style={styles.socialChip} onPress={() => Linking.openURL(url)}>
                  <Text style={styles.socialChipText}>{SOCIAL_LABELS[key] ?? key}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        {/* Upcoming events */}
        {eventGroups.length > 0 && (
          <>
            <Spacer spacing={24} />
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionHeaderText}>{t('Upcoming Events')}</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.eventsRow}>
              {eventGroups.map((eg, i) => (
                <View key={i} style={styles.eventCard}>
                  {eg.imageUrl ? (
                    <FastImage
                      source={{ uri: eg.imageUrl }}
                      style={styles.eventImage}
                      resizeMode={FastImage.resizeMode.cover}
                    />
                  ) : (
                    <View style={[styles.eventImage, styles.eventImagePlaceholder]} />
                  )}
                  <Spacer spacing={8} />
                  <Text style={styles.eventTitle} numberOfLines={2}>
                    {eg.title}
                  </Text>
                  <Spacer spacing={2} />
                  <Text style={styles.eventMeta} numberOfLines={1}>
                    {eg.dates}
                  </Text>
                  <Text style={styles.eventMeta} numberOfLines={1}>
                    {eg.venue}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* Spotify embed */}
        {!!artist.spotifyId && (
          <>
            <Spacer spacing={24} />
            <WebView
              source={{ uri: `https://open.spotify.com/embed/artist/${artist.spotifyId}?theme=0` }}
              style={styles.spotifyEmbed}
              allowsInlineMediaPlayback
              mediaPlaybackRequiresUserAction={false}
              scrollEnabled={false}
            />
          </>
        )}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  blurredBanner: { overflow: 'hidden' },
  profileImage: { height: 358, width: 358, alignSelf: 'center', borderRadius: 8 },
  profilePlaceholder: { backgroundColor: Theme.colors.darkBlue[900] },
  title: {
    color: Theme.colors.black,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
  },
  followers: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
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
  eventsRow: { gap: 12, paddingBottom: 8 },
  eventCard: { width: 160 },
  eventImage: { width: 160, height: 100, borderRadius: 8 },
  eventImagePlaceholder: { backgroundColor: Theme.colors.grey[300] ?? Theme.colors.darkBlue[900] },
  eventTitle: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  eventMeta: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  spotifyEmbed: {
    height: 152,
    borderRadius: 8,
  },
});

export default ArtistDetailsInfo;
