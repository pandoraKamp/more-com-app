import React, { createContext, useContext } from 'react';

import type { SeatOverview } from '../../../utils/tellerParser';
import type { EventAvailability, Floorplan, SectionOffer } from '../../../types/ticketing';
import type { useSectionPickerState } from './useSectionPickerState';
import type { FlyToBag } from './useFlyToBag';

/**
 * Screen-scoped state for SectionPicker and the components it renders, so they
 * read what they need instead of SectionPicker forwarding it as props.
 *
 * Scoped to one SectionPicker instance (not the global store): SectionPickerScreen
 * and TwoLevelSeatScreen are both mounted at once, each with its own seats.
 *
 * Split in two so the event data, which only changes when it's (re)loaded, keeps
 * a stable identity while the booking state changes with every interaction.
 * Memoized hot components (SeatGrid, SectionOfferRow, thumbnails) must keep
 * taking props, never read these contexts.
 */

/** The event as loaded: availability, venue geometry and offers. */
export type EventData = {
  availability: EventAvailability;
  currencySymbol: string;
  floorplan: Floorplan | null;
  imageSize: { width: number; height: number } | null;
  floorplanImageUrl: string | null;
  /** One row per section (the drawer list). */
  offers: SectionOffer[];
  /** Every zone x section pair — per-seat price/zone lookups. */
  floorplanOffers: SectionOffer[];
  seatOverview: SeatOverview | null;
  /** Floorplan sections that can be tapped. */
  eligibleCodes: Set<number>;
  hasTwoLevelFloorplan: boolean;
  reserving: boolean;
  /** "Find my seats" filters are active: `offers` holds only the matching sections. */
  sectionsFiltered: boolean;
};

/** Selection, cart and drawer state, plus the screen's actions. */
export type BookingState = ReturnType<typeof useSectionPickerState> & {
  selectedSeatIds: Set<number>;
  sortByPrice: boolean;
  toggleSort: () => void;
  /** A section was tapped (floorplan polygon or list row) — the screen decides where it goes. */
  onOfferTap: (offer: SectionOffer) => void;
  onSubmit: () => void;
  flyToBag: FlyToBag;
};

const EventDataContext = createContext<EventData | null>(null);
const BookingContext = createContext<BookingState | null>(null);

export const SectionPickerProvider: React.FC<{
  eventData: EventData;
  booking: BookingState;
  children: React.ReactNode;
}> = ({ eventData, booking, children }) => (
  <EventDataContext.Provider value={eventData}>
    <BookingContext.Provider value={booking}>{children}</BookingContext.Provider>
  </EventDataContext.Provider>
);

export function useEventData(): EventData {
  const value = useContext(EventDataContext);
  if (!value) throw new Error('useEventData must be used inside SectionPicker');
  return value;
}

export function useBooking(): BookingState {
  const value = useContext(BookingContext);
  if (!value) throw new Error('useBooking must be used inside SectionPicker');
  return value;
}
