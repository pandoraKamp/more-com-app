import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated as RNAnimated,
  PanResponder,
} from 'react-native';

import { Theme } from '@theme';

type Props = {
  /** Shared with NativeBookingHeader + root background — visual styles only, never setValue'd during drag */
  snapAnim: RNAnimated.Value;
  contentAreaHeight: number;
  floorplanRenderedHeight: number;
  insetBottom: number;
  /** Rendered above the ScrollView (e.g. sort button) */
  stickyContent?: React.ReactNode;
  children: React.ReactNode;
};

const SNAP_SPRING   = { useNativeDriver: false, damping: 18, stiffness: 150 } as const;
const NORMAL_SPRING = { useNativeDriver: false, damping: 20, stiffness: 180 } as const;

const SnapDrawer: React.FC<Props> = ({
  snapAnim,
  contentAreaHeight,
  floorplanRenderedHeight,
  insetBottom,
  stickyContent,
  children,
}) => {
  const contentMaxHeight  = useRef(new RNAnimated.Value(500)).current;
  const drawerFraction    = useRef(new RNAnimated.Value(0)).current;
  const drawerFractionRef = useRef(0);
  const isSnappedRef      = useRef(false);
  const isExpandedRef     = useRef(true);
  const contentAreaHeightRef = useRef(contentAreaHeight);

  // Keep refs in sync with latest prop/animated values
  useEffect(() => { contentAreaHeightRef.current = contentAreaHeight; }, [contentAreaHeight]);

  useEffect(() => {
    const id = drawerFraction.addListener(({ value }) => { drawerFractionRef.current = value; });
    return () => drawerFraction.removeListener(id);
  }, [drawerFraction]);

  const SNAP_DIST = () => Math.max(contentAreaHeightRef.current * 0.25, 120);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dy) > 4 && Math.abs(g.dy) > Math.abs(g.dx),

      onPanResponderGrant: () => {
        snapAnim.stopAnimation();
        drawerFraction.stopAnimation();
        contentMaxHeight.stopAnimation();
      },

      onPanResponderMove: (_, g) => {
        const dist = SNAP_DIST();
        if (isSnappedRef.current) {
          const v = Math.min(1, Math.max(0, 1 - g.dy / dist));
          drawerFraction.setValue(v);
          contentMaxHeight.setValue(500 + v * 1500);
        } else if (isExpandedRef.current) {
          const v = Math.min(1, Math.max(0, -g.dy / dist));
          drawerFraction.setValue(v);
          contentMaxHeight.setValue(500 + v * 1500);
        }
      },

      onPanResponderRelease: (_, g) => {
        // Sync snapAnim to current drawerFraction so both springs start from same point
        snapAnim.setValue(drawerFractionRef.current);

        if (isSnappedRef.current) {
          if (g.vy > 0.5 || g.dy > 60) {
            isSnappedRef.current = false;
            RNAnimated.parallel([
              RNAnimated.spring(snapAnim,        { toValue: 0, ...SNAP_SPRING }),
              RNAnimated.spring(drawerFraction,  { toValue: 0, ...SNAP_SPRING }),
              RNAnimated.spring(contentMaxHeight,{ toValue: 500, ...SNAP_SPRING }),
            ]).start();
          } else {
            RNAnimated.parallel([
              RNAnimated.spring(snapAnim,        { toValue: 1, ...SNAP_SPRING }),
              RNAnimated.spring(drawerFraction,  { toValue: 1, ...SNAP_SPRING }),
              RNAnimated.spring(contentMaxHeight,{ toValue: 2000, ...SNAP_SPRING }),
            ]).start();
          }
          return;
        }

        if (!isExpandedRef.current) {
          if (g.vy < -0.5 || g.dy < -60) {
            isExpandedRef.current = true;
            RNAnimated.spring(contentMaxHeight, { toValue: 500, ...NORMAL_SPRING }).start();
          }
          return;
        }

        // expanded, not snapped
        if (g.vy < -0.5 || g.dy < -60) {
          isSnappedRef.current = true;
          isExpandedRef.current = true;
          RNAnimated.parallel([
            RNAnimated.spring(snapAnim,        { toValue: 1, ...SNAP_SPRING }),
            RNAnimated.spring(drawerFraction,  { toValue: 1, ...SNAP_SPRING }),
            RNAnimated.spring(contentMaxHeight,{ toValue: 2000, ...SNAP_SPRING }),
          ]).start();
        } else if (g.vy > 0.5 || g.dy > 60) {
          isExpandedRef.current = false;
          RNAnimated.spring(contentMaxHeight, { toValue: 0, ...NORMAL_SPRING }).start();
        } else {
          RNAnimated.spring(contentMaxHeight, { toValue: 500, ...NORMAL_SPRING }).start();
        }
      },
    }),
  ).current;

  const defaultH = floorplanRenderedHeight > 0
    ? contentAreaHeight - floorplanRenderedHeight - 24
    : contentAreaHeight * 0.6;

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
          ...(contentAreaHeight > 0
            ? {
                height: drawerFraction.interpolate({
                  inputRange:  [0, 1],
                  outputRange: [defaultH, contentAreaHeight],
                }),
              }
            : { height: '60%' }),
        },
      ]}
    >
      {/* Invisible drag zone — captures vertical swipes without a visible handle */}
      <View style={styles.dragZone} {...panResponder.panHandlers} />

      {stickyContent}

      <RNAnimated.View style={{ flex: 1, maxHeight: contentMaxHeight }}>
        <ScrollView style={{ flex: 1 }} bounces={false} showsVerticalScrollIndicator={false}>
          {children}
          <View style={{ height: insetBottom + 90 }} />
        </ScrollView>
      </RNAnimated.View>
    </RNAnimated.View>
  );
};

const styles = StyleSheet.create({
  drawer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Theme.colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 8,
  },
  dragZone: {
    height: 20,
    width: '100%',
  },
});

export default SnapDrawer;
