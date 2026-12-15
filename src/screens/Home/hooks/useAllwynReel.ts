import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  GestureResponderEvent,
  PanResponder,
  PanResponderGestureState,
  View,
} from 'react-native';

import {
  REEL_BASE,
  REEL_DRAG_THRESHOLD,
  REEL_FEELINGS,
  REEL_HOME,
  REEL_ROW,
  REEL_SNAP_DURATION,
  REEL_SNAP_EASING,
  REEL_SPIN_DURATION,
  REEL_SPIN_EASING,
  REEL_SPIN_TURNS,
  REEL_TAP_FEEDBACK_DURATION,
  VISIBILITY_AWAY_POLLS,
  VISIBILITY_POLL_INTERVAL,
  VISIBILITY_SPIN_RATIO,
} from '../../../constants/allwynBanner';
import {
  feelingAtOffset,
  getVisibleRatio,
  keepInsideReel,
  magnetToRow,
  stepsToFeeling,
  toFeelingIndex,
  toRestingIndex,
} from '../helpers/allwynBannerHelpers';

// Whether the banner has been away (fully off screen) since its last spin. Kept outside the hook so it is
// shared by every mount of the banner: when the banner mounts again while still on screen (its section
// re-added, Home reloading) or Home briefly goes back to loading, the reel must not spin a second time.
let isAway = true;
let offScreenPolls = 0;

// Where the spin starts: whole turns before the first feeling, so it looks the same as the resting reel
const SPIN_START = REEL_HOME - REEL_SPIN_TURNS * REEL_FEELINGS;

// Tests only
export const resetAllwynReelVisibility = () => {
  isAway = true;
  offScreenPolls = 0;
};

type UseAllwynReelParams = {
  scale: number;
  // the reel spins each time the banner comes into view, once it has loaded
  enabled: boolean;
  onOpenFeeling: (feelingIndex: number) => void;
  // each time the banner comes into view (when the reel spins)
  onVisible?: () => void;
  // the reel scrolls its own feelings: the screen must not scroll while it is touched
  onScrollLock?: (locked: boolean) => void;
};

/**
 * The Allwyn feelings reel: its position, animations and gestures.
 * - spins and lands on the first feeling when the banner comes into view
 * - dragging scrolls the feelings and snaps to the nearest one
 * - tapping a feeling below brings it to the selected row, tapping the selected one opens it
 *
 * The position is the reel index at the selected row; the reel rests on the copy starting at REEL_HOME.
 */
