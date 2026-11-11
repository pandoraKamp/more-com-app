import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated as RNAnimated } from 'react-native';
import Config from 'react-native-config';

import { useUserStore, useEventDetailsStore, useReservationStore } from '@store';
import { reserveBestSeats, reserveSeats } from '../../api/nativeTicketing';
import {
  offersFor,
  offersForFlatTheater,
  offersPerZone,
  offersPerZoneFlat,
  eligibleSectionCodes,
} from '../../utils/tellerParser';
import { useSectionPickerData } from './helpers/useSectionPickerData';

import NativeBookingHeader from './components/NativeBookingHeader';
import SectionSkeleton from './components/SectionSkeleton';
import NonNumberedVenue from './components/NonNumberedVenue';
import SectionPicker from './components/SectionPicker';
import CouponSheet, { CouponSheetRef } from './components/CouponSheet';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../api/getEventDetails';
import { RESERVATION_ROUTES, NATIVE_BOOKING_ROUTES } from '../../constants/routes';
import type { SectionOffer } from '../../types/ticketing';
import { Discount } from '../../types/ticketing';

type Props = {
  navigation: any;
  route: { params: { date: MappedEventDate } };
};

const MAX_QUANTITY_FALLBACK = 10;

const SectionPickerScreen: React.FC<Props> = ({ navigation, route }) => {
  const { date } = route.params;
  const eventTitle = useEventDetailsStore((s) => s.content?.title ?? '');

  const activatedCoupon = useReservationStore((s) => s.activatedCoupon);
  const setActivatedCoupon = useReservationStore((s) => s.setActivatedCoupon);

  const {
    resolvedGuid,
    availability,
    floorplan,
    seatOverview,
    imageSize,
    selectedSeatIds,
    setSelectedSeatIds,
    loading,
    error,
    retry,
  } = useSectionPickerData(date, activatedCoupon ?? undefined);

  const snapAnim = useRef(new RNAnimated.Value(0)).current;
  const [contentAreaHeight, setContentAreaHeight] = useState(0);
  const [floorplanRenderedHeight, setFloorplanRenderedHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [sortByPrice, setSortByPrice] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reserving, setReserving] = useState(false);
  const discountOverridesRef = useRef<Record<number, Discount>>({});
  const handleDiscountOverridesChange = useCallback((overrides: Record<number, Discount>) => {
    discountOverridesRef.current = overrides;
  }, []);
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');
  const campaigns = useEventDetailsStore((s) => s.campaigns);
  const couponSheetRef = useRef<CouponSheetRef>(null);
  const firstCampaign = campaigns[0] ?? null;

  const isNonNumbered = availability != null && !availability.hasNumberedSeats && !floorplan;
  const allZonesLocked = !loading && availability != null && availability.zones.length === 0 && !activatedCoupon;

  useEffect(() => {
    if (allZonesLocked && firstCampaign) {
      couponSheetRef.current?.show();
    }
  }, [allZonesLocked, firstCampaign]);

  // One offer per price zone — used for the section list UI
  const offers = useMemo(() => {
    if (!availability) return [];
    return floorplan
      ? offersPerZone(availability, floorplan.sections, 1, sortByPrice)
      : offersPerZoneFlat(availability, 1, sortByPrice);
  }, [availability, floorplan, sortByPrice]);

  // Full per-(zone × section) list — used only for floorplan polygon matching
  const floorplanOffers = useMemo(() => {
    if (!availability) return [];
    return floorplan
      ? offersFor(availability, floorplan.sections, 1, sortByPrice)
      : offersForFlatTheater(availability, 1, sortByPrice);
  }, [availability, floorplan, sortByPrice]);

  const eligibleCodes = useMemo(() => {
    if (!availability || !floorplan) return new Set<number>();
    return eligibleSectionCodes(availability, floorplan.sections, 1);
  }, [availability, floorplan]);

  const maxQuantity = useMemo(() => {
    if (!availability) return MAX_QUANTITY_FALLBACK;
    const cap = availability.maxTicketsPerOrder;
    return cap > 0 ? cap : MAX_QUANTITY_FALLBACK;
  }, [availability]);

  const floorplanImageUrl = useMemo(() => {
    if (!availability?.floorplanImagePath) return null;
    const base = (Config as any).BASE_URL_HOME_API ?? 'https://www.more.com';
    return `${base}${availability.floorplanImagePath}`;
  }, [availability?.floorplanImagePath]);

  const handleOfferTap = useCallback(
    async (offer: SectionOffer) => {
      if (reserving) return;
      const isNumbered =
        offer.zoneSection.hasNumberedSeats && !availability?.unnumberedSectionCodes.has(offer.section.sectionCode);
      if (isNumbered) {
        navigation.navigate(NATIVE_BOOKING_ROUTES.SEAT_VIEW, {
          eventId: resolvedGuid,
          offer,
          quantity: 1,
          seatSize: availability?.seatSize ?? 10,
          date,
        });
        return;
      }
      setReserving(true);
      try {
        const result = await reserveBestSeats(
          {
            eventGuid: resolvedGuid,
            zoneId: offer.zone.id,
            seatTypeId: offer.zoneSection.seatTypeId,
            discountId: offer.discount.id,
            quantity: 1,
          },
          lang,
        );
        navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
          reservationId: result.reservationId,
          sourceStack: 'home',
        });
      } catch (e: any) {
        // error surfaced by parent; no local state here
      } finally {
        setReserving(false);
      }
    },
    [availability, resolvedGuid, lang, navigation, reserving, date],
  );

  const handleSubmitOverview = useCallback(async () => {
    if (reserving || selectedSeatIds.size === 0 || !availability || !seatOverview) return;
    const firstSeat = seatOverview.seats.find((s) => selectedSeatIds.has(s.seatId));
    if (!firstSeat) return;
    const offer = offers.find((o) => o.zone.id === firstSeat.zoneId);
    if (!offer) return;

    // Build per-seat discount map — each seat uses its override or falls back to zone default
    const seatDiscounts: Record<number, number> = {};
    for (const seatId of selectedSeatIds) {
      const effectiveDiscount = discountOverridesRef.current[seatId] ?? offer.discount;
      seatDiscounts[seatId] = effectiveDiscount.discountId;
    }

    setReserving(true);
    try {
      const result = await reserveSeats(
        {
          eventGuid: resolvedGuid,
          sectionCode: offer.section.sectionCode,
          seatTypeId: offer.zoneSection.seatTypeId,
          zoneId: offer.zone.id,
          seatDiscounts,
          quantity: Object.keys(seatDiscounts).length,
        },
        lang,
      );
      navigation.navigate(RESERVATION_ROUTES.RESERVATION, { reservationId: result.reservationId, sourceStack: 'home' });
    } catch (e: any) {
      // handled silently; could add toast
    } finally {
      setReserving(false);
    }
  }, [reserving, selectedSeatIds, availability, seatOverview, offers, resolvedGuid, lang, navigation]);

  const handleSubmitNonNumbered = useCallback(async () => {
    if (reserving) return;
    setReserving(true);
    try {
      let firstId: string | null = null;
      for (const offer of offers) {
        const qty = quantities[offer.key] ?? 0;
        if (qty === 0) continue;
        const result = await reserveBestSeats(
          {
            eventGuid: resolvedGuid,
            zoneId: offer.zone.id,
            seatTypeId: offer.zoneSection.seatTypeId,
            discountId: offer.discount.id,
            quantity: qty,
          },
          lang,
        );
        if (!firstId) firstId = result.reservationId;
      }
      if (firstId) navigation.navigate(RESERVATION_ROUTES.RESERVATION, { reservationId: firstId, sourceStack: 'home' });
    } catch {
      // handled silently
    } finally {
      setReserving(false);
    }
  }, [offers, quantities, reserving, resolvedGuid, lang, navigation]);

  const rootBg = snapAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Theme.colors.grey[200], Theme.colors.white],
  });

  return (
    <RNAnimated.View
      style={[styles.root, { backgroundColor: rootBg }]}
      onLayout={(e) => setContentAreaHeight(e.nativeEvent.layout.height)}
    >
      {/* Header absolutely on top so floorplan can extend behind it when zoomed */}
      <NativeBookingHeader
        date={date}
        eventTitle={eventTitle}
        onBack={() => navigation.goBack()}
        snapAnim={isNonNumbered || !date.hasNumberedSeats ? undefined : snapAnim}
        onLayout={(h) => setHeaderHeight(h)}
        solid={isNonNumbered || !date.hasNumberedSeats}
        onDiscountCodePress={firstCampaign ? () => couponSheetRef.current?.show() : undefined}
        onDateConfirmed={(newDate) => navigation.replace(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date: newDate })}
        selectedSeatCount={selectedSeatIds.size}
        loading={loading || allZonesLocked}
      />
      {loading || allZonesLocked ? (
        <SectionSkeleton />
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
          floorplan={floorplan}
          seatOverview={seatOverview}
          imageSize={imageSize}
          floorplanImageUrl={floorplanImageUrl}
          offers={offers}
          floorplanOffers={floorplanOffers}
          eligibleCodes={eligibleCodes}
          selectedSeatIds={selectedSeatIds}
          setSelectedSeatIds={setSelectedSeatIds}
          snapAnim={snapAnim}
          contentAreaHeight={contentAreaHeight}
          floorplanRenderedHeight={floorplanRenderedHeight}
          onFloorplanLayout={setFloorplanRenderedHeight}
          headerHeight={headerHeight}
          sortByPrice={sortByPrice}
          setSortByPrice={setSortByPrice}
          hasTwoLevelFloorplan={date.hasTwoLevelFloorplan}
          onOfferTap={handleOfferTap}
          onSubmitOverview={handleSubmitOverview}
          onDiscountOverridesChange={handleDiscountOverridesChange}
          reserving={reserving}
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
