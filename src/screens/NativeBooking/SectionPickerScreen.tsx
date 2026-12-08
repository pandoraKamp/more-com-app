import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated as RNAnimated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';

import { useUserStore, useEventDetailsStore, useReservationStore, useSectionPickerStore } from '@store';
import {
  offersFor,
  offersForFlatTheater,
  offersPerSection,
  offersPerZoneFlat,
  offersPerDiscountFlat,
} from '../../utils/tellerParser';
import type { SectionOffer } from '../../types/ticketing';
import { useSectionPickerData } from './helpers/useSectionPickerData';
import { useOfferActions } from './helpers/useOfferActions';
import { useSharedCart } from './helpers/useSharedCart';
import { useBookingScreenLayout } from './helpers/useBookingScreenLayout';
import { floorplanImageUrlFor, isPricelistLocked } from './helpers/floorplanHelper';

import { filterSectionOffers, filtersSummary, pickSeatsForFilters } from './helpers/seatFilters';

import NativeBookingHeader from './components/NativeBookingHeader';
import SectionSkeleton from './components/SectionSkeleton';
import NonNumberedVenue from './components/NonNumberedVenue';
import SectionPicker from './components/SectionPicker';
import CouponSheet, { CouponSheetRef } from './components/CouponSheet';
import NonNumberedSheet from './components/NonNumberedSheet';
import FindSeatsSheet, { type FindSeatsSheetRef } from './components/FindSeatsSheet';

import type { SeatFilters } from '../../store/useSectionPickerStore';
import { Theme } from '@theme';
import type { MappedEventDate } from '../../types/eventDetails';
import { NATIVE_BOOKING_ROUTES } from '../../constants/routes';
import { useQueueGate } from '../../hooks/useQueueGate';

type Props = {
  route: { params: { date: MappedEventDate } };
};

const MAX_QUANTITY_FALLBACK = 10;

