import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated as RNAnimated,
  PanResponder,
  Easing,
} from 'react-native';

import { Theme } from '@theme';

type Props = {
  /** Shared with NativeBookingHeader + root background — visual styles only */
  snapAnim: RNAnimated.Value;
  contentAreaHeight: number;
  floorplanRenderedHeight: number;
  headerHeight: number;
  insetBottom: number;
  /**
   * Natural (resting) height of the drawer in pixels.
   * When omitted, falls back to `contentAreaHeight - floorplanRenderedHeight - 24`.
   * Changing this prop animates the drawer to the new height.
   */
  naturalHeight?: number;
  /** When true, drag gestures are ignored and the drawer stays at naturalHeight */
  locked?: boolean;
  /** Change this value to reset scroll position to top */
  scrollResetKey?: string | number;
  /** Rendered above the ScrollView (e.g. sort button) */
  stickyContent?: React.ReactNode;
  /**
   * When false the drawer does NOT wrap children in a ScrollView — the child is
   * expected to be its own scroller (e.g. a FlatList). Nesting a VirtualizedList
   * inside the ScrollView would disable virtualization, so long lists pass false.
   */
  scrollable?: boolean;
  /**
   * Scroll offset of an external scroller (used with scrollable={false}).
   * The consumer updates it from its list's onScroll so the drawer knows whether
   * a downward drag should scroll the list or pull the drawer down.
   */
  externalScrollYRef?: React.MutableRefObject<number>;
  /**
   * Optional second snap value animated with the native driver, in lockstep with
   * snapAnim. Drives the header, whose snap styles are all transforms/opacities.
   * snapAnim itself stays JS-driven because it also animates colours/radii.
   */
  nativeSnapAnim?: RNAnimated.Value;
  /** Optional external Animated.Value that will mirror the internal drawer height */
  heightAnim?: RNAnimated.Value;
  children: React.ReactNode;
};

export type SnapDrawerHandle = {
  animateTo: (h: number) => void;
  collapse: (onDone?: () => void) => void;
  restore: () => void;
};

const EASE_SNAP   = Easing.out(Easing.cubic);
const EASE_NORMAL = Easing.out(Easing.quad);

const snapTiming = (anim: RNAnimated.Value, toValue: number, duration = 320) =>
  RNAnimated.timing(anim, { toValue, duration, easing: EASE_SNAP, useNativeDriver: false });

const normalTiming = (anim: RNAnimated.Value, toValue: number, duration = 260) =>
  RNAnimated.timing(anim, { toValue, duration, easing: EASE_NORMAL, useNativeDriver: false });

