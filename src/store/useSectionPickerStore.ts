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

type SectionPickerStore = SessionData & {
  quantities: Record<string, number>;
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
};

export const useSectionPickerStore = create<SectionPickerStore>()(
  reactotronZustand(
    (set) => ({
      ...initialState,
      setSession: (data) => set(data),
      setQuantities: (action) => set((state) => ({
        quantities: typeof action === 'function' ? action(state.quantities) : action,
      })),
      reset: () => set(initialState),
    }),
    'Section Picker Store',
  ),
);
