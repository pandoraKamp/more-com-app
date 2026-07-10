import { ForwardedRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { LayoutChangeEvent } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Gesture } from 'react-native-gesture-handler';
import { ActionSheetRef } from 'react-native-actions-sheet';

const SPRING = { damping: 20, stiffness: 180, overshootClamping: true } as const;

export function useOrderSummaryAnimation(ref: ForwardedRef<ActionSheetRef>) {
  // --- Bottom bar slide-in ---
  const slideY = useSharedValue(0);

  useImperativeHandle(ref, () => ({
    show: () => { slideY.value = withSpring(0, SPRING); },
    hide: () => { slideY.value = withSpring(400, SPRING); },
    setModalVisible: (v: boolean | undefined) => { slideY.value = withSpring(v ? 0 : 400, SPRING); },
    snapToOffset: () => {},
    snapToIndex: () => {},
    snapToRelativeOffset: () => {},
    handleChildScrollEnd: () => {},
    currentSnapIndex: () => 0,
    modifyGesturesForLayout: () => {},
    isGestureEnabled: () => false,
    isOpen: () => slideY.value === 0,
    ev: { subscribe: () => () => {}, publish: () => {} } as any,
    keyboardHandler: () => {},
    currentPayload: () => undefined as never,
  }));

  const bottomBarAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideY.value }],
  }));

  // --- Drawer expansion ---
  const [isExpanded, setIsExpanded] = useState(false);
  const drawerTranslateY = useSharedValue(1000);
  const drawerHeightRef = useRef(0);
  const peekHeightRef = useRef(0);
  const isExpandedRef = useRef(false);

  useEffect(() => {
    isExpandedRef.current = isExpanded;
  }, [isExpanded]);

  useEffect(() => {
    const collapsedOffset = drawerHeightRef.current - peekHeightRef.current;
    drawerTranslateY.value = withSpring(isExpanded ? 0 : collapsedOffset || 1000, SPRING);
  }, [isExpanded, drawerTranslateY]);

  const onPeekLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) peekHeightRef.current = h;
  };

  const onDrawerLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) {
      drawerHeightRef.current = h;
      if (!isExpandedRef.current) {
        drawerTranslateY.value = h - peekHeightRef.current;
      }
    }
  };

  const collapse = () => setIsExpanded(false);
  const toggle = () => setIsExpanded((prev) => !prev);

  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .onUpdate((e) => {
      if (!isExpandedRef.current || e.translationY <= 0) return;
      const collapsedOffset = drawerHeightRef.current - peekHeightRef.current;
      drawerTranslateY.value = Math.min(e.translationY, collapsedOffset);
    })
    .onEnd((e) => {
      if (!isExpandedRef.current) return;
      const collapsedOffset = drawerHeightRef.current - peekHeightRef.current;
      const shouldCollapse = e.velocityY > 200 || e.translationY > collapsedOffset * 0.2;
      if (shouldCollapse) {
        setIsExpanded(false);
      } else {
        drawerTranslateY.value = withSpring(0, SPRING);
      }
    });

  const drawerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drawerTranslateY.value }],
  }));

  return {
    // bottom bar
    bottomBarAnimStyle,
    // drawer
    isExpanded,
    collapse,
    toggle,
    onPeekLayout,
    onDrawerLayout,
    panGesture,
    drawerAnimStyle,
  };
}
