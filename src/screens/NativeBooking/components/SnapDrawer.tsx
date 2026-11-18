import React, { useEffect, useImperativeHandle, useMemo, useRef, forwardRef } from 'react';
import { Dimensions, View, StyleSheet, ScrollView, Animated as RNAnimated, PanResponder, Easing } from 'react-native';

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
  /** When true, the drawer can't be dragged/snapped up to full height. */
  locked?: boolean;
  /** True while the parent is showing its compact (collapsed) content. */
  collapsed?: boolean;
  /** How far down the drawer follows the finger when swiped down from rest. */
  collapsedHeight?: number;
  /**
   * Swipe down at rest (classic bottom-sheet collapse). The parent switches to its
   * collapsed content and animates there. Omit to disable swipe-to-collapse.
   */
  onCollapseGesture?: () => void;
  /** Swipe up while collapsed. The parent switches back to its expanded content. */
  onExpandGesture?: () => void;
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
  /**
   * Optional external value to use as the drawer's visible height. It's driven on
   * the UI thread (native driver), so it may only feed transforms/opacities.
   */
  heightAnim?: RNAnimated.Value;
  /**
   * Fires false as soon as the drawer starts growing (expand animation, swipe up,
   * snap to top) and true once it has settled back at its resting height. Lets
   * floating controls that ride above the drawer get out of the way meanwhile.
   */
  onRestingChange?: (atRest: boolean) => void;
  children: React.ReactNode;
};

export type SnapDrawerHandle = {
  animateTo: (h: number) => void;
  collapse: (onDone?: () => void) => void;
  restore: () => void;
};

const EASE_SNAP = Easing.out(Easing.cubic);
const EASE_NORMAL = Easing.out(Easing.quad);

// Height animations: [duration, easing]. QUICK (seat-tap collapse etc.) uses RN's default curve.
type Motion = { duration: number; easing?: (t: number) => number };
const SNAP: Motion = { duration: 320, easing: EASE_SNAP };
const NORMAL: Motion = { duration: 260, easing: EASE_NORMAL };
const QUICK: Motion = { duration: 150 };
const HIDE: Motion = { duration: 180 };

