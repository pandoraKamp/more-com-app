import React, { useState, useRef } from 'react';
import { useT } from '@transifex/react';
import { View, Text, TouchableOpacity, StyleSheet, Animated as RNAnimated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SeatOverview } from '../../../utils/tellerParser';
import { autoSelectSeats } from '../helpers/floorplanHelper';

import SnapDrawer, { type SnapDrawerHandle } from './SnapDrawer';
import FloorplanView from './FloorplanView';
import CartBottomSheet from './CartBottomSheet';
import SectionOfferRow from './SectionOfferRow';
import SectionDetailView from './SectionDetailView';

import { Theme } from '@theme';
import type { EventAvailability, Floorplan, SectionOffer } from '../../../types/ticketing';
import { MoreIcons } from '@components/icons';

type Props = {
  availability: EventAvailability;
  floorplan: Floorplan | null;
  seatOverview: SeatOverview | null;
  imageSize: { width: number; height: number } | null;
  floorplanImageUrl: string | null;
  offers: SectionOffer[];
  eligibleCodes: Set<number>;
  selectedSeatIds: Set<number>;
  setSelectedSeatIds: React.Dispatch<React.SetStateAction<Set<number>>>;
  snapAnim: RNAnimated.Value;
  contentAreaHeight: number;
  floorplanRenderedHeight: number;
  onContentAreaLayout: (h: number) => void;
  onFloorplanLayout: (h: number) => void;
  sortByPrice: boolean;
  setSortByPrice: React.Dispatch<React.SetStateAction<boolean>>;
  onOfferTap: (offer: SectionOffer) => void;
  onSubmitOverview: () => void;
  reserving: boolean;
};

