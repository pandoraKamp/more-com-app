import { create } from 'zustand';
import type {
  MappedEventArtist,
  MappedEventContent,
  MappedEventDate,
  MappedEventMedia,
  MappedEventOrganizer,
} from '../mappings/getEventDetails';
import type { Campaign } from '../types/ticketing';

type EventDetailsStore = {
  content: MappedEventContent | null;
  dates: MappedEventDate[];
  media: MappedEventMedia | null;
  organizers: MappedEventOrganizer[];
  artists: MappedEventArtist[];
  isLoading: boolean;
  error: string | null;
  eventDatesFilterPending: { venueIds: string[]; cityNames: string[] };
  eventDatesAppliedFilters: {
    venueIds: string[];
    cityNames: string[];
    dateRange: { start: string | null; end: string | null };
  };
  campaigns: Campaign[];

  setContent: (content: MappedEventContent) => void;
  setDates: (dates: MappedEventDate[]) => void;
  setMedia: (media: MappedEventMedia) => void;
  setOrganizers: (organizers: MappedEventOrganizer[]) => void;
  setArtists: (artists: MappedEventArtist[]) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setEventDatesFilterPending: (filter: { venueIds: string[]; cityNames: string[] }) => void;
  setEventDatesAppliedFilters: (filters: { venueIds: string[]; cityNames: string[]; dateRange: { start: string | null; end: string | null } }) => void;
  setCampaigns: (campaigns: Campaign[]) => void;
  reset: () => void;
};

const initialState: Pick<EventDetailsStore, 'content' | 'dates' | 'media' | 'organizers' | 'artists' | 'isLoading' | 'error' | 'eventDatesFilterPending' | 'eventDatesAppliedFilters' | 'campaigns'> = {
  content: null,
  dates: [],
  media: null,
  organizers: [],
  artists: [],
  isLoading: false,
  error: null,
  eventDatesFilterPending: { venueIds: [], cityNames: [] },
  eventDatesAppliedFilters: { venueIds: [], cityNames: [], dateRange: { start: null, end: null } },
  campaigns: [],
};

export const useEventDetailsStore = create<EventDetailsStore>((set) => ({
  ...initialState,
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
