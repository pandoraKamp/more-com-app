import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';

import { fetchCategories, fetchEvents, fetchFavorites, fetchVenues } from '../api/mockData';
import { mapCategoriesData, mapEventData, mapSubcategoriesData, mapVenueData } from '../mappings/getEvents';

const userStorage = new MMKV({
  id: 'token-storage',
  encryptionKey: 'to_be_replaced',
});

const mmkvStorage: StateStorage = {
  setItem: (name, value) => {
    return userStorage.set(name, value);
  },
  getItem: (name) => {
    const value = userStorage.getString(name);
    return value ?? null;
  },
  removeItem: (name) => {
    return userStorage.delete(name);
  },
};

type EventStoreState = {
  categories: {
    byId: Record<string, { name: string; subCategories: string[] }>;
    ids: number[];
  };
  subCategories: {
    byId: Record<string, { name: string; id: number }>;
    ids: number[];
  };
  events: {
    byId: Record<number, any>;
    ids: number[];
  };
  venues: {
    byId: Record<number, any>;
    ids: number[];
  };
  venueAreas: {
    byId: Record<string, { area: string; cityIds: string[] }>;
    ids: string[];
  };
  venueCities: {
    byId: Record<string, { city: string; venueIds: number[]; area: string }>;
    ids: string[];
  };
  tags: string[];
  recentlySearchedEvents: number[];
  setRecentlySearchedEvents: (eventIds: number[]) => void;

  recentlySearchedVenues: number[];
  setRecentlySearchedVenues: (venueIds: number[]) => void;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  selectedKeyWord: string;
  setSelectedKeyWord: (title: string) => void;
  selectedSubCategoryIds: number[];
  setSelectedSubCategoryIds: (ids: number[]) => void;
  addSubCategory: (id: number) => void;
  removeSubCategory: (id: number) => void;
  favorites: string[];
  categoryEventMapping: Record<string, string[]>;
  loading: boolean;
  error: string | null;
  fetchData: (params: { country: string }) => Promise<void>;
};

const useEventStore = create(
  persist(
    (set, get) => ({
      categories: {
        byId: {},
        ids: [],
      },
      subCategories: {
        byId: {},
        ids: [],
      },
      events: {
        byId: {},
        ids: [],
      },
      venues: {
        byId: {},
        ids: [],
      },
      venueAreas: {
        byId: {},
        ids: [],
      },
      venueCities: {
        byId: {},
        ids: [],
      },
      tags: [],
      recentlySearchedEvents: [],
      setRecentlySearchedEvents: (eventIds: number[] | ((prev: number[]) => number[])) =>
        set((state) => ({
          recentlySearchedEvents: typeof eventIds === 'function' ? eventIds(state.recentlySearchedEvents) : eventIds,
        })),
      recentlySearchedVenues: [],
      setRecentlySearchedVenues: (venueIds: number[] | ((prev: number[]) => number[])) =>
        set((state) => ({
          recentlySearchedVenues: typeof venueIds === 'function' ? venueIds(state.recentlySearchedVenues) : venueIds,
        })),
      selectedKeyWord: null,
      setSelectedKeyWord: (title) => set({ selectedKeyWord: title }),
      selectedCity: null,
      setSelectedCity: (city) => set({ selectedCity: city }),
      selectedSubCategoryIds: [],
      setSelectedSubCategoryIds: (ids) => set({ selectedSubCategoryIds: ids }),
      addSubCategory: (id) => {
        const prev = get().selectedSubCategoryIds;
        set({ selectedSubCategoryIds: [id, ...prev] });
      },

      removeSubCategory: (id) => {
        const prev = get().selectedSubCategoryIds;
        set({ selectedSubCategoryIds: prev.filter((sid) => sid !== id) });
      },
      favorites: [],
      categoryEventMapping: {},
      loading: true,
      error: null,

      fetchData: async ({ country }: { country: string }) => {
        set({ loading: true, error: null });
        try {
          const events = await fetchEvents(country);
          const { finalEvents, tags } = mapEventData(events);
          const { categories, subCategories } = await fetchCategories();
          const normalizedCategories = await mapCategoriesData(categories, events);
          const normalizedSubCategories = await mapSubcategoriesData(subCategories, events);
          const favorites = await fetchFavorites();
          const venues = await fetchVenues();
          const { venues: normalizedVenues, venueCities, venueAreas } = mapVenueData(venues);

          set({
            categories: normalizedCategories,
            subCategories: normalizedSubCategories,
            events: finalEvents,
            venues: normalizedVenues,
            loading: false,
            tags,
            venueAreas,
            venueCities,
            favorites: favorites,
          });
        } catch (error) {
          console.log({ error });
          set({ error: 'Failed to fetch data', loading: false });
        }
      },
    }),
    {
      name: 'event-store',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state: EventStoreState) => ({
        recentlySearchedEvents: state.recentlySearchedEvents,
        recentlySearchedVenues: state.recentlySearchedVenues,
      }),
    },
  ),
);

export default useEventStore;
