import { useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import ImageColors from 'react-native-image-colors';
import type { ImageColorsResult } from 'react-native-image-colors/lib/typescript/types';

const BANNER_HEIGHT_BASE = 400;

const hexLuminance = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const getIsDarkFromColors = (result: ImageColorsResult): boolean => {
  if (result.platform === 'ios') {
    const lum = result.background ? hexLuminance(result.background) : 0;
    return lum < 128;
  }
  if (result.platform === 'android') {
    const avgLum = result.average ? hexLuminance(result.average) : 128;
    const isDark = avgLum < 128;
    return isDark;
  }
  return true;
};

export const useEventDetailsBanner = (
  bannerUrl: string | undefined,
  scrollY: Animated.Value,
  /** Total banner height (incl. status bar). Defaults to 400 + safe-area top. */
  heightOverride?: number,
) => {
  const insets = useSafeAreaInsets();
  const [isDarkImage, setIsDarkImage] = useState(true);

  const bannerImageUrl = bannerUrl
    ? bannerUrl.startsWith('http')
      ? bannerUrl
      : `${Config.BASE_URL_HOME}/${bannerUrl.replace(/^\/+/, '')}`
    : null;
  const bannerHeight = heightOverride ?? BANNER_HEIGHT_BASE + insets.top;

  useEffect(() => {
    if (!bannerImageUrl) return;
    // Analyze the full image — blur spreads color across the entire surface so
    // sampling only a top strip misses a dark center that bleeds into the header area.
    ImageColors.getColors(bannerImageUrl, { fallback: '#000000', cache: true, key: bannerImageUrl }).then((result) => {
      setIsDarkImage(getIsDarkFromColors(result));
    });
  }, [bannerImageUrl]);

  const statusBarBg = scrollY.interpolate({
    inputRange: [bannerHeight - 50, bannerHeight],
    outputRange: ['rgba(255,255,255,0)', 'rgba(255,255,255,1)'],
    extrapolate: 'clamp',
  });

  return { bannerImageUrl, bannerHeight, isDarkImage, statusBarBg };
};
