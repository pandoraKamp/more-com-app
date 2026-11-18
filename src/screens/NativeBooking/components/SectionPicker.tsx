import React, { useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Animated as RNAnimated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';

import type { SeatOverview } from '../../../utils/tellerParser';
import { eligibleSectionCodes } from '../../../utils/tellerParser';
import type { Discount, EventAvailability, Floorplan, SectionOffer } from '../../../types/ticketing';
import { floorplanImageUrlFor } from '../helpers/floorplanHelper';
import { SectionPickerProvider, type BookingState, type EventData } from '../helpers/SectionPickerContext';
import type { BookingScreenLayout } from '../helpers/useBookingScreenLayout';
import { useSectionPickerState } from '../helpers/useSectionPickerState';
import { useDrawerSizing } from '../helpers/useDrawerSizing';
import { useFlyToBag } from '../helpers/useFlyToBag';
import { useResetZoomButton } from '../helpers/useResetZoomButton';
import { useDelayedFlag } from '../helpers/useDelayedFlag';

import SnapDrawer from './SnapDrawer';
import FloorplanView from './FloorplanView';
import SectionDetailView from './SectionDetailView';
import SectionOfferList from './SectionOfferList';
import DrawerHeader from './DrawerHeader';
import SectionsBackPill from './SectionsBackPill';
import FloorplanThumbnail from './FloorplanThumbnail';
import FloatAboveDrawer from './FloatAboveDrawer';
import ResetZoomButton from './ResetZoomButton';
import SectionPickerCart from './SectionPickerCart';

// Covers CartSheet's close animation (220ms): we stay above the header until then.
const CART_CLOSE_MS = 240;
const EMPTY_CODES = new Set<number>();

type Props = {
  availability: EventAvailability;
  floorplan: Floorplan | null;
  seatOverview: SeatOverview | null;
  imageSize: { width: number; height: number } | null;
  offers: SectionOffer[];
  floorplanOffers: SectionOffer[];
  hasTwoLevelFloorplan: boolean;
  selectedSeatIds: Set<number>;
  setSelectedSeatIds: React.Dispatch<React.SetStateAction<Set<number>>>;
  layout: BookingScreenLayout;
  sortByPrice: boolean;
  setSortByPrice: React.Dispatch<React.SetStateAction<boolean>>;
  onOfferTap: (offer: SectionOffer) => void;
  onSubmitOverview: () => void;
  onDiscountOverridesChange: (overrides: Record<number, Discount>) => void;
  reserving: boolean;
  initialSelectedOffer?: SectionOffer;
  onSelectedOfferChange?: (offer: SectionOffer | null) => void;
  /** When provided, overrides the back-pill press handler (label/icon still controlled by hasTwoLevelFloorplan) */
  onSectionsBack?: () => void;
};

/**
 * Floorplan (or seat grid) with a snapping drawer that lists sections or shows the
 * selected section's detail, plus the cart bar/sheet and floating controls.
 *
 * Owns the state; children read it through SectionPickerContext. What's passed as
 * props below is layout wiring between the drawer and its contents.
 */
const SectionPicker: React.FC<Props> = ({
  availability,
  floorplan,
  seatOverview,
  imageSize,
  offers,
  floorplanOffers,
  hasTwoLevelFloorplan,
  selectedSeatIds,
  setSelectedSeatIds,
  layout,
  sortByPrice,
  setSortByPrice,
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
  const { snapAnim, headerSnapAnim, contentAreaHeight, headerHeight } = layout;
  const [floorplanRenderedHeight, setFloorplanRenderedHeight] = useState(0);

  // ─── State ────────────────────────────────────────────────────────────────
  const state = useSectionPickerState({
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
  const { selectedOffer, isCartOpen, drawerHeightAnim } = state;

  const flyToBag = useFlyToBag();
  const resetZoom = useResetZoomButton();

  const eligibleCodes = useMemo(
    () => (floorplan ? eligibleSectionCodes(availability, floorplan.sections, 1) : EMPTY_CODES),
    [availability, floorplan],
  );

  const eventData = useMemo<EventData>(
    () => ({
      availability,
      currencySymbol: availability.currencySymbol ?? '€',
      floorplan,
      imageSize,
      floorplanImageUrl: floorplanImageUrlFor(availability),
      offers,
      floorplanOffers,
      seatOverview,
      eligibleCodes,
      hasTwoLevelFloorplan,
      reserving,
    }),
    [
      availability,
      floorplan,
      imageSize,
      offers,
      floorplanOffers,
      seatOverview,
      eligibleCodes,
      hasTwoLevelFloorplan,
      reserving,
    ],
  );

  const booking: BookingState = {
    ...state,
    selectedSeatIds,
    sortByPrice,
    toggleSort: () => setSortByPrice((v) => !v),
    onOfferTap,
    onSubmit: onSubmitOverview,
    flyToBag,
  };

  // ─── Layout ───────────────────────────────────────────────────────────────
  const {
    maxFloorplanHeight,
    floorplanTranslateY,
    drawerNaturalHeight,
    listFooterH,
    handleListContentSize,
    handleDrawerHeaderLayout,
  } = useDrawerSizing({
    contentAreaHeight,
    headerHeight,
    floorplanRenderedHeight,
    drawerHeightAnim,
    insetBottom: insets.bottom,
    offerCount: offers.length,
    isDetailMode: !!selectedOffer,
    detailNaturalH: state.detailNaturalH,
    isListCollapsed: state.isListCollapsed,
    listCollapsedH: state.collapsedListTargetH,
  });

  // zIndex only orders siblings. The screen header is our sibling (zIndex 10) while
  // the cart sheet lives inside us, so its backdrop can't cover the header unless
  // this whole component is lifted above it. Lifted while the cart is open, and
  // until its close animation has finished.
  const aboveHeader = useDelayedFlag(isCartOpen, { offDelayMs: CART_CLOSE_MS });

  // The section list is the drawer's scroller and reports its offset here.
  const listScrollYRef = useRef(0);

  // Once shown, the section list stays mounted (invisible) behind a selected
  // section's detail: rebuilding its rows and thumbnails on "Sections" was slow on
  // Android. Not mounted up front when the screen opens on a section (TwoLevelSeatScreen).
  const listMountedRef = useRef(!selectedOffer);
  if (!selectedOffer) listMountedRef.current = true;
  const listMounted = listMountedRef.current;

  // In a two-level venue, once a section is chosen the floorplan gives way to its seat grid.
  const seatsOnly = hasTwoLevelFloorplan && !!selectedOffer;
  const backToMap = !!onSectionsBack || hasTwoLevelFloorplan;

  return (
    <SectionPickerProvider eventData={eventData} booking={booking}>
      <View
        ref={flyToBag.rootRef}
        collapsable={false}
        style={[styles.root, aboveHeader && styles.rootAboveHeader]}
        onLayout={flyToBag.measureRoot}
      >
        {/* Floorplan / seat grid — behind everything, moves with the drawer */}
        <View style={styles.floorplanLayer}>
          <RNAnimated.View style={[styles.floorplanTrack, { transform: [{ translateY: floorplanTranslateY }] }]}>
            <FloorplanView
              seatsOnly={seatsOnly}
              onLayout={setFloorplanRenderedHeight}
              maxHeight={maxFloorplanHeight}
              onZoomChange={resetZoom.handleZoomChange}
            />
          </RNAnimated.View>
        </View>

        {/* Drawer: section list, or the selected section's detail */}
        <SnapDrawer
          ref={state.snapDrawerRef}
          snapAnim={snapAnim}
          nativeSnapAnim={headerSnapAnim}
          contentAreaHeight={contentAreaHeight}
          floorplanRenderedHeight={floorplanRenderedHeight}
          headerHeight={headerHeight}
          insetBottom={insets.bottom}
          naturalHeight={drawerNaturalHeight}
          // Section detail can't snap to the top, but can still swipe-collapse/expand.
          locked={!!selectedOffer}
          collapsed={selectedOffer ? state.isDetailCollapsed : state.isListCollapsed}
          collapsedHeight={selectedOffer ? state.collapsedDetailTargetH : state.collapsedListTargetH}
          // The collapsed list row needs a "from" price; without one there's nothing to collapse to.
          onCollapseGesture={selectedOffer || state.minPrice != null ? state.handleSwipeCollapse : undefined}
          onExpandGesture={state.handleSwipeExpand}
          heightAnim={drawerHeightAnim}
          onRestingChange={resetZoom.handleDrawerResting}
          // Always a plain container: the section list is its own (virtualized)
          // scroller, and the detail view is exactly as tall as the drawer. A
          // ScrollView in one mode only would remount everything on each switch.
          scrollable={false}
          externalScrollYRef={listScrollYRef}
          stickyContent={
            <View onLayout={(e) => handleDrawerHeaderLayout(e.nativeEvent.layout.height)}>
              <DrawerHeader />
            </View>
          }
        >
          {listMounted ? (
            <View
              style={[styles.listLayer, selectedOffer && styles.hidden]}
              pointerEvents={selectedOffer ? 'none' : 'auto'}
            >
              <SectionOfferList
                onContentSizeChange={handleListContentSize}
                scrollYRef={listScrollYRef}
                footerHeight={listFooterH}
              />
            </View>
          ) : null}
          {selectedOffer ? <SectionDetailView /> : null}
        </SnapDrawer>

        {/* Floating "Sections" / "Map" back pill */}
        {selectedOffer ? (
          <SectionsBackPill
            detailNaturalH={state.detailNaturalH}
            onPress={onSectionsBack ?? state.handleBackToSections}
            label={backToMap ? t('Map') : undefined}
            iconName={backToMap ? 'map' : undefined}
          />
        ) : null}

        {/* Floating controls above the drawer. Hidden while the cart is open: the
            drawer collapses to 0 then, dropping them into the cart bar — an area the
            cart sheet doesn't cover. */}
        {resetZoom.isGridZoomed && !isCartOpen ? (
          <ResetZoomButton
            drawerHeight={drawerHeightAnim}
            visible={resetZoom.visible}
            opacity={resetZoom.opacity}
            onPress={resetZoom.resetZoom}
          />
        ) : null}
        {seatsOnly && selectedOffer && floorplan && imageSize && !isCartOpen ? (
          <FloatAboveDrawer drawerHeight={drawerHeightAnim} side="right">
            <FloorplanThumbnail
              floorplan={floorplan}
              imageUrl={floorplan.imageUrl}
              imageSize={imageSize}
              selectedSectionCode={selectedOffer.section.sectionCode}
              offers={floorplanOffers}
            />
          </FloatAboveDrawer>
        ) : null}

        <SectionPickerCart />
      </View>
    </SectionPickerProvider>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  // Above NativeBookingHeader (zIndex 10) so the cart sheet's backdrop covers it.
  rootAboveHeader: { zIndex: 20 },
  floorplanLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'visible' },
  // Moves with the drawer (see useDrawerSizing.floorplanTranslateY).
  floorplanTrack: { overflow: 'visible' },
  listLayer: { ...StyleSheet.absoluteFillObject },
  // Kept laid out and mounted (unlike display: 'none'), just not drawn or touchable.
  hidden: { opacity: 0 },
});

export default SectionPicker;
