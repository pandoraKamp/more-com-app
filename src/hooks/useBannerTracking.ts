import { useRef, useCallback } from 'react';
import { ViewToken, ViewabilityConfig } from 'react-native';
import { logBannerView, logBannerClick } from '../helpers/analyticsHelper';

type UseBannerTrackingOptions = {
  bannerName: string;
  sectionName: string;
  itemVisiblePercentThreshold?: number;
};

/**
 * Hook to track banner visibility and clicks for analytics
 * Used to implement EVP-10574 banner tracking requirements
 */
export const useBannerTracking = (options: UseBannerTrackingOptions) => {
  const { bannerName, sectionName, itemVisiblePercentThreshold = 50 } = options;
  const viewedItemsRef = useRef<Set<string>>(new Set());

  const viewabilityConfig: ViewabilityConfig = {
    itemVisiblePercentThreshold,
    minimumViewTime: 500,
  };

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      viewableItems.forEach((item) => {
        const itemKey = String(item.key ?? item.index);
        if (!viewedItemsRef.current.has(itemKey) && item.isViewable) {
          viewedItemsRef.current.add(itemKey);
          const position = typeof item.index === 'number' ? item.index : 0;
          logBannerView(bannerName, sectionName, position);
        }
      });
    },
    [bannerName, sectionName],
  );

  const trackBannerClick = useCallback(
    (destinationUrl: string) => {
      logBannerClick(bannerName, sectionName, destinationUrl);
    },
    [bannerName, sectionName],
  );

  const resetViewedItems = useCallback(() => {
    viewedItemsRef.current.clear();
  }, []);

  return {
    viewabilityConfig,
    onViewableItemsChanged,
    trackBannerClick,
    resetViewedItems,
  };
};

export default useBannerTracking;