const SectionPickerScreen: React.FC<Props> = ({ route }) => {
  const { date } = route.params;
  const navigation = useNavigation<any>();
  const { openBooking } = useQueueGate();
  // No event group content for venue dates: title by the date's own play
  const eventTitle = useEventDetailsStore((s) => s.content?.title) ?? date.playTitle ?? '';
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');

  const activatedCoupon = useReservationStore((s) => s.activatedCoupon);
  const setActivatedCoupon = useReservationStore((s) => s.setActivatedCoupon);

  const {
    resolvedGuid,
    availability,
    floorplan,
    seatOverview,
    imageSize,
    selectedSeatIds: localSeatIds,
    setSelectedSeatIds: setLocalSeatIds,
    loading,
    error,
    retry,
  } = useSectionPickerData(date, activatedCoupon ?? undefined);

  const { layout, rootBg, onRootLayout, onHeaderLayout } = useBookingScreenLayout();
  const currentOfferRef = useRef<SectionOffer | null>(null);
  const [sortByPrice, setSortByPrice] = useState(false);
  // Reported by SectionPicker: a stranded seat disables the header's back button
  const [hasOrphanSeats, setHasOrphanSeats] = useState(false);
  const campaigns = useEventDetailsStore((s) => s.campaigns);
  const couponSheetRef = useRef<CouponSheetRef>(null);
  const firstCampaign = campaigns[0] ?? null;

  const isNonNumbered = availability != null && !availability.hasNumberedSeats && !floorplan;

  // On a floorplan, seats are picked in each section's own screen (TwoLevelSeatScreen):
  // the cart spans sections and is shared with those screens. Otherwise it's this screen's.
  const usesSharedCart = !!floorplan;
  const { sharedCart, cartSeatIds, setCartSeatIds, cartEntries, cartDiscountOverrides, clearCart } =
    useSharedCart(usesSharedCart);
  const selectedSeatIds = usesSharedCart ? cartSeatIds : localSeatIds;
  const setSelectedSeatIds = usesSharedCart ? setCartSeatIds : setLocalSeatIds;
  // This screen is the booking flow's root: each visit (or date) starts with an empty cart.
  useEffect(() => {
    clearCart();
  }, [clearCart]);
  const allZonesLocked = !loading && availability != null && isPricelistLocked(availability) && !activatedCoupon;

  useEffect(() => {
    if (allZonesLocked && firstCampaign) {
      couponSheetRef.current?.show();
    }
  }, [allZonesLocked, firstCampaign]);

  const offers = useMemo(() => {
    if (!availability) return [];
    // Non-numbered: every discount is its own option (see offersPerDiscountFlat)
    if (isNonNumbered) return offersPerDiscountFlat(availability);
    return floorplan
      ? offersPerSection(availability, floorplan.sections, 1, sortByPrice)
      : offersPerZoneFlat(availability, 1, sortByPrice);
  }, [availability, floorplan, sortByPrice, isNonNumbered]);

  const floorplanOffers = useMemo(() => {
    if (!availability) return [];
    return floorplan
      ? offersFor(availability, floorplan.sections, 1, sortByPrice)
      : offersForFlatTheater(availability, 1, sortByPrice);
  }, [availability, floorplan, sortByPrice]);

  const maxQuantity = useMemo(() => {
    if (!availability) return MAX_QUANTITY_FALLBACK;
    const cap = availability.maxTicketsPerOrder;
    return cap > 0 ? cap : MAX_QUANTITY_FALLBACK;
  }, [availability]);

  const floorplanImageUrl = useMemo(() => floorplanImageUrlFor(availability), [availability]);

  // Sync derived data into the store so useOfferActions can read it without prop drilling
  const { setSession, quantities, setQuantities } = useSectionPickerStore();
  const nonNumberedTicketCount = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);

  // ─── "Find my seats" ──────────────────────────────────────────────────────
  // On a seat grid (flat venue) the filters apply here right away; on a floorplan
  // they're saved and applied once a section is opened (TwoLevelSeatScreen).
  // Venues with neither (static image, non-numbered) have nothing to pick from.
  const t = useT();
  const findSeatsRef = useRef<FindSeatsSheetRef>(null);
  const seatFilters = useSectionPickerStore((s) => s.seatFilters);
  const setSeatFilters = useSectionPickerStore((s) => s.setSeatFilters);
  const findSeatsMode = seatOverview ? 'grid' : floorplan ? 'sections' : null;
  const currencySymbol = availability?.currencySymbol ?? '€';
  // Seat grid: the seats would be picked. Floorplan: some section still matches
  // (seats side by side can only be checked once a section's seats are loaded).
  const findSeatsHasResults = (f: SeatFilters) =>
    seatOverview
      ? pickSeatsForFilters(seatOverview, floorplanOffers, f, currentOfferRef.current).length > 0
      : filterSectionOffers(offers, floorplanOffers, f).length > 0;
  // This screen is the booking flow's root: its filters end with it.
  useEffect(() => () => setSeatFilters(null), [setSeatFilters]);
  useEffect(() => {
    setSession({ resolvedGuid, availability, seatOverview, floorplanOffers, offers, floorplan, imageSize });
  }, [resolvedGuid, availability, seatOverview, floorplanOffers, offers, floorplan, imageSize]);

  const {
    reserving,
    nonNumberedOffer,
    setNonNumberedOffer,
    handleDiscountOverridesChange,
    handleOfferTap,
    handleConfirmNonNumbered,
    handleSubmitOverview,
    handleSubmitCart,
    handleSubmitNonNumbered,
  } = useOfferActions(date);

  return (
    <RNAnimated.View
      style={[styles.root, { backgroundColor: rootBg }]}
      onLayout={onRootLayout}
    >
      <NativeBookingHeader
        date={date}
        eventTitle={eventTitle}
        onBack={() => navigation.goBack()}
        backDisabled={hasOrphanSeats}
        snapAnim={isNonNumbered || !date.hasNumberedSeats ? undefined : layout.headerSnapAnim}
        onLayout={onHeaderLayout}
        solid={isNonNumbered || !date.hasNumberedSeats}
        onDiscountCodePress={firstCampaign ? () => couponSheetRef.current?.show() : undefined}
        onDateConfirmed={(newDate) => {
          // openBooking(
          //   newDate.eventId,
          //   { name: NATIVE_BOOKING_ROUTES.SECTION_PICKER, params: { date: newDate } },
          //   { replace: true },
          // )
          // The non-numbered and floorplan carts live in the store: drop them with the old date (as warned)
          setQuantities({});
          clearCart();
          navigation.replace(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date: newDate });
        }}
        // Tickets in the cart: picked seats, or per-offer quantities in a non-numbered event
        selectedSeatCount={isNonNumbered ? nonNumberedTicketCount : selectedSeatIds.size}
        loading={loading || allZonesLocked}
        onFindSeatsPress={
          findSeatsMode && !isNonNumbered && !error ? () => findSeatsRef.current?.show(null) : undefined
        }
        findSeatsSummary={filtersSummary(seatFilters, t, currencySymbol)}
        onFindSeatsClear={() => setSeatFilters(null)}
        findSeatsDisabled={selectedSeatIds.size >= maxQuantity}
      />
      {loading || allZonesLocked ? (
        <SectionSkeleton isNonNumbered={isNonNumbered || !date.hasNumberedSeats} />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={retry}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : isNonNumbered && availability ? (
        <NonNumberedVenue
          offers={offers}
          quantities={quantities}
          setQuantities={setQuantities}
          maxQuantity={maxQuantity}
          availability={availability}
          onSubmit={handleSubmitNonNumbered}
          reserving={reserving}
          floorplanImageUrl={floorplanImageUrl}
        />
      ) : availability ? (
        <SectionPicker
          availability={availability}
          onOrphanSeatsChange={setHasOrphanSeats}
          maxQuantity={maxQuantity}
          floorplan={floorplan}
          seatOverview={seatOverview}
          imageSize={imageSize}
          offers={offers}
          floorplanOffers={floorplanOffers}
          selectedSeatIds={selectedSeatIds}
          setSelectedSeatIds={setSelectedSeatIds}
          layout={layout}
          sortByPrice={sortByPrice}
          setSortByPrice={setSortByPrice}
          hasTwoLevelFloorplan={date.hasTwoLevelFloorplan}
          onOfferTap={handleOfferTap}
          onSubmitOverview={() =>
            usesSharedCart
              ? handleSubmitCart(selectedSeatIds, cartEntries, cartDiscountOverrides)
              : handleSubmitOverview(selectedSeatIds, currentOfferRef.current ?? undefined)
          }
          sharedCart={sharedCart}
          onDiscountOverridesChange={handleDiscountOverridesChange}
          onSelectedOfferChange={(o) => { currentOfferRef.current = o; }}
          reserving={reserving}
        />
      ) : null}
      <NonNumberedSheet
        offer={nonNumberedOffer}
        maxQuantity={maxQuantity}
        reserving={reserving}
        currencySymbol={availability?.currencySymbol ?? '€'}
        onConfirm={handleConfirmNonNumbered}
        onDismiss={() => setNonNumberedOffer(null)}
      />
      {findSeatsMode ? (
        <FindSeatsSheet
          ref={findSeatsRef}
          mode={findSeatsMode}
          offers={floorplanOffers}
          currency={currencySymbol}
          maxQuantity={maxQuantity}
          initial={seatFilters}
          onApply={setSeatFilters}
          hasResults={findSeatsHasResults}
        />
      ) : null}
      {firstCampaign ? (
        <CouponSheet
          ref={couponSheetRef}
          eventId={resolvedGuid}
          lang={lang}
          campaign={firstCampaign}
          onSuccess={setActivatedCoupon}
          allZonesLocked={allZonesLocked}
        />
      ) : null}
    </RNAnimated.View>
  );
};

const PURPLE = Theme.colors.purple[500];

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { fontSize: 15, color: Theme.colors.grey[800], textAlign: 'center', marginBottom: 16 },
  retryBtn: { backgroundColor: PURPLE, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  retryText: { color: Theme.colors.white, fontFamily: Theme.fonts.fontFamily.semibold },
});

export default SectionPickerScreen;
