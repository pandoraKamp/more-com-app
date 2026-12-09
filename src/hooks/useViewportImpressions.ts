import { useCallback, useRef } from 'react';
import { View, useWindowDimensions } from 'react-native';

import { logBannerView } from '../helpers/analyticsHelper';

type Options = {
  sectionName: string;
  // Only count while the screen is focused
  enabled: boolean;
  // Height covered at the bottom of the window (e.g. the tab bar)
  bottomInset?: number;
};

const MIN_VISIBLE_RATIO = 0.5;

/**
 * banner_view for items laid out outside a virtualized list (e.g. a grid in a list footer), where
 * onViewableItemsChanged isn't available. Call checkVisibility when scrolling stops, on layout and on focus;
 * each item is logged once (per mount, like the Home carousels) when at least half of it is on screen.
 */
const useViewportImpressions = ({ sectionName, enabled, bottomInset = 0 }: Options) => {
  const { height: windowHeight } = useWindowDimensions();
  const itemsRef = useRef<Map<string, { node: View | null; name: string; position: number }>>(new Map());
  const loggedRef = useRef<Set<string>>(new Set());

  const registerItem = useCallback(
    (key: string, name: string, position: number) => (node: View | null) => {
      itemsRef.current.set(key, { node, name, position });
    },
    [],
  );

  const checkVisibility = useCallback(() => {
    if (!enabled) return;
    const viewportBottom = windowHeight - bottomInset;
    itemsRef.current.forEach(({ node, name, position }, key) => {
      if (!node || loggedRef.current.has(key)) return;
      node.measureInWindow((_x, y, _width, height) => {
        if (!height || loggedRef.current.has(key)) return;
        const visibleHeight = Math.min(y + height, viewportBottom) - Math.max(y, 0);
        if (visibleHeight >= height * MIN_VISIBLE_RATIO) {
          loggedRef.current.add(key);
          logBannerView(name, sectionName, position);
        }
      });
    });
  }, [enabled, windowHeight, bottomInset, sectionName]);

  return { registerItem, checkVisibility };
};

export default useViewportImpressions;
