import { create } from 'zustand';
import type {
  MappedEventArtist,
  MappedEventContent,
  MappedEventDate,
  MappedEventMedia,
  MappedEventOrganizer,
} from '../types/eventDetails';
import type { Campaign } from '../types/ticketing';

export type EventDatesLocationFilterState = {
  venueIds: string[];
  cityNames: string[];
  /** "Near me" selected — venues come from useNearbyEvents. */
  nearMe: boolean;
};

export type EventDatesAppliedFilters = EventDatesLocationFilterState & {
  dateRange: { start: string | null; end: string | null };
};

type EventDetailsStore = {
  content: MappedEventContent | null;
  dates: MappedEventDate[];
  media: MappedEventMedia | null;
  organizers: MappedEventOrganizer[];
  artists: MappedEventArtist[];
  isLoading: boolean;
  error: string | null;
  eventDatesFilterPending: EventDatesLocationFilterState;
  eventDatesAppliedFilters: EventDatesAppliedFilters;
  campaigns: Campaign[];
  venueLongitude: string | null;
  venueLatitude: string | null;
  setVenueLongitude: (longitude: string | null) => void;
  setVenueLatitude: (latitude: string | null) => void;
  setContent: (content: MappedEventContent) => void;
  setDates: (dates: MappedEventDate[]) => void;
  setMedia: (media: MappedEventMedia) => void;
  setOrganizers: (organizers: MappedEventOrganizer[]) => void;
  setArtists: (artists: MappedEventArtist[]) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setEventDatesFilterPending: (filter: EventDatesLocationFilterState) => void;
  setEventDatesAppliedFilters: (filters: EventDatesAppliedFilters) => void;
  setCampaigns: (campaigns: Campaign[]) => void;
  reset: () => void;
};

const initialState: Pick<
  EventDetailsStore,
  | 'content'
  | 'dates'
  | 'media'
  | 'organizers'
  | 'artists'
  | 'isLoading'
  | 'error'
  | 'eventDatesFilterPending'
  | 'eventDatesAppliedFilters'
  | 'campaigns'
  | 'venueLongitude'
  | 'venueLatitude'
> = {
  content: null,
  dates: [],
  media: null,
  organizers: [],
  artists: [],
  isLoading: false,
  error: null,
  eventDatesFilterPending: { venueIds: [], cityNames: [], nearMe: false },
  eventDatesAppliedFilters: { venueIds: [], cityNames: [], nearMe: false, dateRange: { start: null, end: null } },
  campaigns: [],
  venueLongitude: null,
  venueLatitude: null,
};

export const useEventDetailsStore = create<EventDetailsStore>((set) => ({
  ...initialState,
  setVenueLongitude: (longitude) => set({ venueLongitude: longitude }),
  setVenueLatitude: (latitude) => set({ venueLatitude: latitude }),
  setContent: (content) => set({ content }),
  setDates: (dates) => set({ dates }),
  setMedia: (media) => set({ media }),
  setOrganizers: (organizers) => set({ organizers }),
  setArtists: (artists) => set({ artists }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setEventDatesFilterPending: (eventDatesFilterPending) => set({ eventDatesFilterPending }),
  setEventDatesAppliedFilters: (eventDatesAppliedFilters) => set({ eventDatesAppliedFilters }),
  setCampaigns: (campaigns) => set({ campaigns }),
  reset: () => set(initialState),
}));
