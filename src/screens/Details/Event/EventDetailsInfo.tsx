import React from 'react';
import { StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import Config from 'react-native-config';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MappedEventContent } from '../../../types/eventDetails';

import Spacer from '@components/Spacer';
import BlurredBanner from '../components/BlurredBanner';
import EventContent from '../components/EventContent';

import { Theme } from '@theme';

type Props = {
  content: MappedEventContent | null;
  bannerImageUrl: string | null;
  bannerHeight: number;
  onContentHeight: (height: number) => void;
};

/** Event layout: blurred backdrop, square poster, then the event body. */
const EventDetailsInfo: React.FC<Props> = ({ content, bannerImageUrl, bannerHeight, onContentHeight }) => {
  const { top } = useSafeAreaInsets();

  const bannerUrl = content?.bannerUrl;
  const posterUrl = bannerUrl
    ? bannerUrl.startsWith('http')
      ? bannerUrl
      : `${Config.BASE_URL_HOME}/${bannerUrl.replace(/^\/+/, '')}`
    : null;

  return (
    <>
      {bannerImageUrl ? (
        <BlurredBanner imageUrl={bannerImageUrl} height={bannerHeight} blurType="light" blurAmount={50} />
      ) : null}

      <View
        style={[styles.content, { top: top + 60 }]}
        onLayout={(e) => onContentHeight(top + 60 + e.nativeEvent.layout.height)}
      >
        {posterUrl ? (
          <FastImage source={{ uri: posterUrl }} style={styles.poster} resizeMode={FastImage.resizeMode.cover} />
        ) : (
          <View style={[styles.poster, styles.posterPlaceholder]} />
        )}
        <Spacer spacing={16} />
        <EventContent content={content} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, position: 'absolute', left: 0, right: 0 },
  poster: {
    aspectRatio: 1,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 8,
  },
  posterPlaceholder: { backgroundColor: Theme.colors.darkBlue[900] },
});

export default EventDetailsInfo;
