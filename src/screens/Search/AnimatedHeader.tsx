import React, { useCallback } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  useDerivedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import SearchHeader from './SearchHeader';
import ExploreHeader from './ExploreHeader';

import { Theme } from '@theme';

interface AnimatedHeaderProps {
  navigation: any;
  redirectUrl?: boolean | string;
  categoryId: string;
  isAllEvents: boolean;
  onPressFilters: () => void;
  onScrollHandler?: (handler: any) => void;
}

const AnimatedHeader: React.FC<AnimatedHeaderProps> = ({
  navigation,
  redirectUrl,
  categoryId,
  isAllEvents,
  onPressFilters,
  onScrollHandler,
}) => {
  const searchH = useSharedValue(0);
  const exploreH = useSharedValue(0);
  const isCollapsed = useSharedValue(false);
  const scrollY = useSharedValue(0);
  const lastScrollY = useSharedValue(0);

  const collapseProgressDV = useDerivedValue(() => {
    return withTiming(isCollapsed.value ? 1 : 0, {
      duration: 250,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
    });
  });

  const exploreHeaderStyle = useAnimatedStyle(() => {
    const measuredHeight = exploreH.value > 0 ? exploreH.value : undefined;
    const targetHeight = isCollapsed.value ? 0 : measuredHeight;

    return {
      height: targetHeight !== undefined ? withTiming(targetHeight, {
        duration: 250,
        easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      }) : undefined,
      overflow: 'hidden',
    };
  });

  const scrollHandler = useAnimatedScrollHandler(
    {
      onScroll: (e) => {
        const currentY = e.contentOffset.y;
        const deltaY = currentY - lastScrollY.value;

        if (Math.abs(deltaY) < 2) return;

        if (currentY > 30 && deltaY > 5 && !isCollapsed.value) {
          isCollapsed.value = true;
        } else if ((deltaY < -5 || currentY < 20) && isCollapsed.value) {
          isCollapsed.value = false;
        }

        lastScrollY.value = currentY;
      },
    },
    [],
  );

  const onSearchLayout = (e: any) => {
    const h = e.nativeEvent.layout.height || 0;
    searchH.value = h;
  };

  const onExploreContentLayout = (e: any) => {
    const h = e.nativeEvent.layout.height || 0;
    if (h > 0) {
      exploreH.value = h;
    }
  };

  const resetAnimationState = useCallback(() => {
    isCollapsed.value = false;
    scrollY.value = 0;
    lastScrollY.value = 0;
  }, [isCollapsed, scrollY, lastScrollY]);

  React.useEffect(() => {
    const unsub = navigation.addListener('tabPress', () => {
      resetAnimationState();
    });
    return unsub;
  }, [navigation, resetAnimationState]);

  React.useEffect(() => {
    if (onScrollHandler) {
      onScrollHandler(scrollHandler);
    }
  }, [onScrollHandler]);

  return (
    <View style={{ backgroundColor: Theme.colors.grey[300] }}>
      <View style={{ paddingHorizontal: 16 }} onLayout={onSearchLayout} collapsable={false}>
        <SearchHeader
          onPress={() => navigation.navigate('SearchScreen')}
          redirectUrl={redirectUrl}
          collapseProgressSV={collapseProgressDV}
        />
      </View>

      <Animated.View style={exploreHeaderStyle}>
        <View onLayout={onExploreContentLayout} collapsable={false}>
          <ExploreHeader categoryId={categoryId} isAllEvents={isAllEvents} onPressFilters={onPressFilters} />
        </View>
      </Animated.View>
    </View>
  );
};

export default AnimatedHeader;