export const useAllwynReel = ({ scale, enabled, onOpenFeeling, onVisible, onScrollLock }: UseAllwynReelParams) => {
  // While a spin is due (the banner hasn't been seen since it was last away) the reel waits at the spin's
  // start with no feeling selected, so it spins straight away instead of showing the first feeling first
  const [startsWithSpin] = useState(() => isAway);
  const position = useRef(new Animated.Value(startsWithSpin ? SPIN_START : REEL_HOME)).current;
  const pos = useRef(startsWithSpin ? SPIN_START : REEL_HOME);
  const busy = useRef(false); // spinning: touches are ignored
  const animation = useRef<Animated.CompositeAnimation | null>(null);
  // Selection is kept per feeling (0 … REEL_FEELINGS - 1), not per reel index: the reel jumps between its
  // copies of the feelings (normalise, drag wrap-around) and the jump is applied on the UI thread right
  // away, while a new selected index would only render a frame later, flashing an unselected pill.
  const [selectedFeeling, setSelectedFeeling] = useState(startsWithSpin ? -1 : toFeelingIndex(REEL_HOME));
  const [tappedFeeling, setTappedFeeling] = useState<number | null>(null);

  const bannerRef = useRef<View>(null);
  const windowRef = useRef<View>(null);
  const windowTop = useRef(0);
  const drag = useRef({ start: 0, moved: false });
  // kept in a ref so a new callback doesn't restart the visibility check (and spin the reel again)
  const onVisibleRef = useRef(onVisible);
  onVisibleRef.current = onVisible;

  const put = useCallback((value: number) => position.setValue(value), [position]);

  const mark = useCallback((value: number) => setSelectedFeeling(toFeelingIndex(Math.round(value))), []);

  const stop = useCallback(() => {
    animation.current?.stop();
    animation.current = null;
  }, []);

  // back to the resting copy, without moving visually
  const normalise = useCallback(() => {
    pos.current = toRestingIndex(pos.current);
    put(pos.current);
    mark(pos.current);
  }, [mark, put]);

  const animateTo = useCallback(
    (to: number) => {
      stop();
      pos.current = to;
      mark(to);
      animation.current = Animated.timing(position, {
        toValue: to,
        duration: REEL_SNAP_DURATION,
        easing: REEL_SNAP_EASING,
        useNativeDriver: true,
      });
      animation.current.start(({ finished }) => {
        if (finished) {
          animation.current = null;
          normalise();
        }
      });
    },
    [mark, normalise, position, stop],
  );

  const snap = useCallback(() => animateTo(Math.round(pos.current)), [animateTo]);

  // brings a feeling to the selected row
  const select = useCallback(
    (feelingIndex: number) => {
      const current = Math.round(pos.current);
      animateTo(current + stepsToFeeling(current, feelingIndex));
    },
    [animateTo],
  );

  // tapping the selected feeling opens its landing page
  const tap = useCallback(
    (feelingIndex: number) => {
      setTappedFeeling(feelingIndex);
      setTimeout(() => {
        setTappedFeeling(null);
        onOpenFeeling(feelingIndex);
      }, REEL_TAP_FEEDBACK_DURATION);
    },
    [onOpenFeeling],
  );

  // waits at the spin's start with no feeling selected (while the banner is off screen)
  const prime = useCallback(() => {
    stop();
    busy.current = false;
    pos.current = SPIN_START;
    put(SPIN_START);
    setSelectedFeeling(-1);
  }, [put, stop]);

  // spins the reel and lands on the first feeling
  const spin = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    stop();
    pos.current = SPIN_START;
    put(SPIN_START);
    setSelectedFeeling(-1);
    animation.current = Animated.timing(position, {
      toValue: REEL_HOME,
      duration: REEL_SPIN_DURATION,
      easing: REEL_SPIN_EASING,
      useNativeDriver: true,
    });
    animation.current.start(({ finished }) => {
      // stopped half way: prime() has already put the reel back at the spin's start
      if (!finished) return;
      animation.current = null;
      pos.current = REEL_HOME;
      put(REEL_HOME);
      mark(REEL_HOME);
      busy.current = false;
    });
  }, [mark, position, put, stop]);

  // spin each time the banner comes into view, after having been off screen for a while
  const checkVisibility = useRef<() => void>(() => {});
  useEffect(() => {
    if (!enabled) {
      checkVisibility.current = () => {};
      return;
    }
    const screenHeight = Dimensions.get('window').height;
    checkVisibility.current = () =>
      bannerRef.current?.measureInWindow((_x, y, _w, h) => {
        if (!h) return;
        const ratio = getVisibleRatio(y, h, screenHeight);
        if (ratio > 0) {
          offScreenPolls = 0;
        } else if (++offScreenPolls >= VISIBILITY_AWAY_POLLS && !isAway) {
          isAway = true;
          prime();
        }
        if (ratio >= VISIBILITY_SPIN_RATIO && isAway) {
          isAway = false;
          spin();
          onVisibleRef.current?.();
        }
      });
    checkVisibility.current();
    const interval = setInterval(() => checkVisibility.current(), VISIBILITY_POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [enabled, prime, spin]);

  // checks right away once the banner is laid out, so the spin starts as soon as it is on screen
  const onBannerLayout = useCallback(() => checkVisibility.current(), []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponderCapture: () => {
          onScrollLock?.(true);
          return false;
        },
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: () => {
          onScrollLock?.(true);
          if (busy.current) return;
          stop();
          normalise();
          drag.current = { start: pos.current, moved: false };
          // measure (pageY), not measureInWindow: the touch's y0 is a pageY, and on Android measureInWindow
          // leaves out the status bar (translucent in this app), which put taps one row too low
          windowRef.current?.measure((_x, _y, _w, _h, _pageX, pageY) => {
            windowTop.current = pageY;
          });
        },
        onPanResponderMove: (_e: GestureResponderEvent, gesture: PanResponderGestureState) => {
          if (busy.current) return;
          if (Math.abs(gesture.dy) > REEL_DRAG_THRESHOLD) drag.current.moved = true;
          if (!drag.current.moved) return;
          const raw = drag.current.start - gesture.dy / (REEL_ROW * scale);
          const next = keepInsideReel(raw);
          drag.current.start += next - raw;
          pos.current = next;
          put(magnetToRow(next));
          mark(next);
        },
        onPanResponderRelease: (_e: GestureResponderEvent, gesture: PanResponderGestureState) => {
          onScrollLock?.(false);
          if (busy.current) return;
          if (drag.current.moved) {
            snap();
            return;
          }
          const feelingIndex = feelingAtOffset(gesture.y0 - windowTop.current, scale, pos.current);
          // a feeling below comes to the middle; the one in the middle opens its landing page
          if (feelingIndex !== toFeelingIndex(Math.round(pos.current))) select(feelingIndex);
          else tap(feelingIndex);
        },
        onPanResponderTerminate: () => {
          onScrollLock?.(false);
          if (drag.current.moved && !busy.current) snap();
        },
      }),
    [mark, normalise, onScrollLock, put, scale, select, snap, stop, tap],
  );

  const translateY = useMemo(
    () => Animated.add(REEL_BASE * scale, Animated.multiply(position, -REEL_ROW * scale)),
    [position, scale],
  );

  return {
    bannerRef,
    onBannerLayout,
    windowRef,
    panHandlers: panResponder.panHandlers,
    translateY,
    selectedFeeling,
    tappedFeeling,
  };
};
