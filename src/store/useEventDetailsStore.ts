import { create } from 'zustand';
import type { MappedEventContent, MappedEventDate, MappedEventMedia, MappedEventOrganizer } from '../api/getEventDetails';

type EventDetailsStore = {
  content: MappedEventContent | null;
  dates: MappedEventDate[];
  media: MappedEventMedia | null;
  organizers: MappedEventOrganizer[];
  isLoading: boolean;
  error: string | null;

  setContent: (content: MappedEventContent) => void;
  setDates: (dates: MappedEventDate[]) => void;
  setMedia: (media: MappedEventMedia) => void;
  setOrganizers: (organizers: MappedEventOrganizer[]) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
};

const initialState: Pick<EventDetailsStore, 'content' | 'dates' | 'media' | 'organizers' | 'isLoading' | 'error'> = {
  content: null,
  dates: [],
  media: null,
  organizers: [],
  isLoading: false,
  error: null,
};

export const useEventDetailsStore = create<EventDetailsStore>((set) => ({
  ...initialState,
  setContent: (content) => set({ content }),
  setDates: (dates) => set({ dates }),
  setMedia: (media) => set({ media }),
  setOrganizers: (organizers) => set({ organizers }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}));
