import { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEventDetailsScroll } from './useEventDetailsScroll';
import { useEventDetailsBanner } from './useEventDetailsBanner';

export const DETAILS_HEADER_HEIGHT = 60;

/**
 * Scroll, banner and layout state shared by every details view (event, cinema, artist, venue).
 * Each view passes the image its blurred banner / header colour is based on.
 */
export const useDetailsPage = (bannerSourceUrl: string | undefined, options: { bannerHeight?: number } = {}) => {
  const insets = useSafeAreaInsets();
  const headerOffset = insets.top + DETAILS_HEADER_HEIGHT;

  const { scrollRef, scrollY, handleScroll } = useEventDetailsScroll(headerOffset);
  const { bannerImageUrl, bannerHeight, isDarkImage, statusBarBg } = useEventDetailsBanner(
    bannerSourceUrl,
    scrollY,
    options.bannerHeight,
  );

  // Views position their content absolutely over the banner and report where it ends,
  // so the ScrollView can add enough space below the banner to scroll through it.
  const [infoContentBottom, setInfoContentBottom] = useState(0);
  const spacerHeight = Math.max(infoContentBottom - bannerHeight, 0) + 24;

  return {
    scrollRef,
    scrollY,
    handleScroll,
    bannerImageUrl,
    bannerHeight,
    // Without a banner image the top of the page is white, so use dark header content
    isDarkImage: !!bannerImageUrl && isDarkImage,
    statusBarBg,
    headerOffset,
    spacerHeight,
    setInfoContentBottom,
  };
};

export type DetailsPage = ReturnType<typeof useDetailsPage>;
