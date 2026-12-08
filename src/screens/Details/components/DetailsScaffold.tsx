import React from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { DetailsPage } from './useDetailsPage';
import type { MappedEventDate } from '../../../types/eventDetails';

import EventDetailsHeader from './EventDetailsHeader';
import DetailsLayout from './DetailsLayout';

import { Theme } from '@theme';

type Props = {
  page: DetailsPage;
  loading: boolean;
  /**
   * False while the (already loaded) content is still drawing, e.g. images decoding: the content
   * is mounted underneath and the skeleton stays on top until it's true. Defaults to true.
   */
  contentReady?: boolean;
  skeleton: React.ReactNode;
  title?: string;
  buyButtonLabel?: string | null;
  onButtonPress?: () => void;
  /** The buy button shows a spinner (e.g. while the queue is checked). */
  buyLoading?: boolean;
  /** Dates for the buy button; omit to use the event group's dates from the store (event pages). */
  buyDates?: MappedEventDate[];
  isFavorite?: boolean;
  favoriteDisabled?: boolean;
  /** Omit to hide the heart. */
  onFavoritePress?: () => void;
  /** Omit to hide the share button. */
  onSharePress?: () => void;
  /** Always use the light (white) header icons over the banner, e.g. on the dark cinema trailer. */
  lightHeader?: boolean;
  children: React.ReactNode;
};

/**
 * Frame shared by every details view: status bar backdrop, animated header,
 * scroll container and sticky buy button. Views only provide their content.
 */
const DetailsScaffold: React.FC<Props> = ({
  page,
  loading,
  contentReady = true,
  skeleton,
  title,
  buyButtonLabel = null,
  onButtonPress = () => {},
  buyLoading = false,
  buyDates,
  isFavorite,
  favoriteDisabled,
  onFavoritePress,
  onSharePress,
  lightHeader = false,
  children,
}) => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <Animated.View
        style={[styles.statusBar, { height: insets.top, backgroundColor: page.statusBarBg }]}
        pointerEvents="none"
      />
      {loading ? null : (
        <>
          <EventDetailsHeader
            onBackPress={() => navigation.goBack()}
            scrollY={page.scrollY}
            threshold={page.bannerHeight}
            title={title}
            isDarkImage={lightHeader || page.isDarkImage}
            isFavorite={isFavorite}
            favoriteDisabled={favoriteDisabled}
            onFavoritePress={onFavoritePress}
            onSharePress={onSharePress}
          />
          <DetailsLayout
            scrollRef={page.scrollRef}
            handleScroll={page.handleScroll}
            spacerHeight={page.spacerHeight}
            headerOffset={page.headerOffset}
            buyButtonLabel={buyButtonLabel}
            onButtonPress={onButtonPress}
            buyLoading={buyLoading}
            buyDates={buyDates}
          >
            {children}
          </DetailsLayout>
        </>
      )}
      {loading || !contentReady ? <View style={styles.skeletonCover}>{skeleton}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 99 },
  root: { flex: 1, backgroundColor: Theme.colors.white },
  // Above the content (and its header) while it finishes drawing underneath
  skeletonCover: { ...StyleSheet.absoluteFillObject, zIndex: 100, backgroundColor: Theme.colors.white },
});

export default DetailsScaffold;
