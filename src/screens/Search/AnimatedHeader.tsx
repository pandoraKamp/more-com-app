import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEventStore, useUserStore } from '@store';

import SearchHeader from './SearchHeader';
import ExploreHeader from './ExploreHeader';

import { Theme } from '@theme';

interface AnimatedHeaderProps {
  navigation: any;
  redirectUrl?: boolean | string;
  categoryId: string;
  isAllEvents: boolean;
  scrollY: Animated.SharedValue<number>;
  listPaddingTop: Animated.SharedValue<number>;
  onPressFilters: () => void;
}

const AnimatedHeader: React.FC<AnimatedHeaderProps> = ({
  navigation,
  redirectUrl,
  categoryId,
  isAllEvents,
  scrollY,
  listPaddingTop,
  onPressFilters,
}) => {
  const { top: topInset } = useSafeAreaInsets();
  const selectedKeyWord = useEventStore((state) => state.selectedKeyWord);
  const categories = useEventStore((state) => state.categories);
  const { fontScale } = useUserStore();
  const subCategoryIds = useMemo(() => categories.byId[categoryId]?.subCategories || [], [categoryId]);
  const SEARCH_HEADER_HEIGHT = 80 * fontScale;
  const EXPLORE_HEADER_HEIGHT = selectedKeyWord || subCategoryIds.length <= 1 ? 30 * fontScale : 92 * fontScale ;

  const lastScrollY = useSharedValue(0);
  const isExpanded = useSharedValue(true);

  // Opacity for search bar only
  const searchBarOpacity = useAnimatedStyle(() => {
    'worklet';
    const currentScrollY = scrollY.value;
    const delta = currentScrollY - lastScrollY.value;

    // Determine if we should expand or collapse based on scroll direction
    if (Math.abs(delta) > 2) {
      if (delta > 0 && currentScrollY > 50) {
        // Scrolling down - collapse
        isExpanded.value = false;
      } else if (delta < 0) {
        // Scrolling up - expand
        isExpanded.value = true;
      }
      lastScrollY.value = currentScrollY;
    }

    // Always expand when at the top
    if (currentScrollY <= 0) {
      isExpanded.value = true;
    }

    const targetOpacity = isExpanded.value ? 1 : 0;
    const targetPadding = isExpanded.value
      ? SEARCH_HEADER_HEIGHT + EXPLORE_HEADER_HEIGHT + topInset + 8
      : SEARCH_HEADER_HEIGHT + topInset + 8;

    // Update list padding
    listPaddingTop.value = withTiming(targetPadding, {
      duration: isExpanded.value ? 350 : 250,
      easing: isExpanded.value ? Easing.bezier(0.4, 0.0, 0.2, 1) : Easing.bezier(0.25, 0.1, 0.25, 1),
    });

    return {
      opacity: withTiming(targetOpacity, {
        duration: isExpanded.value ? 350 : 250,
        easing: isExpanded.value ? Easing.bezier(0.4, 0.0, 0.2, 1) : Easing.bezier(0.25, 0.1, 0.25, 1),
      }),
    };
  });

  // Opacity and height for ExploreHeader
  const exploreStyle = useAnimatedStyle(() => {
    'worklet';
    const targetOpacity = isExpanded.value ? 1 : 0;
    const targetHeight = isExpanded.value ? EXPLORE_HEADER_HEIGHT : 0;

    return {
      opacity: withTiming(targetOpacity, {
        duration: isExpanded.value ? 350 : 250, // Slower when showing
        easing: isExpanded.value ? Easing.bezier(0.4, 0.0, 0.2, 1) : Easing.bezier(0.25, 0.1, 0.25, 1),
      }),
      height: withTiming(targetHeight, {
        duration: isExpanded.value ? 350 : 250, // Slower when showing
        easing: isExpanded.value ? Easing.bezier(0.4, 0.0, 0.2, 1) : Easing.bezier(0.25, 0.1, 0.25, 1),
      }),
    };
  });

  return (
    <View style={[styles.header, { paddingTop: topInset }]} pointerEvents="box-none">
      <View style={[styles.searchHeader]} pointerEvents="box-none">
        <SearchHeader
          onPress={() => navigation.navigate('SearchScreen')}
          redirectUrl={redirectUrl}
          opacity={searchBarOpacity}
        />
      </View>
      <Animated.View style={[styles.exploreHeader, exploreStyle]} pointerEvents="box-none">
        <ExploreHeader categoryId={categoryId} isAllEvents={isAllEvents} onPressFilters={onPressFilters} />
      </Animated.View>
    </View>
  );
};

export default AnimatedHeader;

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    zIndex: 1000,
    left: 0,
    right: 0,
    top: 0,
    width: '100%',
    backgroundColor: Theme.colors.grey[300],
  },
  searchHeader: {
    width: '100%',
    backgroundColor: Theme.colors.grey[300],
    paddingHorizontal: 16,
  },
  exploreHeader: {
    width: '100%',
    backgroundColor: Theme.colors.grey[300],
    overflow: 'hidden',
  },
});
