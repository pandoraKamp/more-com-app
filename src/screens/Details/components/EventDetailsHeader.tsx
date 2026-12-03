import React, { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore } from '@store';

import { IconButton } from '@components/buttons';
import FavoriteButton from '@components/FavoriteButton';
import LottieToggleButton from '@components/LottieToggleButton';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

const heartLightAnimation = require('../../../../assets/animations/Heart (Light).json');
const heartDarkAnimation = require('../../../../assets/animations/Heart (Dark).json');

interface EventDetailsHeaderProps {
  onBackPress: () => void;
  scrollY?: Animated.Value;
  threshold?: number;
  title?: string;
  isDarkImage?: boolean;
  /** The heart is only shown when this is provided. */
  onFavoritePress?: () => void;
  isFavorite?: boolean;
  favoriteDisabled?: boolean;
  /** The share button is only shown when this is provided. */
  onSharePress?: () => void;
}

const EventDetailsHeader: React.FC<EventDetailsHeaderProps> = ({
  onBackPress,
  scrollY,
  threshold = 300,
  title,
  isDarkImage = true,
  onFavoritePress,
  isFavorite = false,
  favoriteDisabled = false,
  onSharePress,
}) => {
  const insets = useSafeAreaInsets();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const FADE_RANGE = 50;
  const inputRange = [threshold - FADE_RANGE, threshold];

  // Both icon rows are stacked; only the visible one may receive touches,
  // otherwise the (transparent) collapsed row swallows taps meant for the expanded one.
  const collapseAt = threshold - FADE_RANGE / 2;
  const [isCollapsed, setIsCollapsed] = useState(false);
  useEffect(() => {
    if (!scrollY) return;
    const id = scrollY.addListener(({ value }) => setIsCollapsed(value >= collapseAt));
    return () => scrollY.removeListener(id);
  }, [scrollY, collapseAt]);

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

  const initialColor = isDarkImage ? Theme.colors.white : Theme.colors.darkBlue[900];

  return (
    <Animated.View style={[styles.header, { top: insets.top, backgroundColor: bgColor }]}>
      {/* Initial icons — fades out as user scrolls, color adapts to image brightness */}
      <Animated.View
        style={[StyleSheet.absoluteFillObject, styles.iconsRow, { opacity: whiteIconOpacity }]}
        pointerEvents={isCollapsed ? 'none' : 'box-none'}
      >
        <IconButton name="chevron-left" size={24} color={initialColor} onPress={onBackPress} />
        <View style={styles.row}>
          {onFavoritePress ? (
            <>
              <LottieToggleButton
                source={isDarkImage ? heartLightAnimation : heartDarkAnimation}
                isActive={isFavorite}
                canToggle={isAuthenticated}
                disabled={favoriteDisabled}
                onPress={onFavoritePress}
              />
              <Spacer spacing={12} horizontal />
            </>
          ) : null}
          {onSharePress ? (
            <IconButton name="export" size={24} color={initialColor} onPress={onSharePress} />
          ) : null}
        </View>
      </Animated.View>

      {/* Dark icons — fades in after scroll threshold */}
      <Animated.View
        style={[StyleSheet.absoluteFillObject, styles.iconsRow, { opacity: darkIconOpacity }]}
        pointerEvents={isCollapsed ? 'box-none' : 'none'}
      >
        <IconButton name="chevron-left" size={24} color={Theme.colors.darkBlue[900]} onPress={onBackPress} />
        <View style={styles.row}>
          {onFavoritePress ? (
            <>
              <FavoriteButton isFavorite={isFavorite} onPress={onFavoritePress} />
              <Spacer spacing={12} horizontal />
            </>
          ) : null}
          {onSharePress ? (
            <IconButton name="export" size={24} color={Theme.colors.darkBlue[900]} onPress={onSharePress} />
          ) : null}
        </View>
      </Animated.View>

      {/* Spacer row to give the header its intrinsic height */}
      <View style={styles.iconContainer} pointerEvents="none" />
      <Animated.Text style={[styles.title, { opacity: titleOpacity }]} numberOfLines={1} pointerEvents="none">
        {title}
      </Animated.Text>
      <View style={styles.iconContainer} pointerEvents="none" />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingBottom: 12,
    paddingTop: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'absolute',
    width: '100%',
    zIndex: 100,
  },
  iconContainer: { width: 64 },
  iconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    paddingTop: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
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
