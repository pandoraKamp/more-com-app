import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, type LayoutChangeEvent } from 'react-native';

import { Theme } from '@theme';

/** What SectionPicker needs from its screen to lay itself out and drive the header. */
export type BookingScreenLayout = {
  /** 0 → 1 as the drawer snaps to the top (JS driver). */
  snapAnim: Animated.Value;
  /** Native-driven twin of snapAnim for the header (see SnapDrawer.nativeSnapAnim). */
  headerSnapAnim: Animated.Value;
  /** The screen's height below the status bar. */
  contentAreaHeight: number;
  headerHeight: number;
};

/**
 * Layout shared by SectionPickerScreen and TwoLevelSeatScreen: the snap animations,
 * the measured screen and header heights, and the background that turns white as
 * the drawer snaps to the top.
 */
export function useBookingScreenLayout() {
  const snapAnim = useRef(new Animated.Value(0)).current;
  const headerSnapAnim = useRef(new Animated.Value(0)).current;
  const [contentAreaHeight, setContentAreaHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);

  const rootBg = useMemo(
    () =>
      snapAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [Theme.colors.grey[200], Theme.colors.white],
      }),
    [snapAnim],
  );

  const onRootLayout = useCallback((e: LayoutChangeEvent) => setContentAreaHeight(e.nativeEvent.layout.height), []);

  const layout = useMemo<BookingScreenLayout>(
    () => ({ snapAnim, headerSnapAnim, contentAreaHeight, headerHeight }),
    [snapAnim, headerSnapAnim, contentAreaHeight, headerHeight],
  );

  return { layout, rootBg, onRootLayout, onHeaderLayout: setHeaderHeight };
}
