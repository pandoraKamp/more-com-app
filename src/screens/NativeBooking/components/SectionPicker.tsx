import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { View, FlatList, StyleSheet, Animated as RNAnimated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';

import type { SeatOverview } from '../../../utils/tellerParser';
import { useSectionPickerState } from '../helpers/useSectionPickerState';

import SnapDrawer from './SnapDrawer';
import FloorplanView from './FloorplanView';
import CartBottomSheet from './CartBottomSheet';
import CartSheet from './CartSheet';
import SectionOfferRow from './SectionOfferRow';
import SectionDetailView from './SectionDetailView';
import DrawerHeader from './DrawerHeader';
import SectionsBackPill from './SectionsBackPill';
import FloorplanThumbnail from './FloorplanThumbnail';
import FlyingSeatDot, { type SeatFlight } from './FlyingSeatDot';
import { IconButton } from '@components/buttons';

import type { EventAvailability, Floorplan, SectionOffer } from '../../../types/ticketing';
import { Theme } from '@theme';

// Must cover SnapDrawer.animateTo's duration (150ms).
const DETAIL_COLLAPSE_MS = 170;
// Must cover CartSheet's close animation (220ms).
const CART_CLOSE_MS = 240;
// Size of the dot flown from the "Select seats" button (px per seat-SVG unit).
const SELECT_SEATS_DOT_UNIT = 1.5;

type Props = {
  availability: EventAvailability;
  floorplan: Floorplan | null;
  seatOverview: SeatOverview | null;
  imageSize: { width: number; height: number } | null;
  floorplanImageUrl: string | null;
  offers: SectionOffer[];
  floorplanOffers: SectionOffer[];
  eligibleCodes: Set<number>;
  selectedSeatIds: Set<number>;
  setSelectedSeatIds: React.Dispatch<React.SetStateAction<Set<number>>>;
  snapAnim: RNAnimated.Value;
  /** Native-driven twin of snapAnim for the header (see SnapDrawer.nativeSnapAnim). */
  headerSnapAnim?: RNAnimated.Value;
  contentAreaHeight: number;
  floorplanRenderedHeight: number;
  onFloorplanLayout: (h: number) => void;
  headerHeight: number;
  sortByPrice: boolean;
  setSortByPrice: React.Dispatch<React.SetStateAction<boolean>>;
  hasTwoLevelFloorplan: boolean;
  onOfferTap: (offer: SectionOffer) => void;
  onSubmitOverview: () => void;
  onDiscountOverridesChange: (overrides: Record<number, import('../../../types/ticketing').Discount>) => void;
  reserving: boolean;
  initialSelectedOffer?: SectionOffer;
  onSelectedOfferChange?: (offer: SectionOffer | null) => void;
  /** When provided, overrides the back-pill press handler (label/icon still controlled by hasTwoLevelFloorplan) */
  onSectionsBack?: () => void;
};

const SectionPicker: React.FC<Props> = ({
  availability,
  floorplan,
  seatOverview,
  imageSize,
  floorplanImageUrl,
  offers,
  floorplanOffers,
  eligibleCodes,
  selectedSeatIds,
  setSelectedSeatIds,
  snapAnim,
  headerSnapAnim,
  contentAreaHeight,
  floorplanRenderedHeight,
  onFloorplanLayout,
  headerHeight,
  sortByPrice,
  setSortByPrice,
  hasTwoLevelFloorplan,
  onOfferTap,
  onSubmitOverview,
  onDiscountOverridesChange,
  reserving,
  initialSelectedOffer,
  onSelectedOfferChange,
  onSectionsBack,
}) => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const currencySymbol = availability.currencySymbol ?? '€';

  const {
    isCartOpen,
    selectedOffer,
    detailNaturalH,
    setDetailNaturalH,
    handleCollapsedDetailLayout,
    collapsedDetailTargetH,
    collapsedListTargetH,
    handleSwipeCollapse,
    handleSwipeExpand,
    listCollapsedH,
    setListCollapsedH,
    quantity,
    setQuantity,
    isDetailCollapsed,
    isListCollapsed,
    drawerHeightAnim,
    snapDrawerRef,
    cartSheetH,
    minPrice,
    maxQty,
    selectedZoneSeats,
    totalPrice,
    cartSeats,
    onSeatToggle,
    handleSelectSeats,
    handleClearZoneSeats,
    handleRemoveSeat,
    handleDeleteAll,
    handleExpandList,
    handleExpandDetail,
    handleOpenCart,
    handleCloseCart,
    handleSelectOffer,
    handleBackToSections,
    discountOverrides,
    handleDiscountChange,
  } = useSectionPickerState({
    availability,
    offers,
    floorplanOffers,
    seatOverview,
    selectedSeatIds,
    setSelectedSeatIds,
    insetBottom: insets.bottom,
    onDiscountOverridesChange,
    initialSelectedOffer,
    onSelectedOfferChange,
  });

  // Let SectionPickerScreen call handleSelectOffer directly (for 2-level inline section tap)

  // Floating controls sit 16px above the drawer. Moved with a transform rather than
  // `bottom`, so following the drawer doesn't trigger a layout pass every frame.
  const liftAboveDrawer = useMemo(() => RNAnimated.multiply(drawerHeightAnim, -1), [drawerHeightAnim]);

  const [isGridZoomed, setIsGridZoomed] = useState(false);

  // ─── Seat -> bag flight ─────────────────────────────────────────────────────
  // SeatGrid and the cart bar report window coordinates; the overlay is positioned
  // relative to this component's root, so subtract the root's window offset.
  const rootRef = useRef<View>(null);
  const rootOffsetRef = useRef<{ x: number; y: number } | null>(null);
  const bagCentreRef = useRef<{ x: number; y: number } | null>(null);
  const flightIdRef = useRef(0);
  const [flights, setFlights] = useState<SeatFlight[]>([]);
  const [bagPulseKey, setBagPulseKey] = useState(0);

  const measureRoot = useCallback(() => {
    rootRef.current?.measureInWindow((x, y) => {
      rootOffsetRef.current = { x, y };
    });
  }, []);
  const handleBagLayout = useCallback((centre: { x: number; y: number }) => {
    bagCentreRef.current = centre;
  }, []);
  // `p` is in window coordinates; `unit` is screen px per seat-SVG unit.
  const launchFlight = useCallback(
    (p: { x: number; y: number; unit: number; color: string }) => {
      const root = rootOffsetRef.current;
      const bag = bagCentreRef.current;
      if (!root || !bag) return;
      flightIdRef.current += 1;
      const flight: SeatFlight = {
        id: flightIdRef.current,
        fromX: p.x - root.x,
        fromY: p.y - root.y,
        toX: bag.x - root.x,
        toY: bag.y - root.y,
        unit: p.unit,
        color: p.color,
      };
      setFlights((prev) => [...prev, flight]);
    },
    [],
  );
  const handleSeatAdded = launchFlight;

  // "Select seats": one dot in the section's colour flies from the button to the
  // bag — only if the auto-selection actually added seats. There's no seat grid to
  // take a size from, so it uses a fixed unit close to a typical on-screen seat.
  const handleSelectSeatsPress = (origin: { x: number; y: number } | null) => {
    const added = handleSelectSeats();
    if (added > 0 && origin && selectedOffer) {
      launchFlight({ ...origin, unit: SELECT_SEATS_DOT_UNIT, color: selectedOffer.zone.colorHex });
    }
  };
  // Removing a seat has no flight, so the bag pulses right away.
  const handleSeatRemoved = useCallback(() => setBagPulseKey((k) => k + 1), []);
  // Landing: drop the dot and pulse the bag.
  const handleFlightArrive = useCallback((id: number) => {
    setFlights((prev) => prev.filter((f) => f.id !== id));
    setBagPulseKey((k) => k + 1);
  }, []);

  // Reset-zoom button: hidden while the drawer grows, shown again once it's back at
  // its resting height. Opacity runs on the native driver on an inner view (the
  // outer view's position follows the JS-driven drawer height, and the two drivers
  // can't share one view).
  const [resetBtnVisible, setResetBtnVisible] = useState(true);
  const resetBtnOpacity = useRef(new RNAnimated.Value(1)).current;
  const handleDrawerResting = useCallback(
    (atRest: boolean) => {
      setResetBtnVisible(atRest);
      RNAnimated.timing(resetBtnOpacity, {
        toValue: atRest ? 1 : 0,
        duration: atRest ? 180 : 100,
        useNativeDriver: true,
      }).start();
    },
    [resetBtnOpacity],
  );
  const resetGridZoomRef = useRef<(() => void) | null>(null);
  const handleZoomChange = useRef((zoomed: boolean, reset: () => void) => {
    setIsGridZoomed(zoomed);
    resetGridZoomRef.current = reset;
  }).current;

// Minimum usable drawer height (comfortably fits 2–3 section offer rows).
  const MIN_DRAWER_H = 300;
  // maxHeight passed to FloorplanView is for the image only — subtract the
  // wrapper's vertical padding (top 12 + bottom 14 = 26) so the total rendered
  // height (image + padding) doesn't exceed what leaves MIN_DRAWER_H for the drawer.
  const FLOORPLAN_V_PADDING = 26;
  const maxFloorplanHeight =
    contentAreaHeight > 0 && headerHeight > 0
      ? contentAreaHeight - headerHeight - MIN_DRAWER_H - 24 - FLOORPLAN_V_PADDING
      : undefined;

  // zoneId -> "less than half the seats left". One pass over seats for the whole
  // list; previously each row filtered the entire seat array on every render.
  const limitedZones = useMemo(() => {
    const set = new Set<number>();
    if (!seatOverview) return set;
    const total = new Map<number, number>();
    const free = new Map<number, number>();
    for (const s of seatOverview.seats) {
      if (s.status === 'na') continue;
      total.set(s.zoneId, (total.get(s.zoneId) ?? 0) + 1);
      if (s.status === 'available') free.set(s.zoneId, (free.get(s.zoneId) ?? 0) + 1);
    }
    for (const [zoneId, n] of total) {
      if (n > 0 && ((free.get(zoneId) ?? 0) / n) * 100 < 50) set.add(zoneId);
    }
    return set;
  }, [seatOverview]);

  // Stable identity so React.memo on SectionOfferRow holds; the ref keeps the
  // logic fresh without re-creating the callback on every render.
  const rowPressRef = useRef<(o: SectionOffer) => void>(() => {});
  rowPressRef.current = (o: SectionOffer) => {
    if (floorplan || !o.zoneSection.hasNumberedSeats) onOfferTap(o);
    else handleSelectOffer(o);
  };
  const handleRowPress = useCallback((o: SectionOffer) => rowPressRef.current(o), []);

  // ─── Detail collapse on seat tap ─────────────────────────────────────────
  // The detail view stays mounted and keeps its own title, so the title never
  // re-lays out. Its body stays visible while the drawer shrinks over it, and it
  // switches to the compact collapsed rendering only once the collapse animation
  // (150ms, SnapDrawer.animateTo) is done — by then only the title row is visible.
  const [collapseAnimDone, setCollapseAnimDone] = useState(isDetailCollapsed);
  useEffect(() => {
    if (!isDetailCollapsed) {
      setCollapseAnimDone(false);
      return;
    }
    const id = setTimeout(() => setCollapseAnimDone(true), DETAIL_COLLAPSE_MS);
    return () => clearTimeout(id);
  }, [isDetailCollapsed]);
  // Expanding is immediate: the body mounts and the drawer grows to reveal it.
  const showCollapsedDetail = isDetailCollapsed && collapseAnimDone;

  const handleDetailLayout = (h: number) => {
    if (showCollapsedDetail) handleCollapsedDetailLayout(h);
    // While collapsing, the still-expanded body may re-layout (e.g. the stepper turns
    // into the "Selected seats" summary). Ignore it, or the drawer would grow back.
    else if (!isDetailCollapsed) setDetailNaturalH(h);
  };

  const allOffersForSection = selectedOffer
    ? floorplanOffers.filter((o) => o.section.sectionCode === selectedOffer.section.sectionCode)
    : [];


  const [listNaturalH, setListNaturalH] = useState<number | undefined>(undefined);
  const [drawerHeaderH, setDrawerHeaderH] = useState<number | undefined>(undefined);

  // SnapDrawer overhead: 24px drag-zone + DrawerHeader + (insets.bottom + 90) bottom spacer
  const DRAWER_DRAG_ZONE = 24;
  const DRAWER_BOTTOM_SPACER = insets.bottom + 90;
  const maxListH =
    floorplanRenderedHeight > 0 && headerHeight > 0
      ? contentAreaHeight - floorplanRenderedHeight - headerHeight - 24
      : undefined;

  // Conservative lower bound for a row (thumbnail 44 + 2x16 padding).
  const MIN_ROW_H = 72;
  // If even the shortest possible rows overflow the drawer, the resting height is
  // maxListH regardless of the exact content size — so skip measuring entirely.
  // That matters because FlatList's content size depends on the viewport, which
  // depends on the drawer height: measuring here would feed back into itself.
  const listOverflows = maxListH !== undefined && offers.length * MIN_ROW_H >= maxListH;

  // listNaturalH is the FlatList's content height, which already includes the
  // bottom spacer rendered as ListFooterComponent.
  const listDrawerH = listOverflows
    ? maxListH
    : listNaturalH !== undefined && drawerHeaderH !== undefined
      ? listNaturalH + DRAWER_DRAG_ZONE + drawerHeaderH
      : undefined;

  // Short lists render every row in the first batch, so one stable measurement.
  const skipListMeasureRef = useRef(false);
  skipListMeasureRef.current = listOverflows || isListCollapsed;
  // The list is the drawer's scroller, so it reports its offset back to SnapDrawer.
  const listScrollYRef = useRef(0);

  const handleListContentSize = useCallback((_w: number, h: number) => {
    if (skipListMeasureRef.current) return;
    setListNaturalH((prev) => (prev !== undefined && Math.abs(prev - h) < 2 ? prev : h));
  }, []);

  const drawerNaturalHeight = selectedOffer
    ? detailNaturalH
    : isListCollapsed
    ? listCollapsedH
    : maxListH !== undefined && listDrawerH !== undefined
    ? Math.min(listDrawerH, maxListH)
    : maxListH ?? listDrawerH;


  return (
    <View ref={rootRef} collapsable={false} style={styles.root} onLayout={measureRoot}>
      {/* Floorplan — full screen, behind everything */}
      <View style={styles.floorplanClip}>
        <RNAnimated.View
          style={{
            overflow: 'visible',
            transform: [
              {
                translateY: RNAnimated.add(
                  RNAnimated.divide(
                    RNAnimated.subtract(contentAreaHeight - floorplanRenderedHeight - 24, drawerHeightAnim),
                    2,
                  ),
                  headerHeight / 2,
                ),
              },
            ],
          }}
        >
          <FloorplanView
            floorplan={hasTwoLevelFloorplan && selectedOffer ? null : floorplan}
            seatOverview={seatOverview}
            availability={availability}
            imageSize={hasTwoLevelFloorplan && selectedOffer ? null : imageSize}
            floorplanImageUrl={hasTwoLevelFloorplan && selectedOffer ? null : floorplanImageUrl}
            offers={floorplanOffers}
            eligibleCodes={eligibleCodes}
            selectedSeatIds={selectedSeatIds}
            onSeatToggle={onSeatToggle}
            onSeatAdded={handleSeatAdded}
            onSeatRemoved={handleSeatRemoved}
            onSectionPress={onOfferTap}
            selectedZoneId={selectedOffer?.zone.id ?? null}
            onLayout={onFloorplanLayout}
            maxHeight={maxFloorplanHeight}
            onZoomChange={handleZoomChange}
          />
        </RNAnimated.View>
      </View>

      {/* Drawer */}
      <SnapDrawer
        ref={snapDrawerRef}
        snapAnim={snapAnim}
        nativeSnapAnim={headerSnapAnim}
        contentAreaHeight={contentAreaHeight}
        floorplanRenderedHeight={floorplanRenderedHeight}
        headerHeight={headerHeight}
        insetBottom={insets.bottom}
        naturalHeight={drawerNaturalHeight}
        // Section detail can't snap to the top, but can still swipe-collapse/expand.
        locked={!!selectedOffer}
        collapsed={selectedOffer ? isDetailCollapsed : isListCollapsed}
        collapsedHeight={selectedOffer ? collapsedDetailTargetH : collapsedListTargetH}
        // The collapsed list row needs a "from" price to show; without one there's
        // nothing to collapse to.
        onCollapseGesture={selectedOffer || minPrice != null ? handleSwipeCollapse : undefined}
        onExpandGesture={handleSwipeExpand}
        heightAnim={drawerHeightAnim}
        onRestingChange={handleDrawerResting}
        scrollResetKey={selectedOffer?.zone.id ?? 'list'}
        scrollable={!!selectedOffer}
        externalScrollYRef={listScrollYRef}
        stickyContent={
          <View onLayout={(e) => setDrawerHeaderH(e.nativeEvent.layout.height)}>
            <DrawerHeader
              selectedOffer={selectedOffer}
              isListCollapsed={isListCollapsed}
              sortByPrice={sortByPrice}
              minPrice={minPrice}
              currencySymbol={currencySymbol}
              onToggleSort={() => setSortByPrice((v) => !v)}
              onExpandList={handleExpandList}
              onListCollapsedLayout={() => setListCollapsedH(60 + cartSheetH)}
            />
          </View>
        }
      >
        {selectedOffer ? (
          <SectionDetailView
            offer={selectedOffer}
            quantity={quantity}
            maxQty={maxQty}
            cartSheetH={cartSheetH}
            reserving={reserving}
            selectedZoneSeats={selectedZoneSeats}
            collapsed={showCollapsedDetail}
            onExpand={handleExpandDetail}
            onQuantityChange={setQuantity}
            onSelectSeats={handleSelectSeatsPress}
            onClearZoneSeats={handleClearZoneSeats}
            onLayout={handleDetailLayout}
            allOffersForSection={allOffersForSection}
            onChangePricezone={handleSelectOffer}
            hasTwoLevelFloorplan={hasTwoLevelFloorplan}
          />
        ) : (
          <FlatList
            data={offers}
            keyExtractor={(o) => o.key}
            renderItem={({ item }) => (
              <SectionOfferRow
                offer={item}
                hasTwoLevelFloorplan={hasTwoLevelFloorplan}
                currencySymbol={currencySymbol}
                reserving={reserving}
                floorplan={floorplan}
                seatOverview={seatOverview}
                imageSize={imageSize}
                floorplanImageUrl={floorplanImageUrl}
                isLimitedTickets={limitedZones.has(item.zone.id)}
                onPress={handleRowPress}
              />
            )}
            // Rows vary in height (badges), so no getItemLayout — the drawer's
            // resting height tracks the real content size instead.
            onContentSizeChange={handleListContentSize}
            scrollEventThrottle={16}
            onScroll={(e) => { listScrollYRef.current = e.nativeEvent.contentOffset.y; }}
            ListFooterComponent={<View style={{ height: DRAWER_BOTTOM_SPACER }} />}
            style={styles.list}
            bounces={false}
            showsVerticalScrollIndicator={false}
            initialNumToRender={8}
            maxToRenderPerBatch={8}
            windowSize={7}
          />
        )}
      </SnapDrawer>

      {/* Floating "Sections" / "Map" back pill */}
      {selectedOffer ? (
        <SectionsBackPill
          detailNaturalH={detailNaturalH}
          onPress={onSectionsBack ?? handleBackToSections}
          label={onSectionsBack ?? hasTwoLevelFloorplan ? t('Map') : undefined}
          iconName={onSectionsBack ?? hasTwoLevelFloorplan ? 'map' : undefined}
        />
      ) : null}

      {/* Reset zoom button — floats above CartBottomSheet when grid is zoomed */}
      {isGridZoomed ? (
        <RNAnimated.View
          style={[styles.resetZoomBtnSlot, { transform: [{ translateY: liftAboveDrawer }] }]}
          pointerEvents={resetBtnVisible ? 'box-none' : 'none'}
        >
          <RNAnimated.View style={[styles.resetZoomBtn, { opacity: resetBtnOpacity }]}>
            <IconButton name="reset" color={Theme.colors.darkBlue[900]} size={24} onPress={() => resetGridZoomRef.current?.()} />
          </RNAnimated.View>
        </RNAnimated.View>
      ) : null}

      {/* Mini-map thumbnail — 2-level only, shown once a section is chosen */}
      {hasTwoLevelFloorplan && selectedOffer && floorplan && imageSize && !isCartOpen ? (
        <RNAnimated.View style={[styles.thumbnailWrap, { transform: [{ translateY: liftAboveDrawer }] }]}>
          <FloorplanThumbnail
            floorplan={floorplan}
            imageUrl={floorplan.imageUrl}
            imageSize={imageSize}
            selectedSectionCode={selectedOffer.section.sectionCode}
            offers={floorplanOffers}
          />
        </RNAnimated.View>
      ) : null}

      {/* Cart bottom bar */}
      {seatOverview || floorplan ? (
        <View style={styles.cartSheetWrap} pointerEvents="box-none">
          <CartBottomSheet
            totalQty={selectedSeatIds.size}
            totalPrice={totalPrice}
            currencySymbol={currencySymbol}
            onSubmit={onSubmitOverview}
            reserving={reserving}
            disabled={reserving || selectedSeatIds.size === 0}
            insetBottom={insets.bottom}
            onPress={selectedSeatIds.size > 0 ? handleOpenCart : undefined}
            pulseKey={bagPulseKey}
            onBagLayout={handleBagLayout}
          />
        </View>
      ) : null}

      {/* Seats flying into the bag — above the cart bar, never intercepts touches */}
      {flights.length > 0 ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {flights.map((f) => (
            <FlyingSeatDot key={f.id} flight={f} onArrive={handleFlightArrive} />
          ))}
        </View>
      ) : null}

      {/* Cart sheet */}
      <CartSheet
        visible={isCartOpen}
        cartSheetH={cartSheetH}
        seats={cartSeats}
        offers={floorplanOffers}
        currencySymbol={currencySymbol}
        onClose={handleCloseCart}
        onRemoveSeat={handleRemoveSeat}
        onDeleteAll={handleDeleteAll}
        discountOverrides={discountOverrides}
        onDiscountChange={handleDiscountChange}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  list: { flex: 1 },
  cartSheetWrap: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  floorplanClip: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'visible' },
  thumbnailWrap: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    zIndex: 10,
  },
  // Positions the button above the drawer (transform follows the drawer height).
  resetZoomBtnSlot: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    zIndex: 20,
  },
  resetZoomBtn: {
    backgroundColor: Theme.colors.white,
    borderRadius: 24,
    padding: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
});

export default SectionPicker;
