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

import { useUserStore, useEventDetailsStore, useReservationStore, useSectionPickerStore } from '@store';
import { getSectionSeatsOverview } from '../../api/teller';
import { useOfferActions } from './helpers/useOfferActions';

import NativeBookingHeader from './components/NativeBookingHeader';
import SectionSkeleton from './components/SectionSkeleton';
import SectionPicker from './components/SectionPicker';
import CouponSheet, { CouponSheetRef } from './components/CouponSheet';
import NonNumberedSheet from './components/NonNumberedSheet';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../mappings/getEventDetails';
import type { SectionOffer } from '../../types/ticketing';
import type { SeatOverview } from '../../utils/tellerParser';
import { NATIVE_BOOKING_ROUTES } from '../../constants/routes';

type Props = {
  route: { params: { date: MappedEventDate; offer: SectionOffer } };
};

const MAX_QUANTITY_FALLBACK = 10;
const EMPTY_CODES = new Set<number>();

const TwoLevelSeatScreen: React.FC<Props> = ({ route }) => {
  const { date, offer } = route.params;
  const navigation = useNavigation<any>();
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

  // Section seat grid
  const [seatOverview, setSeatOverview] = useState<SeatOverview | null>(null);
  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<number>>(new Set());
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

  const snapAnim = useRef(new RNAnimated.Value(0)).current;
  // Native-driven twin of snapAnim: the header only animates transforms/opacities.
  const headerSnapAnim = useRef(new RNAnimated.Value(0)).current;
  // Currently active offer — starts as the tapped section, may change via pricezone switch
  const currentOfferRef = useRef<SectionOffer>(offer);
  const [contentAreaHeight, setContentAreaHeight] = useState(0);
  const [floorplanRenderedHeight, setFloorplanRenderedHeight] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const [sortByPrice, setSortByPrice] = useState(false);
  const campaigns = useEventDetailsStore((s) => s.campaigns);
  const couponSheetRef = useRef<CouponSheetRef>(null);
  const firstCampaign = campaigns[0] ?? null;

  const allZonesLocked = !loading && availability != null && availability.zones.length === 0 && !activatedCoupon;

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
    handleSubmitOverview,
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
        snapAnim={headerSnapAnim}
        onLayout={(h) => setHeaderHeight(h)}
        solid={false}
        onDiscountCodePress={firstCampaign ? () => couponSheetRef.current?.show() : undefined}
        onDateConfirmed={(newDate) => navigation.replace(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date: newDate })}
        selectedSeatCount={selectedSeatIds.size}
        loading={loading || allZonesLocked}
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
          floorplanImageUrl={null}
          offers={offers}
          floorplanOffers={floorplanOffers}
          eligibleCodes={EMPTY_CODES}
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
          hasTwoLevelFloorplan
          onOfferTap={handleOfferTap}
          onSubmitOverview={() => handleSubmitOverview(selectedSeatIds, currentOfferRef.current)}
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
