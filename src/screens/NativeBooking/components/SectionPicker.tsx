import React, { useState, useRef } from 'react';
import { View, StyleSheet, Animated as RNAnimated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
import { IconButton } from '@components/buttons';

import type { EventAvailability, Floorplan, SectionOffer } from '../../../types/ticketing';
import { Theme } from '@theme';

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
}) => {
  const insets = useSafeAreaInsets();
  const currencySymbol = availability.currencySymbol ?? '€';

  const {
    isCartOpen,
    selectedOffer,
    detailNaturalH,
    setDetailNaturalH,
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
    seatOverview,
    selectedSeatIds,
    setSelectedSeatIds,
    insetBottom: insets.bottom,
    onDiscountOverridesChange,
  });

  const [isGridZoomed, setIsGridZoomed] = useState(false);
  const resetGridZoomRef = useRef<(() => void) | null>(null);
  const handleZoomChange = useRef((zoomed: boolean, reset: () => void) => {
    setIsGridZoomed(zoomed);
    resetGridZoomRef.current = reset;
  }).current;

      ? contentAreaHeight - floorplanRenderedHeight - headerHeight - 24
      : undefined;

  return (
    <View style={styles.root}>
      {/* Floorplan — full screen, behind everything */}
      <View style={styles.floorplanClip}>
        <RNAnimated.View
          style={{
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
            floorplan={floorplan}
            seatOverview={seatOverview}
            availability={availability}
            imageSize={imageSize}
            floorplanImageUrl={floorplanImageUrl}
            offers={floorplanOffers}
            eligibleCodes={eligibleCodes}
            selectedSeatIds={selectedSeatIds}
            onSeatToggle={onSeatToggle}
            onSectionPress={onOfferTap}
            selectedZoneId={selectedOffer?.zone.id ?? null}
            onLayout={onFloorplanLayout}
            onZoomChange={handleZoomChange}
          />
        </RNAnimated.View>
      </View>

      {/* Drawer */}
      <SnapDrawer
        ref={snapDrawerRef}
        snapAnim={snapAnim}
        contentAreaHeight={contentAreaHeight}
        floorplanRenderedHeight={floorplanRenderedHeight}
        headerHeight={headerHeight}
        insetBottom={insets.bottom}
        naturalHeight={drawerNaturalHeight}
        locked={!!selectedOffer}
        heightAnim={drawerHeightAnim}
        scrollResetKey={selectedOffer?.zone.id ?? 'list'}
        stickyContent={
          <DrawerHeader
            selectedOffer={selectedOffer}
            isDetailCollapsed={isDetailCollapsed}
            isListCollapsed={isListCollapsed}
            sortByPrice={sortByPrice}
            minPrice={minPrice}
            currencySymbol={currencySymbol}
            cartSheetH={cartSheetH}
            onToggleSort={() => setSortByPrice((v) => !v)}
            onExpandList={handleExpandList}
            onExpandDetail={handleExpandDetail}
            onDetailLayout={(h) => setDetailNaturalH(h)}
            onListCollapsedLayout={() => setListCollapsedH(60 + cartSheetH)}
          />
        }
      >
        {selectedOffer ? (
          isDetailCollapsed ? null : (
            <SectionDetailView
              offer={selectedOffer}
              quantity={quantity}
              maxQty={maxQty}
              cartSheetH={cartSheetH}
              reserving={reserving}
              selectedZoneSeats={selectedZoneSeats}
              collapsed={isDetailCollapsed}
              onExpand={() => setQuantity(quantity)}
              onQuantityChange={setQuantity}
              onSelectSeats={handleSelectSeats}
              onClearZoneSeats={handleClearZoneSeats}
              onLayout={(h) => setDetailNaturalH(h)}
            />
          )
        ) : (
          offers.map((offer) => (
            <SectionOfferRow
              key={offer.key}
              offer={offer}
              hasTwoLevelFloorplan={hasTwoLevelFloorplan}
              currencySymbol={currencySymbol}
              reserving={reserving}
              floorplan={floorplan}
              seatOverview={seatOverview}
              imageSize={imageSize}
              floorplanImageUrl={floorplanImageUrl}
              onPress={() => handleSelectOffer(offer)}
            />
          ))
        )}
      </SnapDrawer>

      {/* Floating "Sections" back pill */}
      {selectedOffer ? <SectionsBackPill detailNaturalH={detailNaturalH} onPress={handleBackToSections} /> : null}

      {/* Reset zoom button — floats above CartBottomSheet when grid is zoomed */}
      {isGridZoomed ? (
        <RNAnimated.View style={[styles.resetZoomBtn, { bottom: RNAnimated.add(drawerHeightAnim, 16) }]}>
          <IconButton name="reset" color={Theme.colors.darkBlue[900]} size={24} onPress={() => resetGridZoomRef.current?.()} />
        </RNAnimated.View>
      ) : null}

      {/* Cart bottom bar */}
      {seatOverview ? (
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
          />
        </View>
      ) : null}

      {/* Cart sheet */}
      <CartSheet
        visible={isCartOpen}
        cartSheetH={cartSheetH}
        seats={cartSeats}
        offers={offers}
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
  cartSheetWrap: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  floorplanClip: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  resetZoomBtn: {
    position: 'absolute',
    left: 16,
    backgroundColor: Theme.colors.white,
    borderRadius: 24,
    padding: 8,
    zIndex: 20,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
});

export default SectionPicker;
