import { useCallback, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';

import { reserveBestSeats, reserveSeatList, reserveSeats } from '../../../api/nativeTicketing';
import { useUserStore, useSectionPickerStore } from '@store';
import type { CartEntry } from '../../../store/useSectionPickerStore';

import { RESERVATION_ROUTES, NATIVE_BOOKING_ROUTES } from '../../../constants/routes';
import type { SectionOffer, Discount } from '../../../types/ticketing';
import type { MappedEventDate } from '../../../types/eventDetails';

export function useOfferActions(date: MappedEventDate) {
  const navigation = useNavigation<any>();
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');
  const { resolvedGuid, availability, seatOverview, floorplanOffers, offers, quantities } =
    useSectionPickerStore();

  const [reserving, setReserving] = useState(false);
  const [nonNumberedOffer, setNonNumberedOffer] = useState<SectionOffer | null>(null);
  const discountOverridesRef = useRef<Record<number, Discount>>({});

  const handleDiscountOverridesChange = useCallback((overrides: Record<number, Discount>) => {
    discountOverridesRef.current = overrides;
  }, []);

  const handleOfferTap = useCallback(
    (offer: SectionOffer) => {
      if (reserving) return;
      const isNumbered =
        offer.zoneSection.hasNumberedSeats &&
        !availability?.unnumberedSectionCodes.has(offer.section.sectionCode);

      if (isNumbered) {
        // Any numbered section on a polygon floorplan needs its own seat grid,
        // whether or not the venue is flagged as two-level.
        navigation.navigate(NATIVE_BOOKING_ROUTES.TWO_LEVEL_SEAT, { date, offer });
        return;
      }

      setNonNumberedOffer(offer);
    },
    [availability, resolvedGuid, navigation, reserving, date],
  );

  const handleConfirmNonNumbered = useCallback(
    async (offer: SectionOffer, quantity: number) => {
      if (reserving) return;
      setReserving(true);
      try {
        const result = await reserveBestSeats(
          {
            eventGuid: resolvedGuid,
            zoneId: offer.zone.id,
            seatTypeId: offer.zoneSection.seatTypeId,
            discountId: offer.discount.id,
            quantity,
          },
          lang,
        );
        setNonNumberedOffer(null);
        navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
          reservationId: result.reservationId,
          sourceStack: 'home',
        });
      } catch {
        // error surfaced by parent; no local state here
      } finally {
        setReserving(false);
      }
    },
    [reserving, resolvedGuid, lang, navigation],
  );

  /**
   * Floorplan venues: reserves the shared cart, which can hold seats from several
   * sections — each seat goes with its own section's zone, seat type and discount.
   */
  const handleSubmitCart = useCallback(
    async (seatIds: Set<number>, entries: Record<number, CartEntry>, overrides: Record<number, Discount>) => {
      if (reserving || seatIds.size === 0) return;
      const seatList = [...seatIds].flatMap((seatId) => {
        const entry = entries[seatId];
        if (!entry) return [];
        const discount = overrides[seatId] ?? entry.offer.discount;
        return [
          {
            seatId,
            zoneId: entry.offer.zone.id,
            seatTypeId: entry.offer.zoneSection.seatTypeId,
            discountId: discount.discountId,
          },
        ];
      });
      if (seatList.length === 0) return;

      setReserving(true);
      try {
        const result = await reserveSeatList(resolvedGuid, seatList, lang);
        navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
          reservationId: result.reservationId,
          sourceStack: 'home',
        });
      } catch {
        // handled silently, like handleSubmitOverview
      } finally {
        setReserving(false);
      }
    },
    [reserving, resolvedGuid, lang, navigation],
  );

  const handleSubmitOverview = useCallback(
    async (selectedSeatIds: Set<number>, offerOverride?: SectionOffer) => {
      if (reserving || selectedSeatIds.size === 0 || !availability) return;
      let offer: SectionOffer | undefined = offerOverride;
      if (!offer) {
        if (!seatOverview) return;
        const firstSeat = seatOverview.seats.find((s) => selectedSeatIds.has(s.seatId));
        if (!firstSeat) return;
        offer = floorplanOffers.find((o) => o.zone.id === firstSeat.zoneId);
      }
      if (!offer) return;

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
        navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
          reservationId: result.reservationId,
          sourceStack: 'home',
        });
      } catch {
        // handled silently; could add toast
      } finally {
        setReserving(false);
      }
    },
    [reserving, availability, seatOverview, floorplanOffers, resolvedGuid, lang, navigation],
  );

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
      if (firstId) {
        navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
          reservationId: firstId,
          sourceStack: 'home',
        });
      }
    } catch {
      // handled silently
    } finally {
      setReserving(false);
    }
  }, [offers, quantities, reserving, resolvedGuid, lang, navigation]);

  return {
    reserving,
    nonNumberedOffer,
    setNonNumberedOffer,
    handleDiscountOverridesChange,
    handleOfferTap,
    handleConfirmNonNumbered,
    handleSubmitOverview,
    handleSubmitCart,
    handleSubmitNonNumbered,
  };
}
