import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { MappedEventContent } from '../../../types/eventDetails';

import Spacer from '@components/Spacer';
import EventContent from '../components/EventContent';
import YoutubeTrailerBanner from './YoutubeTrailerBanner';

type Props = {
  content: MappedEventContent | null;
  trailerUrl: string;
  bannerHeight: number;
  onContentHeight: (height: number) => void;
};

/** Cinema layout: YouTube trailer as the banner, title/date/location in white over its bottom edge. */
const CinemaDetailsInfo: React.FC<Props> = ({ content, trailerUrl, bannerHeight, onContentHeight }) => {
  const { top } = useSafeAreaInsets();
  const [titleHeight, setTitleHeight] = useState(0);

  // Push the title down so it (one or two lines + rows) sits at the bottom of the trailer
  const titleOffset = bannerHeight - (top + 60) - (titleHeight > 40 ? 110 : 90);

  return (
    <>
      <YoutubeTrailerBanner trailerUrl={trailerUrl} height={bannerHeight} />

      <View
        style={[styles.content, { top: top + 60 }]}
        onLayout={(e) => onContentHeight(top + 60 + e.nativeEvent.layout.height)}
      >
        <Spacer spacing={titleOffset} />
        <EventContent content={content} light onTitleLayout={(e) => setTitleHeight(e.nativeEvent.layout.height)} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, position: 'absolute', left: 0, right: 0 },
});

export default CinemaDetailsInfo;
