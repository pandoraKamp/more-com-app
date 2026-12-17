import React from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import Divider from '@components/Divider';

import { Theme } from '@theme';

const BONE_COLOR = Theme.colors.grey[600];
const DESCRIPTION_LINES = 9;
const CAST_CARD_SIZE = 140;

/** Mirrors CinemaView: poster banner with the movie info, summary, info rows, cast and the buy bar. */
const CinemaDetailsSkeleton = () => {
  const { width } = useWindowDimensions();
  // Same default shape as the real banner (2:3 poster) until its size is known
  const bannerHeight = Math.round(width * 1.5);

  const summaryLayout = Array.from({ length: DESCRIPTION_LINES }).flatMap((_, i) => [
    { key: `summary${i}`, width: '100%', height: 16, borderRadius: 4 },
    { key: `summarySpacer${i}`, width: 0, height: 6 },
  ]);

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content} scrollEnabled={false} showsVerticalScrollIndicator={false}>
        {/* Poster banner, movie info bones at its bottom-left */}
        <View style={{ height: bannerHeight }}>
          <SkeletonContent
            isLoading={true}
            boneColor={BONE_COLOR}
            containerStyle={StyleSheet.absoluteFillObject}
            layout={[{ key: 'banner', width: '100%', height: bannerHeight }]}
          />
          <SkeletonContent
            isLoading={true}
            boneColor={BONE_COLOR}
            containerStyle={styles.bannerInfo}
            layout={[
              { key: 'title', width: 176, height: 24, borderRadius: 4 },
              { key: 'titleSpacer', width: 0, height: 8 },
              { key: 'genres', width: 176, height: 18, borderRadius: 4 },
              { key: 'genresSpacer', width: 0, height: 12 },
              { key: 'duration', width: 140, height: 18, borderRadius: 4 },
              { key: 'durationSpacer', width: 0, height: 8 },
              { key: 'rating', width: 140, height: 18, borderRadius: 4 },
              { key: 'ratingSpacer', width: 0, height: 12 },
              { key: 'trailerButton', width: 176, height: 40, borderRadius: 24 },
            ]}
          />
        </View>

        <View style={styles.padded}>
          {/* Summary + "See more" */}
          <SkeletonContent
            isLoading={true}
            boneColor={BONE_COLOR}
            containerStyle={styles.section}
            layout={[
              { key: 'summaryTitle', width: 176, height: 22, borderRadius: 4 },
              { key: 'summaryTitleSpacer', width: 0, height: 12 },
              ...summaryLayout,
              { key: 'seeMoreSpacer', width: 0, height: 4 },
              { key: 'seeMore', width: 176, height: 20, borderRadius: 4 },
            ]}
          />

          {/* Info rows */}
          <View style={styles.infoRows}>
            <Divider color={BONE_COLOR} />
            <SkeletonContent
              isLoading={true}
              boneColor={BONE_COLOR}
              layout={[{ key: 'infoRow', width: 176, height: 22, borderRadius: 4 }]}
              containerStyle={styles.infoRow}
            />
            <Divider color={BONE_COLOR} />
          </View>

          {/* Starring */}
          <SkeletonContent
            isLoading={true}
            boneColor={BONE_COLOR}
            layout={[{ key: 'castTitle', width: 176, height: 24, borderRadius: 4 }]}
            containerStyle={styles.castTitle}
          />
        </View>
        <View style={styles.castRow}>
          {[0, 1, 2].map((i) => (
            <SkeletonContent
              key={i}
              isLoading={true}
              boneColor={BONE_COLOR}
              containerStyle={styles.castCard}
              layout={[
                { key: `cast${i}`, width: CAST_CARD_SIZE, height: 236, borderRadius: 8 },
                { key: `cast${i}Spacer`, width: 0, height: 8 },
                { key: `cast${i}Name`, width: CAST_CARD_SIZE, height: 24, borderRadius: 4 },
                { key: `cast${i}NameSpacer`, width: 0, height: 6 },
                { key: `cast${i}Character`, width: CAST_CARD_SIZE, height: 24, borderRadius: 4 },
              ]}
            />
          ))}
        </View>
      </ScrollView>

      {/* Sticky buy bar */}
      <View style={styles.buyBar}>
        <SkeletonContent
          isLoading={true}
          boneColor={BONE_COLOR}
          containerStyle={styles.buyBarText}
          layout={[
            { key: 'price', width: 160, height: 20, borderRadius: 4 },
            { key: 'priceSpacer', width: 0, height: 6 },
            { key: 'dates', width: 160, height: 20, borderRadius: 4 },
          ]}
        />
        <SkeletonContent
          isLoading={true}
          boneColor={BONE_COLOR}
          containerStyle={styles.buyBarButton}
          layout={[{ key: 'buyButton', width: '100%', height: 44, borderRadius: 4 }]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 24 },
  bannerInfo: { position: 'absolute', left: 16, bottom: 24 },
  padded: { paddingHorizontal: 16 },
  section: { paddingTop: 24 },
  infoRows: { paddingTop: 24 },
  infoRow: { paddingVertical: 12 },
  castTitle: { paddingTop: 24, paddingBottom: 12 },
  castRow: { flexDirection: 'row', gap: 16, paddingHorizontal: 16, overflow: 'hidden' },
  castCard: { width: CAST_CARD_SIZE },
  buyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: BONE_COLOR,
    backgroundColor: Theme.colors.white,
  },
  buyBarText: { flex: 1 },
  buyBarButton: { flex: 1 },
});

export default CinemaDetailsSkeleton;
