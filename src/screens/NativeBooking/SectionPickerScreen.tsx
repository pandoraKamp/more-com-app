import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated as RNAnimated } from 'react-native';
import Config from 'react-native-config';
import { useNavigation } from '@react-navigation/native';

import { useUserStore, useEventDetailsStore, useReservationStore, useSectionPickerStore } from '@store';
import {
  offersFor,
  offersForFlatTheater,
  offersPerSection,
  offersPerZoneFlat,
  eligibleSectionCodes,
} from '../../utils/tellerParser';
import type { SectionOffer } from '../../types/ticketing';
import { useSectionPickerData } from './helpers/useSectionPickerData';
import { useOfferActions } from './helpers/useOfferActions';

import NativeBookingHeader from './components/NativeBookingHeader';
import SectionSkeleton from './components/SectionSkeleton';
import NonNumberedVenue from './components/NonNumberedVenue';
import SectionPicker from './components/SectionPicker';
import CouponSheet, { CouponSheetRef } from './components/CouponSheet';
import NonNumberedSheet from './components/NonNumberedSheet';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../mappings/getEventDetails';
import { NATIVE_BOOKING_ROUTES } from '../../constants/routes';

type Props = {
  route: { params: { date: MappedEventDate } };
};

const MAX_QUANTITY_FALLBACK = 10;

const SectionPickerScreen: React.FC<Props> = ({ route }) => {
  const { date } = route.params;
  const navigation = useNavigation<any>();
  const eventTitle = useEventDetailsStore((s) => s.content?.title ?? '');
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');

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
  // Native-driven twin of snapAnim: the header only animates transforms/opacities.
  const headerSnapAnim = useRef(new RNAnimated.Value(0)).current;
  const currentOfferRef = useRef<SectionOffer | null>(null);
  const [contentAreaHeight, setContentAreaHeight] = useState(0);
  const [floorplanRenderedHeight, setFloorplanRenderedHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [sortByPrice, setSortByPrice] = useState(false);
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

  const offers = useMemo(() => {
    if (!availability) return [];
    return floorplan
      ? offersPerSection(availability, floorplan.sections, 1, sortByPrice)
      : offersPerZoneFlat(availability, 1, sortByPrice);
  }, [availability, floorplan, sortByPrice]);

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

  // Sync derived data into the store so useOfferActions can read it without prop drilling
  const { setSession, quantities, setQuantities } = useSectionPickerStore();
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
    handleSubmitNonNumbered,
  } = useOfferActions(date);

  const rootBg = snapAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Theme.colors.grey[200], Theme.colors.white],
  });

  return (
    <RNAnimated.View
      style={[styles.root, { backgroundColor: rootBg }]}
      onLayout={(e) => setContentAreaHeight(e.nativeEvent.layout.height)}
    >
      <NativeBookingHeader
        date={date}
        eventTitle={eventTitle}
        onBack={() => navigation.goBack()}
        snapAnim={isNonNumbered || !date.hasNumberedSeats ? undefined : headerSnapAnim}
        onLayout={(h) => setHeaderHeight(h)}
        solid={isNonNumbered || !date.hasNumberedSeats}
        onDiscountCodePress={firstCampaign ? () => couponSheetRef.current?.show() : undefined}
        onDateConfirmed={(newDate) => navigation.replace(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date: newDate })}
        selectedSeatCount={selectedSeatIds.size}
        loading={loading || allZonesLocked}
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
          headerSnapAnim={headerSnapAnim}
          contentAreaHeight={contentAreaHeight}
          floorplanRenderedHeight={floorplanRenderedHeight}
          onFloorplanLayout={setFloorplanRenderedHeight}
          headerHeight={headerHeight}
          sortByPrice={sortByPrice}
          setSortByPrice={setSortByPrice}
          hasTwoLevelFloorplan={date.hasTwoLevelFloorplan}
          onOfferTap={handleOfferTap}
          onSubmitOverview={() => handleSubmitOverview(selectedSeatIds, currentOfferRef.current ?? undefined)}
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
