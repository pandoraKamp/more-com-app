import React from 'react';
import { create } from 'zustand';
import { reactotronZustand } from '../config/ReactotronZustand';
import type { Discount, EventAvailability, Floorplan, SectionOffer } from '../types/ticketing';
import type { OverviewSeat, SeatOverview } from '../utils/tellerParser';

type SessionData = {
  resolvedGuid: string;
  availability: EventAvailability | null;
  seatOverview: SeatOverview | null;
  floorplanOffers: SectionOffer[];
  offers: SectionOffer[];
  floorplan: Floorplan | null;
  imageSize: { width: number; height: number } | null;
};

/** "Find my seats" filters. A null price bound means that side isn't filtered. */
export type SeatFilters = {
  quantity: number;
  priceMin: number | null;
  priceMax: number | null;
  together: boolean;
};

/** A seat picked in a floorplan section, with the zone x section offer it's booked under. */
export type CartEntry = { seat: OverviewSeat; offer: SectionOffer };

/**
 * Cart shared by the floorplan (SectionPickerScreen) and every section's seat grid
 * (TwoLevelSeatScreen): seats from several sections, kept while moving between them.
 */
type SharedCartState = {
  cartSeatIds: Set<number>;
  /** Every seat of the sections opened so far, so seats from other sections can be shown. */
  cartEntries: Record<number, CartEntry>;
  cartDiscountOverrides: Record<number, Discount>;
  setCartSeatIds: React.Dispatch<React.SetStateAction<Set<number>>>;
  registerCartEntries: (entries: Record<number, CartEntry>) => void;
  setCartDiscountOverride: (seatId: number, discount: Discount) => void;
  clearCart: () => void;
};

type SectionPickerStore = SessionData & SharedCartState & {
  quantities: Record<string, number>;
  seatFilters: SeatFilters | null;
  /** Bumped on every apply, so applying the same filters again re-runs the auto-selection. */
  seatFiltersNonce: number;
  setSeatFilters: (filters: SeatFilters | null) => void;
  setSession: (data: Partial<SessionData>) => void;
  setQuantities: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  reset: () => void;
};

const initialState = {
  resolvedGuid: '',
  availability: null as EventAvailability | null,
  seatOverview: null as SeatOverview | null,
  floorplanOffers: [] as SectionOffer[],
  offers: [] as SectionOffer[],
  floorplan: null as Floorplan | null,
  imageSize: null as { width: number; height: number } | null,
  quantities: {} as Record<string, number>,
  seatFilters: null as SeatFilters | null,
  seatFiltersNonce: 0,
  cartSeatIds: new Set<number>(),
  cartEntries: {} as Record<number, CartEntry>,
  cartDiscountOverrides: {} as Record<number, Discount>,
};

export const useSectionPickerStore = create<SectionPickerStore>()(
  reactotronZustand(
    (set) => ({
      ...initialState,
      setSession: (data) => set(data),
      setQuantities: (action) => set((state) => ({
        quantities: typeof action === 'function' ? action(state.quantities) : action,
      })),
      setSeatFilters: (seatFilters) =>
        set((state) => ({ seatFilters, seatFiltersNonce: state.seatFiltersNonce + 1 })),
      setCartSeatIds: (action) =>
        set((state) => ({ cartSeatIds: typeof action === 'function' ? action(state.cartSeatIds) : action })),
      registerCartEntries: (entries) => set((state) => ({ cartEntries: { ...state.cartEntries, ...entries } })),
      setCartDiscountOverride: (seatId, discount) =>
        set((state) => ({ cartDiscountOverrides: { ...state.cartDiscountOverrides, [seatId]: discount } })),
      clearCart: () => set({ cartSeatIds: new Set(), cartEntries: {}, cartDiscountOverrides: {} }),
      reset: () => set(initialState),
    }),
    'Section Picker Store',
  ),
);
