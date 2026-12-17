import { useCallback, useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import Toast, { type ToastShowParams } from 'react-native-toast-message';

import {
  reserveBestSeats,
  reserveBestSeatsGroups,
  reserveSeatList,
  reserveSeats,
  type BestSeatsGroup,
} from '../../../api/nativeTicketing';
import { getSectionSeatsOverview } from '../../../api/teller';
import { useUserStore, useSectionPickerStore } from '@store';
import type { CartEntry } from '../../../store/useSectionPickerStore';
import { autoSelectSeats, cartEntriesForSection, cartSeatIdsForOffer, isUnnumberedOffer } from './floorplanHelper';

import { RESERVATION_ROUTES, NATIVE_BOOKING_ROUTES } from '../../../constants/routes';
import type { SectionOffer, Discount } from '../../../types/ticketing';
import type { MappedEventDate } from '../../../types/eventDetails';
import { HomeToastTypes } from '../../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

/**
 * Shows the reserve failure as a toast. Toast.show needs a config object (a plain string shows nothing).
 * Uses the backend's message (HttpError body: { Message }) when there is one, not axios's
 * "Request failed with status code …".
 */
const showReserveError = (e: any) => {
  const data = e?.response?.data;
  const apiMessage = typeof data === 'object' ? data?.Message ?? data?.message : undefined;
  const fallback = HomeToastTypes[TOAST_TYPES.ERROR];
  Toast.show({ ...fallback, text1: apiMessage || fallback.text1 } as ToastShowParams);
};

/** Tickets of one discount chosen in NonNumberedSheet. */
export type NonNumberedPick = { discount: Discount; quantity: number };

export function useOfferActions(date: MappedEventDate) {
  const navigation = useNavigation<any>();
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');
  const {
    resolvedGuid,
    availability,
    seatOverview,
    floorplan,
    floorplanOffers,
    offers,
    quantities,
    setCartSeatIds,
    registerCartEntries,
    setCartDiscountOverride,
  } = useSectionPickerStore();

  const [reserving, setReserving] = useState(false);
  const [nonNumberedOffer, setNonNumberedOffer] = useState<SectionOffer | null>(null);
  const discountOverridesRef = useRef<Record<number, Discount>>({});

  const handleDiscountOverridesChange = useCallback((overrides: Record<number, Discount>) => {
    discountOverridesRef.current = overrides;
  }, []);

  const handleOfferTap = useCallback(
    (offer: SectionOffer) => {
      if (reserving) return;
      if (!isUnnumberedOffer(offer, availability)) {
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
    async (offer: SectionOffer, picks: NonNumberedPick[]) => {
      /**
       * Floorplan venues, like the web seat map: the section's best seats are picked
       * for each discount and added to the shared cart, to be reserved with the rest
       * of it in one /reserve. Replaces what the cart held for this section and zone,
       * so the sheet can edit it (nothing chosen = removed). 'unlisted' when the
       * section's seats aren't listed for this zone (nothing to pick from), 'short'
       * when too few are free (the cart is then left as it was).
       */
      const addNonNumberedToCart = async (chosen: NonNumberedPick[]): Promise<'added' | 'short' | 'unlisted'> => {
        const { cartSeatIds, cartEntries } = useSectionPickerStore.getState();
        const previous = cartSeatIdsForOffer(offer, cartSeatIds, cartEntries);
        const replace = (added: number[]) =>
          setCartSeatIds((prev) => {
            const next = new Set(prev);
            previous.forEach((id) => next.delete(id));
            added.forEach((id) => next.add(id));
            return next;
          });
        if (chosen.length === 0) {
          replace([]);
          return 'added';
        }

        const sectionCode = offer.section.sectionCode;
        const overview = await getSectionSeatsOverview(resolvedGuid, sectionCode, availability?.seatSize ?? 10);
        if (!overview.seats.some((s) => s.zoneId === offer.zone.id && s.seatId !== 0)) return 'unlisted';
        // This section's previous picks are free to be picked again
        const taken = new Set([...cartSeatIds].filter((id) => !previous.includes(id)));
        const picked: { seatId: number; discount: Discount }[] = [];
        for (const { discount, quantity } of chosen) {
          const ids = autoSelectSeats(overview, offer.zone.id, quantity, taken);
          if (ids.length < quantity) return 'short';
          ids.forEach((seatId) => {
            taken.add(seatId);
            picked.push({ seatId, discount });
          });
        }
        registerCartEntries(cartEntriesForSection(overview, floorplanOffers, sectionCode));
        picked.forEach(({ seatId, discount }) => setCartDiscountOverride(seatId, discount));
        replace(picked.map((p) => p.seatId));
        return 'added';
      };

      const selected = picks.filter((p) => p.quantity > 0);
      // On a floorplan an empty choice is an edit that empties the section's cart lines
      if (reserving || (selected.length === 0 && !floorplan)) return;
      setReserving(true);
      try {
        if (floorplan) {
          const outcome = await addNonNumberedToCart(selected);
          if (outcome === 'added') setNonNumberedOffer(null);
          if (outcome !== 'unlisted') return;
        }
        // No seats to pick from (no floorplan, or the section's seats aren't listed):
        // the tickets can only be reserved directly.
        const result = await reserveBestSeats(
          {
            eventGuid: resolvedGuid,
            zoneId: offer.zone.id,
            seatTypeId: offer.zoneSection.seatTypeId,
            discountId: offer.discount.id,
            quantity: 0,
            discounts: selected.map((p) => ({ discountId: p.discount.id, quantity: p.quantity })),
          },
          lang,
        );
        setNonNumberedOffer(null);
        navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
          reservationId: result.reservationId,
          sourceStack: 'home',
        });
      } catch (e) {
        console.log({ e });
        showReserveError(e);
      } finally {
        setReserving(false);
      }
    },
    [
      reserving,
      floorplan,
      resolvedGuid,
      availability,
      floorplanOffers,
      lang,
      navigation,
      setCartSeatIds,
      registerCartEntries,
      setCartDiscountOverride,
    ],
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
      } catch (e) {
        console.log({ e });
        showReserveError(e);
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
      } catch (e) {
        console.log({ e });
        showReserveError(e);
      } finally {
        setReserving(false);
      }
    },
    [reserving, availability, seatOverview, floorplanOffers, resolvedGuid, lang, navigation],
  );

  const handleSubmitNonNumbered = useCallback(async () => {
    if (reserving) return;
    // One reservation for everything: tickets grouped by zone x section, each group with its
    // discounts (several discounts of one zone are separate rows, see offersPerDiscountFlat).
    // Reserving row by row made one reservation per row and only opened the first.
    const groups = new Map<string, BestSeatsGroup>();
    for (const offer of offers) {
      const qty = quantities[offer.key] ?? 0;
      if (qty === 0) continue;
      const key = `${offer.zone.id}-${offer.zoneSection.seatTypeId}`;
      const group = groups.get(key) ?? { zoneId: offer.zone.id, seatTypeId: offer.zoneSection.seatTypeId, discounts: [] };
      group.discounts.push({ discountId: offer.discount.id, quantity: qty });
      groups.set(key, group);
    }
    if (groups.size === 0) return;

    setReserving(true);
    try {
      const result = await reserveBestSeatsGroups(resolvedGuid, [...groups.values()], lang);
      navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
        reservationId: result.reservationId,
        sourceStack: 'home',
      });
    } catch (e) {
      console.log({ e });
      showReserveError(e);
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
