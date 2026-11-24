/**
 * TwoLevelSeatScreen
 *
 * Seat selection for one section of a two-level floorplan. Its own screen
 * (pushed on top of SectionPickerScreen) with the same UI as SectionPickerScreen:
 * same header, skeleton, SectionPicker, NonNumberedSheet and CouponSheet.
 *
 * Event data (availability, floorplan, offers) is read from useSectionPickerStore,
 * which SectionPickerScreen fills — only the section's seat grid is fetched here.
 * Going back is a plain stack pop, so the floorplan underneath is never re-mounted.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated as RNAnimated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';

import { useUserStore, useEventDetailsStore, useReservationStore, useSectionPickerStore } from '@store';
import { getSectionSeatsOverview } from '../../api/teller';
import { useOfferActions } from './helpers/useOfferActions';
import { useSharedCart } from './helpers/useSharedCart';
import type { CartEntry } from '../../store/useSectionPickerStore';
import { useBookingScreenLayout } from './helpers/useBookingScreenLayout';
import { isPricelistLocked } from './helpers/floorplanHelper';

import NativeBookingHeader from './components/NativeBookingHeader';
import SectionSkeleton from './components/SectionSkeleton';
import SectionPicker from './components/SectionPicker';
import CouponSheet, { CouponSheetRef } from './components/CouponSheet';
import NonNumberedSheet from './components/NonNumberedSheet';
import FindSeatsSheet, { type FindSeatsSheetRef } from './components/FindSeatsSheet';
import { filtersSummary, pickSeatsForFilters } from './helpers/seatFilters';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../types/eventDetails';
import type { SectionOffer } from '../../types/ticketing';
import type { SeatOverview } from '../../utils/tellerParser';
import { NATIVE_BOOKING_ROUTES } from '../../constants/routes';
import { useQueueGate } from '../../hooks/useQueueGate';

type Props = {
  route: { params: { date: MappedEventDate; offer: SectionOffer } };
};

const MAX_QUANTITY_FALLBACK = 10;

const TwoLevelSeatScreen: React.FC<Props> = ({ route }) => {
  const { date, offer } = route.params;
  const navigation = useNavigation<any>();
  const { openBooking } = useQueueGate();
  const eventTitle = useEventDetailsStore((s) => s.content?.title ?? '');
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');

  const activatedCoupon = useReservationStore((s) => s.activatedCoupon);
  const setActivatedCoupon = useReservationStore((s) => s.setActivatedCoupon);

  const resolvedGuid = useSectionPickerStore((s) => s.resolvedGuid);
  const availability = useSectionPickerStore((s) => s.availability);
  const floorplan = useSectionPickerStore((s) => s.floorplan);
  const imageSize = useSectionPickerStore((s) => s.imageSize);
  const offers = useSectionPickerStore((s) => s.offers);
  const floorplanOffers = useSectionPickerStore((s) => s.floorplanOffers);
  const seatFilters = useSectionPickerStore((s) => s.seatFilters);
  const setSeatFilters = useSectionPickerStore((s) => s.setSeatFilters);
  const t = useT();
  const findSeatsRef = useRef<FindSeatsSheetRef>(null);
  const currencySymbol = availability?.currencySymbol ?? '€';

  // Section seat grid
  const [seatOverview, setSeatOverview] = useState<SeatOverview | null>(null);
  // The cart spans every section of the floorplan and survives going back to it
  const {
    sharedCart,
    cartSeatIds: selectedSeatIds,
    setCartSeatIds: setSelectedSeatIds,
    cartEntries,
    cartDiscountOverrides,
    registerCartEntries,
  } = useSharedCart(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getSectionSeatsOverview(resolvedGuid, offer.section.sectionCode, availability?.seatSize ?? 10)
      .then((overview) =>
        setSeatOverview({ ...overview, stagePosition: offer.section.stagePosition ?? overview.stagePosition }),
      )
      .catch((e) => setError(e?.message ?? 'Something went wrong'))
      .finally(() => setLoading(false));
  }, [resolvedGuid, offer.section.sectionCode, offer.section.stagePosition, availability?.seatSize]);

  useEffect(() => {
    load();
  }, [load]);

  // Record this section's seats with their zone x section offer, so the cart can show
  // and reserve them from any screen.
  useEffect(() => {
    if (!seatOverview) return;
    const sectionCode = offer.section.sectionCode;
    const entries: Record<number, CartEntry> = {};
    for (const seat of seatOverview.seats) {
      if (seat.seatId === 0) continue;
      const seatOffer =
        floorplanOffers.find((o) => o.zone.id === seat.zoneId && o.section.sectionCode === sectionCode) ??
        floorplanOffers.find((o) => o.zone.id === seat.zoneId);
      if (seatOffer) entries[seat.seatId] = { seat, offer: seatOffer };
    }
    registerCartEntries(entries);
  }, [seatOverview, floorplanOffers, offer.section.sectionCode, registerCartEntries]);

  const { layout, rootBg, onRootLayout, onHeaderLayout } = useBookingScreenLayout();
  // Currently active offer — starts as the tapped section, may change via pricezone switch
  const currentOfferRef = useRef<SectionOffer>(offer);
  const [sortByPrice, setSortByPrice] = useState(false);
  const campaigns = useEventDetailsStore((s) => s.campaigns);
  const couponSheetRef = useRef<CouponSheetRef>(null);
  const firstCampaign = campaigns[0] ?? null;

  const allZonesLocked = !loading && availability != null && isPricelistLocked(availability) && !activatedCoupon;

  const maxQuantity = useMemo(() => {
    if (!availability) return MAX_QUANTITY_FALLBACK;
    const cap = availability.maxTicketsPerOrder;
    return cap > 0 ? cap : MAX_QUANTITY_FALLBACK;
  }, [availability]);

  const {
    reserving,
    nonNumberedOffer,
    setNonNumberedOffer,
    handleDiscountOverridesChange,
    handleConfirmNonNumbered,
    handleSubmitCart,
  } = useOfferActions(date);

  // Tapping another section from the list (e.g. after "delete all") swaps this screen's section
  const handleOfferTap = useCallback(
    (o: SectionOffer) => {
      const isNumbered =
        o.zoneSection.hasNumberedSeats && !availability?.unnumberedSectionCodes.has(o.section.sectionCode);
      if (isNumbered) navigation.replace(NATIVE_BOOKING_ROUTES.TWO_LEVEL_SEAT, { date, offer: o });
      else setNonNumberedOffer(o);
    },
    [availability, date, navigation, setNonNumberedOffer],
  );

  return (
    <RNAnimated.View
      style={[styles.root, { backgroundColor: rootBg }]}
      onLayout={onRootLayout}
    >
      <NativeBookingHeader
        date={date}
        eventTitle={eventTitle}
        onBack={() => navigation.goBack()}
        snapAnim={layout.headerSnapAnim}
        onLayout={onHeaderLayout}
        solid={false}
        onDiscountCodePress={firstCampaign ? () => couponSheetRef.current?.show() : undefined}
        onDateConfirmed={(newDate) =>
          // openBooking(
          //   newDate.eventId,
          //   { name: NATIVE_BOOKING_ROUTES.SECTION_PICKER, params: { date: newDate } },
          //   { replace: true },
          // )
          navigation.replace(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date: newDate })
        }
        selectedSeatCount={selectedSeatIds.size}
        loading={loading || allZonesLocked}
        onFindSeatsPress={
          !error
            ? () =>
                findSeatsRef.current?.show({
                  zoneName: currentOfferRef.current.zone.name,
                  sectionName: currentOfferRef.current.section.name,
                })
            : undefined
        }
        findSeatsSummary={filtersSummary(seatFilters, t, currencySymbol)}
        onFindSeatsClear={() => setSeatFilters(null)}
      />
      {loading || allZonesLocked ? (
        <SectionSkeleton isNonNumbered={false} />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : availability ? (
        <SectionPicker
          availability={availability}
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
          hasTwoLevelFloorplan
          onOfferTap={handleOfferTap}
          onSubmitOverview={() => handleSubmitCart(selectedSeatIds, cartEntries, cartDiscountOverrides)}
          sharedCart={sharedCart}
          onDiscountOverridesChange={handleDiscountOverridesChange}
          onSelectedOfferChange={(o) => { if (o) currentOfferRef.current = o; }}
          reserving={reserving}
          initialSelectedOffer={offer}
          onSectionsBack={() => navigation.goBack()}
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
      <FindSeatsSheet
        ref={findSeatsRef}
        mode="grid"
        offers={floorplanOffers}
        currency={currencySymbol}
        maxQuantity={maxQuantity}
        initial={seatFilters}
        onApply={setSeatFilters}
        hasResults={(f) =>
          !!seatOverview && pickSeatsForFilters(seatOverview, floorplanOffers, f, currentOfferRef.current).length > 0
        }
      />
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

export default TwoLevelSeatScreen;
