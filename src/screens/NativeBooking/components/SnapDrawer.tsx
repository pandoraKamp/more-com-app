import React, { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated as RNAnimated,
  PanResponder,
} from 'react-native';

import { Theme } from '@theme';

type Props = {
  /** Shared with NativeBookingHeader + root background — visual styles only */
  snapAnim: RNAnimated.Value;
  contentAreaHeight: number;
  floorplanRenderedHeight: number;
  insetBottom: number;
  /**
   * Natural (resting) height of the drawer in pixels.
   * When omitted, falls back to `contentAreaHeight - floorplanRenderedHeight - 24`.
   * Changing this prop animates the drawer to the new height.
   */
  naturalHeight?: number;
  /** When true, drag gestures are ignored and the drawer stays at naturalHeight */
  locked?: boolean;
  /** Rendered above the ScrollView (e.g. sort button) */
  stickyContent?: React.ReactNode;
  /** Optional external Animated.Value that will mirror the internal drawer height */
  heightAnim?: RNAnimated.Value;
  children: React.ReactNode;
};

export type SnapDrawerHandle = {
  animateTo: (h: number) => void;
  collapse: (onDone?: () => void) => void;
  restore: () => void;
};

const SNAP_SPRING   = { useNativeDriver: false, damping: 18, stiffness: 150 } as const;
const NORMAL_SPRING = { useNativeDriver: false, damping: 20, stiffness: 180 } as const;