const SnapDrawer = forwardRef<SnapDrawerHandle, Props>(
  (
    {
      snapAnim,
      contentAreaHeight,
      floorplanRenderedHeight,
      headerHeight,
      insetBottom,
      naturalHeight,
      locked = false,
      collapsed = false,
      collapsedHeight,
      onCollapseGesture,
      onExpandGesture,
      stickyContent,
      scrollable = true,
      externalScrollYRef,
      nativeSnapAnim,
      heightAnim,
      onRestingChange,
      scrollResetKey,
      children,
    },
    ref,
  ) => {
    const contentAreaHeightRef = useRef(contentAreaHeight);
    const headerHeightRef = useRef(headerHeight);
    useEffect(() => {
      contentAreaHeightRef.current = contentAreaHeight;
    }, [contentAreaHeight]);
    useEffect(() => {
      headerHeightRef.current = headerHeight;
    }, [headerHeight]);

    const maxDrawerH = () => contentAreaHeightRef.current - headerHeightRef.current;

    const fallbackH = () =>
      floorplanRenderedHeight > 0
        ? contentAreaHeightRef.current - floorplanRenderedHeight - 24
        : contentAreaHeightRef.current * 0.6;

    const initialH = naturalHeight ?? fallbackH();

    // When the parent passes heightAnim, animate it directly. Mirroring through a
    // listener made everything that follows the drawer (floorplan, mini-map, reset
    // button) lag one callback behind it, which reads as jitter during a snap.
    const drawerHeight = useRef(heightAnim ?? new RNAnimated.Value(initialH)).current;
    const seededRef = useRef(false);
    if (heightAnim && !seededRef.current) {
      seededRef.current = true;
      heightAnim.setValue(initialH);
    }
    const drawerHeightRef = useRef(initialH);
    const naturalHRef = useRef(initialH);
    const isSnappedRef = useRef(false);
    const isCollapsedRef = useRef(false);
    const hasSettledRef = useRef(initialH > 0);
    const gestureStartH = useRef(0);
    const lockedRef = useRef(locked);
    useEffect(() => {
      lockedRef.current = locked;
    }, [locked]);
    // Latest props for the once-created PanResponder.
    const collapsedRef = useRef(collapsed);
    collapsedRef.current = collapsed;
    const collapsedHeightRef = useRef(collapsedHeight);
    collapsedHeightRef.current = collapsedHeight;
    const onCollapseGestureRef = useRef(onCollapseGesture);
    onCollapseGestureRef.current = onCollapseGesture;
    const onExpandGestureRef = useRef(onExpandGesture);
    onExpandGestureRef.current = onExpandGesture;
    const gestureModeRef = useRef<'snapped' | 'collapsed' | 'rest'>('rest');

    // Animates snapAnim (JS) and nativeSnapAnim (UI thread) to the same target with
    // the same curve, so the header and the drawer move together.
    const snapTo = (toValue: number, { duration, easing }: Motion) => {
      const anims = [RNAnimated.timing(snapAnim, { toValue, duration, easing, useNativeDriver: false })];
      if (nativeSnapAnim) {
        anims.push(RNAnimated.timing(nativeSnapAnim, { toValue, duration, easing, useNativeDriver: true }));
      }
      return anims;
    };
    const snapToRef = useRef(snapTo);
    snapToRef.current = snapTo;
    // Last value snapAnim was sent to. Most height changes (seat-tap collapse, cart)
    // happen at snap 0; re-running snapAnim there would tick the JS thread every
    // frame (it drives radii/shadow) for nothing.
    const snapValueRef = useRef(0);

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

    const onRestingChangeRef = useRef(onRestingChange);
    onRestingChangeRef.current = onRestingChange;
    const atRestRef = useRef(true);
    const setAtRest = (atRest: boolean) => {
      if (atRestRef.current === atRest) return;
      atRestRef.current = atRest;
      onRestingChangeRef.current?.(atRest);
    };
    // Starts a height animation. Growing past the current height counts as leaving
    // rest; finishing anywhere other than snapped-to-top counts as resting again.
    const runHeight = (toValue: number, anim: RNAnimated.CompositeAnimation) => {
      if (toValue > drawerHeightRef.current + 1) setAtRest(false);
      anim.start(({ finished }) => {
        if (finished) setAtRest(!isSnappedRef.current);
      });
    };
    // Animates the drawer to height `h` and the header to `snap`. The height runs on
    // the UI thread, so a busy JS thread (e.g. the re-render after a seat tap) can't
    // make it stutter. Only reads refs: safe from the once-created handle/responder.
    const moveTo = (h: number, motion: Motion, snap: 0 | 1 = 0) => {
      const anims = [RNAnimated.timing(drawerHeight, { toValue: h, ...motion, useNativeDriver: true })];
      if (snapValueRef.current !== snap) anims.push(...snapToRef.current(snap, motion));
      snapValueRef.current = snap;
      runHeight(h, RNAnimated.parallel(anims));
    };

    useImperativeHandle(
      ref,
      () => ({
        animateTo: (h: number) => {
          naturalHRef.current = h;
          isSnappedRef.current = false;
          moveTo(h, QUICK);
        },
        collapse: (onDone?: () => void) => {
          isSnappedRef.current = false;
          isCollapsedRef.current = true;
          moveTo(0, HIDE);
          if (onDone) setTimeout(onDone, 260);
        },
        restore: () => {
          isSnappedRef.current = false;
          isCollapsedRef.current = false;
          moveTo(naturalHRef.current, NORMAL);
        },
      }),
      // moveTo only reads refs, so a stale closure is safe here.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [drawerHeight],
    );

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
        } else {
          moveTo(h, collapsing ? QUICK : NORMAL);
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [naturalHeight, contentAreaHeight, floorplanRenderedHeight, locked]);

    const panResponder = useRef(
      (() => {
        const SWIPE_DIST = 60;
        const SWIPE_VEL = 0.5;
        const listAtTop = () => scrollYRefRef.current.current <= 0;

        // Should the drawer (rather than its list) own this vertical move?
        //  - snapped:   swipe down with the list at its top -> back to rest
        //  - collapsed: swipe up                            -> expand
        //  - at rest:   swipe up                            -> snap to top (unless locked)
        //               swipe down with the list at top     -> collapse (if supported)
        const wantsMove = (dx: number, dy: number, threshold: number) => {
          if (isCollapsedRef.current) return false; // hidden behind the cart sheet
          if (Math.abs(dy) < threshold || Math.abs(dy) < Math.abs(dx)) return false;
          if (isSnappedRef.current) return dy > 0 && listAtTop();
          if (collapsedRef.current) return dy < 0 && !!onExpandGestureRef.current;
          if (dy < 0) return !lockedRef.current;
          return !!onCollapseGestureRef.current && listAtTop();
        };

        const settleAtNatural = () => moveTo(naturalHRef.current, NORMAL);

        return PanResponder.create({
          // Bubble phase: touches on non-scrolling parts (drag strip, header).
          onMoveShouldSetPanResponder: (_, g) => wantsMove(g.dx, g.dy, 4),
          // Capture phase: runs before the list sees the move, so a swipe on the list
          // drives the drawer like a bottom sheet (see wantsMove).
          onMoveShouldSetPanResponderCapture: (_, g) => wantsMove(g.dx, g.dy, 6),

          // Don't hand the gesture back to the list mid-drag.
          onPanResponderTerminationRequest: () => false,

          onPanResponderGrant: () => {
            gestureStartH.current = drawerHeightRef.current;
            gestureModeRef.current = isSnappedRef.current ? 'snapped' : collapsedRef.current ? 'collapsed' : 'rest';
            drawerHeight.stopAnimation();
            snapAnim.stopAnimation();
            nativeSnapAnim?.stopAnimation();
          },

          onPanResponderMove: (_, g) => {
            const maxH = maxDrawerH();
            const naturalH = naturalHRef.current;
            const mode = gestureModeRef.current;

            // How far the drawer may follow the finger in each state.
            let lo = naturalH;
            let hi = maxH;
            if (mode === 'rest') {
              if (onCollapseGestureRef.current) lo = Math.min(naturalH, collapsedHeightRef.current ?? naturalH);
              if (lockedRef.current) hi = naturalH;
            }
            const newH = Math.min(hi, Math.max(lo, gestureStartH.current - g.dy));
            drawerHeight.setValue(newH);
            if (newH > naturalH + 1) setAtRest(false);

            // The header only morphs between the resting height and the top.
            if (mode !== 'collapsed') {
              const fraction = maxH > naturalH ? (newH - naturalH) / (maxH - naturalH) : 0;
              const snapFraction = Math.min(1, Math.max(0, fraction));
              snapAnim.setValue(snapFraction);
              nativeSnapAnim?.setValue(snapFraction);
              snapValueRef.current = snapFraction;
            }
          },

          onPanResponderRelease: (_, g) => {
            const maxH = maxDrawerH();
            const naturalH = naturalHRef.current;
            const up = g.vy < -SWIPE_VEL || g.dy < -SWIPE_DIST;
            const down = g.vy > SWIPE_VEL || g.dy > SWIPE_DIST;
            const mode = gestureModeRef.current;

            if (mode === 'snapped') {
              if (down) {
                isSnappedRef.current = false;
                moveTo(naturalH, SNAP, 0);
              } else {
                moveTo(maxH, SNAP, 1);
              }
              return;
            }

            if (mode === 'collapsed') {
              // The parent swaps to expanded content; its new natural height animates
              // the drawer up from wherever the finger left it.
              if (up && onExpandGestureRef.current) onExpandGestureRef.current();
              else settleAtNatural();
              return;
            }

            if (up && !lockedRef.current) {
              isSnappedRef.current = true;
              moveTo(maxH, SNAP, 1);
            } else if (down && onCollapseGestureRef.current) {
              onCollapseGestureRef.current();
            } else {
              settleAtNatural();
            }
          },
        });
      })(),
    ).current;

    // The drawer is always laid out at its full (snapped) height and slid down by
    // the part that's hidden. Only a transform changes per frame: no layout pass of
    // the list/detail while it moves, and it can run with the native driver.
    const sheetH =
      contentAreaHeight - headerHeight > 0 ? contentAreaHeight - headerHeight : Dimensions.get('window').height;
    const translateY = useMemo(() => RNAnimated.subtract(sheetH, drawerHeight), [sheetH, drawerHeight]);

    return (
      // Position (native-driven) and look (JS-driven, from snapAnim) live on separate
      // views: one view's animated props can't mix the two drivers.
      <RNAnimated.View
        {...panResponder.panHandlers}
        style={[styles.position, { height: sheetH, transform: [{ translateY }] }]}
      >
        <RNAnimated.View
          style={[
            styles.surface,
            {
              borderTopLeftRadius: snapAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
              borderTopRightRadius: snapAnim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }),
              shadowOpacity: snapAnim.interpolate({ inputRange: [0, 1], outputRange: [0.1, 0] }),
              // Stepped, not continuous: Android re-renders the shadow whenever elevation
              // changes, so it only flips once at the very end of the snap.
              elevation: snapAnim.interpolate({ inputRange: [0, 0.99, 1], outputRange: [8, 8, 0] }),
              // Width is fixed (see styles.surface); fading the colour avoids a relayout
              // per frame that nudged the drawer content by 1px during the snap.
              borderTopColor: snapAnim.interpolate({
                inputRange: [0, 0.8, 1],
                outputRange: ['rgba(0,0,0,0)', 'rgba(0,0,0,0)', Theme.colors.grey[600]],
              }),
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
              onScroll={(e) => {
                internalScrollYRef.current = e.nativeEvent.contentOffset.y;
              }}
            >
              {children}
              <View style={{ height: insetBottom + 90 }} />
            </ScrollView>
          ) : (
            <View style={styles.scroll}>{children}</View>
          )}
        </RNAnimated.View>
      </RNAnimated.View>
    );
  },
);

const styles = StyleSheet.create({
  position: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  surface: {
    flex: 1,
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
