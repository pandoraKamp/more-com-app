import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { Theme } from '@theme';

const BONE_COLOR = Theme.colors.grey[600];
const DESCRIPTION_LINES = 9;

/** Section title bone (Upcoming Events, Discover, Description, Media). */
const SectionTitle = ({ id }: { id: string }) => (
  <SkeletonContent
    isLoading={true}
    boneColor={BONE_COLOR}
    layout={[{ key: id, width: 120, height: 20, borderRadius: 4 }]}
    containerStyle={styles.sectionTitle}
  />
);

/** Same bones as HomeCard's own loading state. */
const EventCardBones = ({ id }: { id: string }) => (
  <SkeletonContent
    isLoading={true}
    boneColor={BONE_COLOR}
    containerStyle={styles.eventCard}
    layout={[
      { key: `${id}-image`, width: 223, height: 127, borderRadius: 8 },
      { key: `${id}-spacer1`, width: 0, height: 8 },
      { key: `${id}-title`, width: 223, height: 18, borderRadius: 4 },
      { key: `${id}-spacer2`, width: 0, height: 26 },
      { key: `${id}-caption1`, width: 223, height: 12, borderRadius: 4 },
      { key: `${id}-spacer3`, width: 0, height: 4 },
      { key: `${id}-caption2`, width: 223, height: 12, borderRadius: 4 },
    ]}
  />
);

const ArtistDetailsSkeleton = () => {
  const insets = useSafeAreaInsets();

  const descriptionLayout = Array.from({ length: DESCRIPTION_LINES }).flatMap((_, i) => [
    { key: `description${i}`, width: '100%', height: 16, borderRadius: 4 },
    { key: `descriptionSpacer${i}`, width: 0, height: 4 },
  ]);

  return (
    <ScrollView contentContainerStyle={styles.content} scrollEnabled={false} showsVerticalScrollIndicator={false}>
      {/* Profile header: avatar, name, followers, follow button */}
      <SkeletonContent
        isLoading={true}
        boneColor={BONE_COLOR}
        containerStyle={{ ...styles.profileHeader, paddingTop: insets.top + 60 }}
        layout={[
          { key: 'avatar', width: 140, height: 140, borderRadius: 70 },
          { key: 'avatarSpacer', width: 0, height: 8 },
          { key: 'name', width: 261, height: 24, borderRadius: 4 },
          { key: 'nameSpacer', width: 0, height: 8 },
          { key: 'followers', width: 130, height: 16, borderRadius: 4 },
          { key: 'followersSpacer', width: 0, height: 8 },
          { key: 'followButton', width: 130, height: 32, borderRadius: 24 },
        ]}
      />

      <View style={styles.headerGap} />

      {/* Upcoming events */}
      <View style={styles.padded}>
        <SectionTitle id="eventsTitle" />
      </View>
      <View style={styles.eventsRow}>
        <EventCardBones id="event1" />
        <EventCardBones id="event2" />
      </View>

      <View style={styles.padded}>
        {/* Discover — Spotify player */}
        <SectionTitle id="discoverTitle" />
        <SkeletonContent
          isLoading={true}
          boneColor={BONE_COLOR}
          layout={[{ key: 'spotify', width: '100%', height: 152, borderRadius: 8 }]}
        />

        {/* Social links banner */}
        <SkeletonContent
          isLoading={true}
          boneColor={BONE_COLOR}
          layout={[{ key: 'social', width: '100%', height: 93, borderRadius: 8 }]}
          containerStyle={styles.socialBanner}
        />

        {/* Description + "See more" */}
        <SectionTitle id="descriptionTitle" />
        <SkeletonContent
          isLoading={true}
          boneColor={BONE_COLOR}
          layout={[...descriptionLayout, { key: 'seeMore', width: 120, height: 16, borderRadius: 4 }]}
        />

        {/* Media collage — same as MediaSection's 3-tile layout */}
        <SectionTitle id="mediaTitle" />
        <View style={styles.mediaRow}>
          <SkeletonContent
            isLoading={true}
            boneColor={BONE_COLOR}
            layout={[{ key: 'media1', width: 237, height: 158, borderRadius: 8 }]}
            containerStyle={styles.mediaMain}
          />
          <View style={styles.mediaColumn}>
            <SkeletonContent
              isLoading={true}
              boneColor={BONE_COLOR}
              layout={[{ key: 'media2', width: '100%', height: 77, borderRadius: 8 }]}
            />
            <SkeletonContent
              isLoading={true}
              boneColor={BONE_COLOR}
              layout={[{ key: 'media3', width: '100%', height: 77, borderRadius: 8 }]}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingBottom: 24 },
  profileHeader: { alignItems: 'center' },
  // Matches the 50 + 24 spacers under the follow button in ArtistDetailsInfo
  headerGap: { height: 74 },
  padded: { paddingHorizontal: 16 },
  sectionTitle: { paddingTop: 24, paddingBottom: 12 },
  eventsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, overflow: 'hidden' },
  eventCard: { width: 239, padding: 8 },
  socialBanner: { marginTop: 8 },
  mediaRow: { flexDirection: 'row', gap: 4 },
  mediaMain: { width: 237 },
  mediaColumn: { flex: 1, gap: 4 },
});

export default ArtistDetailsSkeleton;
