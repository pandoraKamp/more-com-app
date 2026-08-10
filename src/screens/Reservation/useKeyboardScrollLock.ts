import { useEffect, useRef } from 'react';
import { Keyboard } from 'react-native';

/**
 * Prevents react-native-keyboard-aware-scroll-view from jittering when the iOS
 * autocomplete suggestion bar toggles (keyboard height 308 ↔ 335px).
 *
 * KAScrollView listens to keyboardWillChangeFrame and resets scroll to the
 * pre-keyboard position. We register our own listener (after KAScrollView's,
 * so it runs last) and immediately re-anchor scroll to the current position,
 * cancelling the reset before any frames drift. A reactive floor/peak lock
 * catches anything that slips through.
 *
 * Returns scroll event handlers and a ref setter to attach to KAScrollView.
 */
export const useKeyboardScrollLock = (scrollViewRef: React.RefObject<any>) => {
  const scrollOffsetRef = useRef(0);
  const scrollLockYRef = useRef(0);
  const scrollPeakYRef = useRef(0);
  const scrollLockRef = useRef(false);
  const isUserScrollingRef = useRef(false);

  useEffect(() => {
    let lockTimer: ReturnType<typeof setTimeout> | null = null;

    const subs = [
      Keyboard.addListener('keyboardWillChangeFrame', (e) => {
        const startH = e.startCoordinates.height;
        const endH = e.endCoordinates.height;
        const shrink = startH - endH;

        // Only act on suggestion-bar toggles: keyboard stays visible, height changes by a small amount
        if (startH > 0 && endH > 0 && Math.abs(shrink) > 0 && Math.abs(shrink) < 40) {
          if (shrink > 0) {
            // Suggestion bar disappeared: proactively anchor scroll to current position.
            // Our listener runs after KAScrollView's (registered later), so our scrollTo
            // wins and cancels KAScrollView's reset before any frames drift.
            const anchorY = scrollOffsetRef.current;
            scrollViewRef.current?.scrollTo({ y: anchorY, animated: false });
            scrollLockYRef.current = anchorY;
            scrollPeakYRef.current = anchorY;
          } else if (!scrollLockRef.current) {
            // Suggestion bar appeared and no active lock: record current position as floor
            scrollLockYRef.current = scrollOffsetRef.current;
            scrollPeakYRef.current = scrollOffsetRef.current;
          }

          scrollLockRef.current = true;
          if (lockTimer) clearTimeout(lockTimer);
          lockTimer = setTimeout(() => {
            scrollLockRef.current = false;
            lockTimer = null;
          }, 1000);
        }
      }),
    ];

    return () => {
      subs.forEach((s) => s.remove());
      if (lockTimer) clearTimeout(lockTimer);
    };
  }, []);

  const onScrollBeginDrag = () => { isUserScrollingRef.current = true; };
  const onScrollEndDrag = () => { isUserScrollingRef.current = false; };

  const onScroll = (e: { nativeEvent: { contentOffset: { y: number } } }) => {
    const y = e.nativeEvent.contentOffset.y;

    if (scrollLockRef.current && !isUserScrollingRef.current) {
      if (y > scrollPeakYRef.current) scrollPeakYRef.current = y;

      // Floor lock: catch large KAScrollView resets (> 20px) that the proactive anchor missed
      if (y < scrollLockYRef.current - 20) {
        scrollViewRef.current?.scrollTo({ y: scrollLockYRef.current, animated: false });
        return;
      }

      // Peak lock: catch residual drift > 3px from the highest scroll reached during the lock window
      if (y < scrollPeakYRef.current - 3) {
        scrollViewRef.current?.scrollTo({ y: scrollPeakYRef.current, animated: false });
        return;
      }
    }

    scrollOffsetRef.current = y;
  };

  return { onScrollBeginDrag, onScrollEndDrag, onScroll };
};
