import React from 'react';
import { create } from 'zustand';
import { reactotronZustand } from '../config/ReactotronZustand';
import type { EventAvailability, Floorplan, SectionOffer } from '../types/ticketing';
import type { SeatOverview } from '../utils/tellerParser';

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

type SectionPickerStore = SessionData & {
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
      reset: () => set(initialState),
    }),
    'Section Picker Store',
  ),
);