const SnapDrawer = forwardRef<SnapDrawerHandle, Props>(({
  snapAnim,
  contentAreaHeight,
  floorplanRenderedHeight,
  headerHeight,
  insetBottom,
  naturalHeight,
  locked = false,
  stickyContent,
  scrollable = true,
  externalScrollYRef,
  nativeSnapAnim,
  heightAnim,
  scrollResetKey,
  children,
}, ref) => {
  const contentAreaHeightRef = useRef(contentAreaHeight);
  const headerHeightRef = useRef(headerHeight);
  useEffect(() => { contentAreaHeightRef.current = contentAreaHeight; }, [contentAreaHeight]);
  useEffect(() => { headerHeightRef.current = headerHeight; }, [headerHeight]);

  const maxDrawerH = () => contentAreaHeightRef.current - headerHeightRef.current;

  const fallbackH = () =>
    floorplanRenderedHeight > 0
      ? contentAreaHeightRef.current - floorplanRenderedHeight - 24
      : contentAreaHeightRef.current * 0.6;

  const initialH = naturalHeight ?? fallbackH();

  // When the parent passes heightAnim, animate it directly. Mirroring through a
  // listener made everything that follows the drawer (floorplan, mini-map, reset
  // button) lag one callback behind it, which reads as jitter during a snap.
  const drawerHeight    = useRef(heightAnim ?? new RNAnimated.Value(initialH)).current;
  const seededRef       = useRef(false);
  if (heightAnim && !seededRef.current) {
    seededRef.current = true;
    heightAnim.setValue(initialH);
  }
  const drawerHeightRef = useRef(initialH);
  const naturalHRef     = useRef(initialH);
  const isSnappedRef    = useRef(false);
  const isCollapsedRef  = useRef(false);
  const hasSettledRef   = useRef(initialH > 0);
  const gestureStartH   = useRef(0);
  const lockedRef       = useRef(locked);
  useEffect(() => { lockedRef.current = locked; }, [locked]);

  // Animates snapAnim (JS) and nativeSnapAnim (UI thread) to the same target with
  // the same curve, so the header and the drawer move together.
  const snapTo = (toValue: number, duration: number, easing?: (t: number) => number) => {
    const anims = [RNAnimated.timing(snapAnim, { toValue, duration, easing, useNativeDriver: false })];
    if (nativeSnapAnim) {
      anims.push(RNAnimated.timing(nativeSnapAnim, { toValue, duration, easing, useNativeDriver: true }));
    }
    return RNAnimated.parallel(anims);
  };
  const snapToRef = useRef(snapTo);
  snapToRef.current = snapTo;

  const scrollViewRef = useRef<ScrollView>(null);
  const internalScrollYRef = useRef(0);
  const scrollYRef = externalScrollYRef ?? internalScrollYRef;
  const scrollYRefRef = useRef(scrollYRef);
  scrollYRefRef.current = scrollYRef;
  useEffect(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: false });
    internalScrollYRef.current = 0;
  }, [scrollResetKey]);

  useEffect(() => {
    const id = drawerHeight.addListener(({ value }) => {
      drawerHeightRef.current = value;
    });
    return () => drawerHeight.removeListener(id);
  }, [drawerHeight]);

  useImperativeHandle(ref, () => ({
    animateTo: (h: number) => {
      naturalHRef.current = h;
      isSnappedRef.current = false;
      RNAnimated.parallel([
        RNAnimated.timing(drawerHeight, { toValue: h, duration: 150, useNativeDriver: false }),
        snapToRef.current(0, 150),
      ]).start();
    },
    collapse: (onDone?: () => void) => {
      isSnappedRef.current = false;
      isCollapsedRef.current = true;
      RNAnimated.parallel([
        RNAnimated.timing(drawerHeight, { toValue: 0, duration: 180, useNativeDriver: false }),
        snapToRef.current(0, 180),
      ]).start();
      if (onDone) setTimeout(onDone, 260);
    },
    restore: () => {
      isSnappedRef.current = false;
      isCollapsedRef.current = false;
      RNAnimated.parallel([
        normalTiming(drawerHeight, naturalHRef.current),
        snapToRef.current(0, 260, EASE_NORMAL),
      ]).start();
    },
  }), [drawerHeight]);

  // Animate to the new natural height whenever it changes
  useEffect(() => {
    if (isCollapsedRef.current) return;
    const h = naturalHeight ?? fallbackH();
    // While snapped to the top, remember the new resting height but stay snapped —
    // otherwise a late content measurement yanks the drawer back down.
    // Selecting an offer locks the drawer; that transition should still animate down.
    if (isSnappedRef.current && !locked) {
      naturalHRef.current = h;
      return;
    }
    if (Math.abs(h - naturalHRef.current) > 4) {
      const collapsing = h < naturalHRef.current;
      naturalHRef.current = h;
      isSnappedRef.current = false;
      if (!hasSettledRef.current) {
        // First real layout — snap without animation
        hasSettledRef.current = true;
        drawerHeight.setValue(h);
      } else if (collapsing) {
        RNAnimated.parallel([
          RNAnimated.timing(drawerHeight, { toValue: h, duration: 150, useNativeDriver: false }),
          snapToRef.current(0, 150),
        ]).start();
      } else {
        RNAnimated.parallel([
          normalTiming(drawerHeight, h),
          snapToRef.current(0, 260, EASE_NORMAL),
        ]).start();
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [naturalHeight, contentAreaHeight, floorplanRenderedHeight, locked]);

  const panResponder = useRef(
    PanResponder.create({
      // Bubble phase: touches on non-scrolling parts (drag strip, header).
      onMoveShouldSetPanResponder: (_, g) =>
        !lockedRef.current && Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),

      // Capture phase: runs before the list sees the move, so a swipe on the list
      // drives the drawer like a bottom sheet:
      //  - not snapped + swipe up            -> expand the drawer
      //  - snapped + swipe down + list at top -> pull the drawer down
      //  - otherwise                          -> let the list scroll
      onMoveShouldSetPanResponderCapture: (_, g) => {
        if (lockedRef.current) return false;
        if (Math.abs(g.dy) < 6 || Math.abs(g.dy) < Math.abs(g.dx)) return false;
        if (!isSnappedRef.current) return g.dy < 0;
        return g.dy > 0 && scrollYRefRef.current.current <= 0;
      },

      // Don't hand the gesture back to the list mid-drag.
      onPanResponderTerminationRequest: () => false,

      onPanResponderGrant: () => {
        gestureStartH.current = drawerHeightRef.current;
        drawerHeight.stopAnimation();
        snapAnim.stopAnimation();
        nativeSnapAnim?.stopAnimation();
        console.log('[SnapDrawer] grant — startH:', drawerHeightRef.current, 'naturalH:', naturalHRef.current, 'maxH:', maxDrawerH());
      },

      onPanResponderMove: (_, g) => {
        const maxH = maxDrawerH();
        const minH = naturalHRef.current;
        const newH = Math.min(maxH, Math.max(minH, gestureStartH.current - g.dy));
        drawerHeight.setValue(newH);
        const fraction = maxH > minH ? (newH - minH) / (maxH - minH) : 0;
        const snapFraction = Math.min(1, Math.max(0, fraction));
        snapAnim.setValue(snapFraction);
        nativeSnapAnim?.setValue(snapFraction);
      },

      onPanResponderRelease: (_, g) => {
        const maxH = maxDrawerH();
        const naturalH = naturalHRef.current;
        console.log('[SnapDrawer] release — vy:', g.vy.toFixed(2), 'dy:', g.dy.toFixed(0), 'currentH:', drawerHeightRef.current.toFixed(0), 'naturalH:', naturalH.toFixed(0), 'maxH:', maxH.toFixed(0), 'isSnapped:', isSnappedRef.current);

        if (isSnappedRef.current) {
          if (g.vy > 0.5 || g.dy > 60) {
            console.log('[SnapDrawer] → unsnap to naturalH:', naturalH);
            isSnappedRef.current = false;
            RNAnimated.parallel([
              snapTiming(drawerHeight, naturalH),
              snapToRef.current(0, 320, EASE_SNAP),
            ]).start();
          } else {
            console.log('[SnapDrawer] → stay snapped at maxH:', maxH);
            RNAnimated.parallel([
              snapTiming(drawerHeight, maxH),
              snapToRef.current(1, 320, EASE_SNAP),
            ]).start();
          }
          return;
        }

        if (g.vy < -0.5 || g.dy < -60) {
          console.log('[SnapDrawer] → snap up to maxH:', maxH);
          isSnappedRef.current = true;
          RNAnimated.parallel([
            snapTiming(drawerHeight, maxH),
            snapToRef.current(1, 320, EASE_SNAP),
          ]).start();
        } else {
          console.log('[SnapDrawer] → restore to naturalH:', naturalH);
          RNAnimated.parallel([
            normalTiming(drawerHeight, naturalH),
            snapToRef.current(0, 260, EASE_NORMAL),
          ]).start();
        }
      },
    }),
  ).current;

  return (
    <RNAnimated.View
      {...panResponder.panHandlers}
      style={[
        styles.drawer,
        {
          borderTopLeftRadius:  snapAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
          borderTopRightRadius: snapAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
          shadowOpacity:        snapAnim.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0] }),
          // Stepped, not continuous: Android re-renders the shadow whenever elevation
          // changes, so it only flips once at the very end of the snap.
          elevation:            snapAnim.interpolate({ inputRange: [0, 0.99, 1], outputRange: [8, 8, 0] }),
          // Width is fixed (see styles.drawer); fading the colour avoids a relayout
          // per frame that nudged the drawer content by 1px during the snap.
          borderTopColor:       snapAnim.interpolate({
            inputRange: [0, 0.8, 1],
            outputRange: ['rgba(0,0,0,0)', 'rgba(0,0,0,0)', Theme.colors.grey[600]],
          }),
          height: drawerHeight,
        },
      ]}
    >
      {/* Invisible drag zone */}
      <View style={styles.dragZone} />

      {stickyContent}

      {scrollable ? (
        <ScrollView
          ref={scrollViewRef}
          style={styles.scroll}
          bounces={false}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => { internalScrollYRef.current = e.nativeEvent.contentOffset.y; }}
        >
          {children}
          <View style={{ height: insetBottom + 90 }} />
        </ScrollView>
      ) : (
        <View style={styles.scroll}>{children}</View>
      )}
    </RNAnimated.View>
  );
});

const styles = StyleSheet.create({
  drawer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Theme.colors.white,
    shadowColor: Theme.colors.black,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 8,
    borderTopWidth: 1,
  },
  dragZone: {
    height: 24,
    width: '100%',
  },
  scroll: { flex: 1 },
});

export default SnapDrawer;
