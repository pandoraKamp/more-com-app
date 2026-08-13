import React from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import FavoriteButton from '@components/FavoriteButton';
import Spacer from '@components/Spacer';

interface EventDetailsHeaderProps {
  onBackPress: () => void;
  scrollY?: Animated.Value;
  threshold?: number;
  title?: string;
  isDarkImage?: boolean;
}

const EventDetailsHeader: React.FC<EventDetailsHeaderProps> = ({
  onBackPress,
  scrollY,
  threshold = 300,
  title,
  isDarkImage = true,
}) => {
  const insets = useSafeAreaInsets();

  const FADE_RANGE = 50;
  const inputRange = [threshold - FADE_RANGE, threshold];

  const bgColor = scrollY
    ? scrollY.interpolate({
        inputRange,
        outputRange: ['rgba(255,255,255,0)', 'rgba(255,255,255,1)'],
        extrapolate: 'clamp',
      })
    : 'rgba(255,255,255,0)';

  const titleOpacity = scrollY
    ? scrollY.interpolate({
        inputRange,
        outputRange: [0, 1],
        extrapolate: 'clamp',
      })
    : 0;

  const whiteIconOpacity = scrollY
    ? scrollY.interpolate({
        inputRange,
        outputRange: [1, 0],
        extrapolate: 'clamp',
      })
    : 1;

  const darkIconOpacity = scrollY
    ? scrollY.interpolate({
        inputRange,
        outputRange: [0, 1],
        extrapolate: 'clamp',
      })
    : 0;

  return (
    <Animated.View
      style={[
        styles.header,
        { top: insets.top, backgroundColor: bgColor },
      ]}
    >
      {/* Initial icons — color adapts to image brightness */}
      <Animated.View style={[StyleSheet.absoluteFillObject, styles.iconsRow, { opacity: whiteIconOpacity }]} pointerEvents="none">
        <IconButton name="chevron-left" size={24} color={isDarkImage ? Theme.colors.white : Theme.colors.darkBlue[900]} onPress={() => {}} />
        <Animated.View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <FavoriteButton />
          <Spacer spacing={16} horizontal />
          <IconButton name="export" size={24} color={isDarkImage ? Theme.colors.white : Theme.colors.darkBlue[900]} onPress={() => {}} />
        </Animated.View>
      </Animated.View>

      {/* Dark icons (visible after scroll threshold) */}
      <Animated.View style={[StyleSheet.absoluteFillObject, styles.iconsRow, { opacity: darkIconOpacity }]} pointerEvents="none">
        <IconButton name="chevron-left" size={24} color={Theme.colors.darkBlue[900]} onPress={() => {}} />
        <Animated.View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <FavoriteButton />
          <Spacer spacing={16} horizontal />
          <IconButton name="export" size={24} color={Theme.colors.darkBlue[900]} onPress={() => {}} />
        </Animated.View>
      </Animated.View>

      {/* Tappable icons (always on top, invisible) */}
      <IconButton name="chevron-left" size={24} color="transparent" onPress={onBackPress} />
      <Animated.Text style={[styles.title, { opacity: titleOpacity }]} numberOfLines={1}>
        {title}
      </Animated.Text>
      <Animated.View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <FavoriteButton />
        <Spacer spacing={16} horizontal />
        <IconButton name="export" size={24} color="transparent" onPress={onBackPress} />
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingBottom: 12,
    paddingTop: 24,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'absolute',
    width: '100%',
    zIndex: 100,
  },
  iconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 24,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    paddingHorizontal: 8,
  },
});

export default EventDetailsHeader;
