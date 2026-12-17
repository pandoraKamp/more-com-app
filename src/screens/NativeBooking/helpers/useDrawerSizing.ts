import { useCallback, useMemo, useRef, useState } from 'react';
import type { Animated } from 'react-native';

// Minimum usable drawer height (comfortably fits 2–3 section offer rows).
const MIN_DRAWER_H = 300;
// FloorplanView wrapper's vertical padding (top 12 + bottom 14). maxHeight is for
// the image only, so this is subtracted to keep image + padding within budget.
const FLOORPLAN_V_PADDING = 26;
// Gap kept between the floorplan and the drawer.
const FLOORPLAN_GAP = 24;
// SnapDrawer's drag strip above the sticky header.
const DRAWER_DRAG_ZONE = 24;
// Conservative lower bound for a section row (thumbnail 44 + 2x16 padding).
const MIN_ROW_H = 72;

type Params = {
  contentAreaHeight: number;
  headerHeight: number;
  floorplanRenderedHeight: number;
  drawerHeightAnim: Animated.Value;
  insetBottom: number;
  offerCount: number;
  /** A section is selected: the drawer shows its detail instead of the list. */
  isDetailMode: boolean;
  detailNaturalH?: number;
  isListCollapsed: boolean;
  listCollapsedH?: number;
};

/**
 * Layout maths shared by the floorplan and the drawer:
 * - how tall the floorplan may be,
 * - where the floorplan sits as the drawer moves,
 * - the drawer's resting height (from the section list's content size).
 */
export function useDrawerSizing({
  contentAreaHeight,
  headerHeight,
  floorplanRenderedHeight,
  drawerHeightAnim,
  insetBottom,
  offerCount,
  isDetailMode,
  detailNaturalH,
  isListCollapsed,
  listCollapsedH,
}: Params) {
  // ─── Floorplan ────────────────────────────────────────────────────────────
  const maxFloorplanHeight =
    contentAreaHeight > 0 && headerHeight > 0
      ? contentAreaHeight - headerHeight - MIN_DRAWER_H - FLOORPLAN_GAP - FLOORPLAN_V_PADDING
      : undefined;

  // Centred between the header and the drawer: y = (C - drawerH) / 2 + H / 2, with
  // C = contentArea - floorplanH - gap. When that space is too small it must not
  // slide up under the header (pills): clamp at y = H, reached once
  // drawerH > C - H. The drawer, drawn on top, then covers the floorplan's bottom.
  const floorplanTranslateY = useMemo(() => {
    const H = headerHeight;
    const C = contentAreaHeight - floorplanRenderedHeight - FLOORPLAN_GAP;
    const drawerHAtClamp = C - H;
    if (drawerHAtClamp <= 0) return H;
    return drawerHeightAnim.interpolate({
      inputRange: [0, drawerHAtClamp],
      outputRange: [(C + H) / 2, H],
      extrapolateLeft: 'extend',
      extrapolateRight: 'clamp',
    });
  }, [drawerHeightAnim, contentAreaHeight, floorplanRenderedHeight, headerHeight]);

  // ─── Drawer resting height (list mode) ────────────────────────────────────
  const [listNaturalH, setListNaturalH] = useState<number | undefined>(undefined);
  const [drawerHeaderH, setDrawerHeaderH] = useState<number | undefined>(undefined);

  // Bottom space inside the list so the last row clears the cart bar.
  const listFooterH = insetBottom + 90;

  const maxListH =
    floorplanRenderedHeight > 0 && headerHeight > 0
      ? contentAreaHeight - floorplanRenderedHeight - headerHeight - FLOORPLAN_GAP
      : undefined;

  // If even the shortest possible rows overflow the drawer, the resting height is
  // maxListH regardless of the exact content size — so skip measuring entirely.
  // FlatList's content size depends on its viewport, which depends on the drawer
  // height: measuring in that case would feed back into itself.
  const listOverflows = maxListH !== undefined && offerCount * MIN_ROW_H >= maxListH;

  // listNaturalH is the FlatList's content height, which already includes the footer.
  const listDrawerH = listOverflows
    ? maxListH
    : listNaturalH !== undefined && drawerHeaderH !== undefined
      ? listNaturalH + DRAWER_DRAG_ZONE + drawerHeaderH
      : undefined;

  // Short lists render every row in the first batch, so one stable measurement.
  const skipListMeasureRef = useRef(false);
  skipListMeasureRef.current = listOverflows || isListCollapsed;
  const handleListContentSize = useCallback((_w: number, h: number) => {
    if (skipListMeasureRef.current) return;
    setListNaturalH((prev) => (prev !== undefined && Math.abs(prev - h) < 2 ? prev : h));
  }, []);

  const handleDrawerHeaderLayout = useCallback((h: number) => setDrawerHeaderH(h), []);

  const drawerNaturalHeight = isDetailMode
    ? detailNaturalH
    : isListCollapsed
      ? listCollapsedH
      : maxListH !== undefined && listDrawerH !== undefined
        ? Math.min(listDrawerH, maxListH)
        : maxListH ?? listDrawerH;

  return {
    maxFloorplanHeight,
    floorplanTranslateY,
    drawerNaturalHeight,
    listFooterH,
    handleListContentSize,
    handleDrawerHeaderLayout,
  };
}