const SectionPicker: React.FC<Props> = ({
  availability,
  floorplan,
  seatOverview,
  imageSize,
  floorplanImageUrl,
  offers,
  eligibleCodes,
  selectedSeatIds,
  setSelectedSeatIds,
  snapAnim,
  contentAreaHeight,
  floorplanRenderedHeight,
  onContentAreaLayout,
  onFloorplanLayout,
  sortByPrice,
  setSortByPrice,
  onOfferTap,
  onSubmitOverview,
  reserving,
}) => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const currencySymbol = availability.currencySymbol ?? '€';

  const [selectedOffer, setSelectedOffer] = useState<SectionOffer | null>(null);
  const [detailNaturalH, setDetailNaturalH] = useState<number | undefined>(undefined);
  const [listCollapsedH, setListCollapsedH] = useState<number | undefined>(undefined);
  const [quantity, setQuantity] = useState(2);
  const [isDetailCollapsed, setIsDetailCollapsed] = useState(false);
  const [isListCollapsed, setIsListCollapsed] = useState(false);
  const drawerHeightAnim = useRef(new RNAnimated.Value(contentAreaHeight * 0.6)).current;
  const snapDrawerRef = useRef<SnapDrawerHandle>(null);

  const minPrice =
    offers.length > 0 ? Math.min(...offers.flatMap((o) => o.zoneSection.discounts.map((d) => d.price))) : null;

  const onSeatToggle = (seatId: number) => {
    const updateSeatIds = () => setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      next.has(seatId) ? next.delete(seatId) : next.add(seatId);
      return next;
    });

    if (selectedOffer) {
      setIsDetailCollapsed(true);
      updateSeatIds();
    } else {
      const targetH = listCollapsedH ?? 70 + cartSheetH;
      snapDrawerRef.current?.animateTo(targetH);
      // Defer ALL state updates until after animation completes so JS thread is free
      setTimeout(() => {
        setIsListCollapsed(true);
        setListCollapsedH((prev) => prev ?? targetH);
        updateSeatIds();
      }, 150);
    }
  };

  const handleSelectSeats = () => {
    if (!selectedOffer || !seatOverview) return;
    const zoneId = selectedOffer.zone.id;
    const currentZoneSelected = new Set(
      seatOverview.seats.filter((s) => s.zoneId === zoneId && selectedSeatIds.has(s.seatId)).map((s) => s.seatId),
    );
    const newIds = autoSelectSeats(seatOverview, zoneId, quantity, currentZoneSelected);
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      newIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const maxQty = selectedOffer?.zoneSection.availableSeats ?? 10;

  const selectedZoneSeats =
    selectedOffer && seatOverview
      ? seatOverview.seats.filter((s) => s.zoneId === selectedOffer.zone.id && selectedSeatIds.has(s.seatId))
      : [];

  const totalPrice = seatOverview
    ? seatOverview.seats
        .filter((s) => selectedSeatIds.has(s.seatId))
        .reduce((sum, s) => {
          const offer = offers.find((o) => o.zone.id === s.zoneId);
          return sum + (offer?.discount.price ?? 0);
        }, 0)
    : 0;

  const handleClearZoneSeats = () => {
    if (!selectedOffer || !seatOverview) return;
    const zoneSeats = new Set(
      seatOverview.seats.filter((s) => s.zoneId === selectedOffer.zone.id).map((s) => s.seatId),
    );
    setSelectedSeatIds((prev) => new Set([...prev].filter((id) => !zoneSeats.has(id))));
  };

  // CartBottomSheet fixed height: paddingTop(12) + button(44) + paddingBottom(12) + insetBottom
  const cartSheetH = 88 + insets.bottom;

  const sortButton = (
    <View style={styles.row}>
      <Text style={styles.title}>{t('Sections')}</Text>
      <TouchableOpacity style={styles.sortBtn} onPress={() => setSortByPrice((v) => !v)}>
        <Text style={styles.sortText}>{sortByPrice ? t('Price high to low') : t('Price low to high')}</Text>
        <Text style={styles.sortText}>{'↓↑'}</Text>
      </TouchableOpacity>
    </View>
  );

  const listCollapsedHeader =
    minPrice != null ? (
      <TouchableOpacity
        style={styles.row}
        onLayout={(e) => setListCollapsedH(e.nativeEvent.layout.height + 20 + cartSheetH)}
        onPress={() => setIsListCollapsed(false)}
        activeOpacity={0.7}
      >
        <Text style={styles.title}>{t('Sections')}</Text>
        <Text style={styles.collapsedPrice}>
          {t('From')} {minPrice}
          {currencySymbol}
        </Text>
      </TouchableOpacity>
    ) : null;

  const collapsedHeader = selectedOffer ? (
    <TouchableOpacity
      style={[styles.row, { paddingBottom: cartSheetH + 16 }]}
      onPress={() => setIsDetailCollapsed(false)}
      activeOpacity={0.7}
      onLayout={(e) => setDetailNaturalH(e.nativeEvent.layout.height + 20)}
    >
      <View style={styles.collapsedZoneRow}>
        <View style={[styles.collapsedZoneBar, { backgroundColor: selectedOffer.zone.colorHex }]} />
        <Text style={styles.title}>{selectedOffer.zone.name}</Text>
      </View>
      <Text style={styles.collapsedPrice}>{selectedOffer.zone.priceRange}</Text>
    </TouchableOpacity>
  ) : null;

  const detailView = selectedOffer ? (
    <SectionDetailView
      offer={selectedOffer}
      quantity={quantity}
      maxQty={maxQty}
      cartSheetH={cartSheetH}
      reserving={reserving}
      selectedZoneSeats={selectedZoneSeats}
      collapsed={isDetailCollapsed}
      onExpand={() => setIsDetailCollapsed(false)}
      onQuantityChange={setQuantity}
      onSelectSeats={handleSelectSeats}
      onClearZoneSeats={handleClearZoneSeats}
      onLayout={(h) => setDetailNaturalH(h)}
    />
  ) : null;

  return (
    <View style={styles.root} onLayout={(e) => onContentAreaLayout(e.nativeEvent.layout.height)}>
      <RNAnimated.View
        style={[
          styles.floorplanBg,
          {
            transform: [{
              translateY: RNAnimated.divide(
                RNAnimated.subtract(contentAreaHeight - floorplanRenderedHeight - 24, drawerHeightAnim),
                2,
              ),
            }],
          },
        ]}
      >
        <FloorplanView
          floorplan={floorplan}
          seatOverview={seatOverview}
          availability={availability}
          imageSize={imageSize}
          floorplanImageUrl={floorplanImageUrl}
          offers={offers}
          eligibleCodes={eligibleCodes}
          selectedSeatIds={selectedSeatIds}
          onSeatToggle={onSeatToggle}
          onSectionPress={onOfferTap}
          selectedZoneId={selectedOffer?.zone.id ?? null}
          onLayout={onFloorplanLayout}
        />
      </RNAnimated.View>

      <SnapDrawer ref={snapDrawerRef}
        snapAnim={snapAnim}
        contentAreaHeight={contentAreaHeight}
        floorplanRenderedHeight={floorplanRenderedHeight}
        insetBottom={insets.bottom}
        naturalHeight={selectedOffer ? detailNaturalH : isListCollapsed ? listCollapsedH : undefined}
        locked={!!selectedOffer}
        heightAnim={drawerHeightAnim}
        stickyContent={
          selectedOffer
            ? isDetailCollapsed
              ? collapsedHeader
              : undefined
            : isListCollapsed
            ? listCollapsedHeader
            : sortButton
        }
      >
        {selectedOffer
          ? isDetailCollapsed
            ? null
            : detailView
          : offers.map((offer) => (
              <SectionOfferRow
                key={offer.key}
                offer={offer}
                currencySymbol={currencySymbol}
                reserving={reserving}
                floorplan={floorplan}
                seatOverview={seatOverview}
                imageSize={imageSize}
                floorplanImageUrl={floorplanImageUrl}
                onPress={() => {
                  setSelectedOffer(offer);
                  setIsDetailCollapsed(false);
                }}
              />
            ))}
      </SnapDrawer>

      {/* Floating "Sections" pill — rendered after drawer so it paints on top */}
      {selectedOffer ? (
        <View style={[styles.backPillWrap, { bottom: (detailNaturalH ?? 0) + 12 }]} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.backPill}
            onPress={() => {
              setSelectedOffer(null);
              setDetailNaturalH(undefined);
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.backPillText}>{t('Sections')}</Text>
            <MoreIcons name={'list'} size={24} color={Theme.colors.darkBlue[900]} />
          </TouchableOpacity>
        </View>
      ) : null}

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
          />
        </View>
      ) : null}
    </View>
  );
};

const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const TEXT_MUTED = Theme.colors.grey[600];

const styles = StyleSheet.create({
  root: { flex: 1 },
  cartSheetWrap: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  floorplanBg: { flex: 1 },
  sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5 },
  sortText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  empty: { padding: 32, alignItems: 'center' },
  emptyText: { fontSize: 14, color: TEXT_MUTED, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  title: { fontSize: Theme.fonts.fontSize.body2, fontFamily: Theme.fonts.fontFamily.extrabold, color: TEXT_PRIMARY },
  backPillWrap: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.white,
    borderRadius: 20,
    paddingLeft: 24,
    paddingRight: 20,
    paddingVertical: 8,
    shadowColor: Theme.colors.black,
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: Theme.colors.grey[300],
  },
  backPillText: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: TEXT_PRIMARY,
  },
  backPillIcon: {
    fontSize: 14,
    color: TEXT_PRIMARY,
  },
  collapsedZoneRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  collapsedZoneBar: { width: 4, height: 20, borderRadius: 2 },
  collapsedPrice: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: TEXT_PRIMARY,
  },
});

export default SectionPicker;