const SnapDrawer = forwardRef<SnapDrawerHandle, Props>(({
  snapAnim,
  contentAreaHeight,
  floorplanRenderedHeight,
  insetBottom,
  naturalHeight,
  locked = false,
  stickyContent,
  heightAnim,
  children,
}, ref) => {
  const contentAreaHeightRef = useRef(contentAreaHeight);
  useEffect(() => { contentAreaHeightRef.current = contentAreaHeight; }, [contentAreaHeight]);

  const fallbackH = () =>
    floorplanRenderedHeight > 0
      ? contentAreaHeightRef.current - floorplanRenderedHeight - 24
      : contentAreaHeightRef.current * 0.6;

  const initialH = naturalHeight ?? fallbackH();

  const drawerHeight    = useRef(new RNAnimated.Value(initialH)).current;
  const drawerHeightRef = useRef(initialH);
  const naturalHRef     = useRef(initialH);
  const isSnappedRef    = useRef(false);
  const isCollapsedRef  = useRef(false);
  const hasSettledRef   = useRef(initialH > 0);
  const gestureStartH   = useRef(0);
  const lockedRef       = useRef(locked);
  useEffect(() => { lockedRef.current = locked; }, [locked]);

  useEffect(() => {
    const id = drawerHeight.addListener(({ value }) => {
      drawerHeightRef.current = value;
      heightAnim?.setValue(value);
    });
    return () => drawerHeight.removeListener(id);
  }, [drawerHeight, heightAnim]);

  useImperativeHandle(ref, () => ({
    animateTo: (h: number) => {
      naturalHRef.current = h;
      isSnappedRef.current = false;
      RNAnimated.parallel([
        RNAnimated.timing(drawerHeight, { toValue: h, duration: 150, useNativeDriver: false }),
        RNAnimated.timing(snapAnim,     { toValue: 0, duration: 150, useNativeDriver: false }),
      ]).start();
    },
    collapse: (onDone?: () => void) => {
      isSnappedRef.current = false;
      isCollapsedRef.current = true;
      RNAnimated.parallel([
        RNAnimated.timing(drawerHeight, { toValue: 0, duration: 180, useNativeDriver: false }),
        RNAnimated.timing(snapAnim,     { toValue: 0, duration: 180, useNativeDriver: false }),
      ]).start();
      if (onDone) setTimeout(onDone, 260);
    },
    restore: () => {
      isSnappedRef.current = false;
      isCollapsedRef.current = false;
      RNAnimated.parallel([
        RNAnimated.spring(drawerHeight, { toValue: naturalHRef.current, ...NORMAL_SPRING }),
        RNAnimated.spring(snapAnim,     { toValue: 0, ...NORMAL_SPRING }),
      ]).start();
    },
  }), [drawerHeight, snapAnim]);

  // Animate to the new natural height whenever it changes
  useEffect(() => {
    if (isCollapsedRef.current) return;
    const h = naturalHeight ?? fallbackH();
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
          RNAnimated.timing(snapAnim,     { toValue: 0, duration: 150, useNativeDriver: false }),
        ]).start();
      } else {
        RNAnimated.parallel([
          RNAnimated.spring(drawerHeight, { toValue: h, ...NORMAL_SPRING }),
          RNAnimated.spring(snapAnim,     { toValue: 0, ...NORMAL_SPRING }),
        ]).start();
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [naturalHeight, contentAreaHeight, floorplanRenderedHeight]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        !lockedRef.current && Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),

      onPanResponderGrant: () => {
        gestureStartH.current = drawerHeightRef.current;
        drawerHeight.stopAnimation();
        snapAnim.stopAnimation();
      },

      onPanResponderMove: (_, g) => {
        const maxH = contentAreaHeightRef.current;
        const minH = naturalHRef.current;
        const newH = Math.min(maxH, Math.max(minH, gestureStartH.current - g.dy));
        drawerHeight.setValue(newH);
        const fraction = maxH > minH ? (newH - minH) / (maxH - minH) : 0;
        snapAnim.setValue(Math.min(1, Math.max(0, fraction)));
      },

      onPanResponderRelease: (_, g) => {
        const maxH = contentAreaHeightRef.current;
        const naturalH = naturalHRef.current;

        if (isSnappedRef.current) {
          if (g.vy > 0.5 || g.dy > 60) {
            isSnappedRef.current = false;
            RNAnimated.parallel([
              RNAnimated.spring(drawerHeight, { toValue: naturalH, ...SNAP_SPRING }),
              RNAnimated.spring(snapAnim,     { toValue: 0, ...SNAP_SPRING }),
            ]).start();
          } else {
            RNAnimated.parallel([
              RNAnimated.spring(drawerHeight, { toValue: maxH, ...SNAP_SPRING }),
              RNAnimated.spring(snapAnim,     { toValue: 1, ...SNAP_SPRING }),
            ]).start();
          }
          return;
        }

        if (g.vy < -0.5 || g.dy < -60) {
          isSnappedRef.current = true;
          RNAnimated.parallel([
            RNAnimated.spring(drawerHeight, { toValue: maxH, ...SNAP_SPRING }),
            RNAnimated.spring(snapAnim,     { toValue: 1, ...SNAP_SPRING }),
          ]).start();
        } else {
          RNAnimated.parallel([
            RNAnimated.spring(drawerHeight, { toValue: naturalH, ...NORMAL_SPRING }),
            RNAnimated.spring(snapAnim,     { toValue: 0, ...NORMAL_SPRING }),
          ]).start();
        }
      },
    }),
  ).current;

  return (
    <RNAnimated.View
      style={[
        styles.drawer,
        {
          borderTopLeftRadius:  snapAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
          borderTopRightRadius: snapAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
          shadowOpacity:        snapAnim.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0] }),
          elevation:            snapAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }),
          borderTopWidth:       snapAnim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 0, 1] }),
          borderTopColor: Theme.colors.grey[600],
          height: drawerHeight,
        },
      ]}
    >
      {/* Invisible drag zone */}
      <View style={styles.dragZone} {...panResponder.panHandlers} />

      {stickyContent}

      <ScrollView
        style={{ flex: 1 }}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        {children}
        <View style={{ height: insetBottom + 90 }} />
      </ScrollView>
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
  },
  dragZone: {
    height: 24,
    width: '100%',
  },
});

export default SnapDrawer;
