import { useCallback, useRef, useState } from 'react';
import { Animated } from 'react-native';

/**
 * State for the floating "reset zoom" button: whether the seat grid is zoomed,
 * how to reset it, and a fade that hides the button while the drawer grows
 * (it's shown again once the drawer is back at its resting height).
 */
export function useResetZoomButton() {
  const [isGridZoomed, setIsGridZoomed] = useState(false);
  const resetZoomRef = useRef<(() => void) | null>(null);

  // Passed to SeatGrid/FloorplanView as onZoomChange.
  const handleZoomChange = useCallback((zoomed: boolean, reset: () => void) => {
    setIsGridZoomed(zoomed);
    resetZoomRef.current = reset;
  }, []);
  const resetZoom = useCallback(() => resetZoomRef.current?.(), []);

  const [visible, setVisible] = useState(true);
  const opacity = useRef(new Animated.Value(1)).current;

  // Passed to SnapDrawer as onRestingChange.
  const handleDrawerResting = useCallback(
    (atRest: boolean) => {
      setVisible(atRest);
      Animated.timing(opacity, {
        toValue: atRest ? 1 : 0,
        duration: atRest ? 180 : 100,
        useNativeDriver: true,
      }).start();
    },
    [opacity],
  );

  return { isGridZoomed, handleZoomChange, resetZoom, visible, opacity, handleDrawerResting };
}
