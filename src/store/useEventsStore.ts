import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';

import {
  CarouselEventEntity,
  Entity,
  EventEntity,
  HomeEventEntity,
  HomeVenueEntity,
  KeywordEntity,
  Result,
  SearchTileEntity,
  VenueEntity,
} from '../types/events';

const userStorage = new MMKV({
  id: 'event-storage',
  encryptionKey: 'to_be_replaced',
});

const mmkvStorage: StateStorage = {
  setItem: (name, value) => {
    try {
      return userStorage.set(name, value);
    } catch (e) {
      console.warn(`[event-store] MMKV setItem failed for key "${name}":`, e);
    }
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
    ids: string[];
  };
  subCategories: {
    byId: Record<string, { name: string; id: number }>;
    ids: string[];
  };
  events: {
    byId: Record<number, any>;
    ids: number[];
  };
  eventSettings: {
    byId: Record<number, any>;
    ids: number[];
  };
  homeEvents: Entity<HomeEventEntity>;
  carouselEvents: Entity<CarouselEventEntity>;
  homeVenues: Entity<HomeVenueEntity>;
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
  selectedTags: string[];
  recentlySearchedEvents: number[];
  recentlySearchedVenues: Result[];
  recentlySearchedArtists: Result[];
  selectedCategory: string;
  selectedMapCategories: string[];
  keyWords: {
    byId: {};
    ids: string[];
  };
  searchTiles: Entity<SearchTileEntity>;
  resetFilters: () => void;
  setKeywords: (keywords: Entity<KeywordEntity>) => void;
  setSearchTiles: (searchTiles: Entity<SearchTileEntity>) => void;
  setSelectedCategory: (categoryId: string) => void;
  setSelectedMapCategories: (categoryIds: string[]) => void;
  setRecentlySearchedEvents: (eventIds: number[]) => void;
  setRecentlySearchedArtists: (artists: Result[] | ((prev: Result[]) => Result[])) => void;
  setHomeEvents: (homeEvents: Entity<HomeEventEntity>) => void;
  setCarouselEvents: (carouselEvents: Entity<CarouselEventEntity>) => void;
  setHomeVenues: (homeVenues: Entity<HomeVenueEntity>) => void;
  setVenueData: ({
    venues,
    venueCities,
    venueAreas,
  }: {
    venues: Entity<VenueEntity>;
    venueCities: Entity<{ city: string; venueIds: number[]; area: string }>;
    venueAreas: Entity<{ area: string; cityIds: string[] }>;
  }) => void;
  setEventGroupData: ({
    events,
    categories,
    subCategories,
    tags,
  }: {
    events: Entity<any>;
    categories: Entity<{ name: string; subCategories: string[] }>;
    subCategories: Entity<{ name: string; id: number }>;
    tags: string[];
  }) => void;
  setEvents: ({ events }: { events: Entity<any> }) => void;
  setEventSettings: ({ eventSettings }: { eventSettings: Entity<any> }) => void;
  setSelectedTags: (tags: string[]) => void;
  setRecentlySearchedVenues: (venues: Result[] | ((prev: Result[]) => Result[])) => void;
  selectedCities: number[];
  setSelectedCities: (cities: number[]) => void;
  selectedKeyWord: string;
  setSelectedKeyWord: (title: string) => void;
  selectedSubCategoryIds: string[];
  setSelectedSubCategoryIds: (ids: string[]) => void;
  isCategoryOptional: boolean;
  setIsCategoryOptional: (isOptional: boolean) => void;
  addSubCategory: (id: string) => void;
  removeSubCategory: (id: string) => void;
  favourites: {
    byId: {};
    ids: number[];
  };
  setFavourites: (favourites: { byId: any; ids: number[] }) => void;
  isFavouritesLoading: boolean;
  setIsFavouritesLoading: (loading: boolean) => void;
  categoryEventMapping: Record<string, string[]>;
  loading: boolean;
  setLoading: (loading: boolean) => void;
  isCategoryFiltering: boolean;
  setIsCategoryFiltering: (isFiltering: boolean) => void;
  error: boolean;
  setError: (error: boolean) => void;
  fetchData: (params: { country: string }) => Promise<void>;
  resetStore: () => void;
  resetFavourites: () => void;
  refetchAllData: () => void;
  setRefetchAllData: (fn: () => void) => void;
  isRefetching: boolean;
  setIsRefetching: (isRefetching: boolean) => void;
  selectedEventGroupCode: string | null;
  setSelectedEventGroupCode: (code: string | null) => void;
  selectedEntityType: 'event' | 'artist';
  setSelectedEntityType: (type: 'event' | 'artist') => void;
  selectedArtistNodeId: number | null;
  setSelectedArtistNodeId: (nodeId: number | null) => void;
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
      eventSettings: {
        byId: {},
        ids: [],
      },
      homeEvents: {
        byId: {},
        ids: [],
      },
      carouselEvents: {
        byId: {},
        ids: [],
      },
      homeVenues: {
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
      selectedTags: [],
      recentlySearchedEvents: [],
      selectedCategory: 'all',
      selectedMapCategories: [],
      keyWords: { byId: {}, ids: [] },
      searchTiles: { byId: {}, ids: [] },
      resetFilters: () =>
        set({
          selectedKeyWord: null,
          selectedTags: [],
          selectedCities: [],
          selectedSubCategoryIds: [],
          isCategoryOptional: false,
        }),
      setKeywords: (keywords) => set({ keyWords: keywords }),
      setSearchTiles: (searchTiles) => set({ searchTiles }),
      setSelectedCategory: (categoryId: string) => set({ selectedCategory: categoryId }),
      setSelectedMapCategories: (categoryIds: string[]) => set({ selectedMapCategories: categoryIds }),
      setHomeEvents: (homeEvents: Entity<HomeEventEntity>) => set({ homeEvents }),
      setCarouselEvents: (carouselEvents: Entity<CarouselEventEntity>) => set({ carouselEvents }),
      setHomeVenues: (homeVenues: Entity<HomeVenueEntity>) => set({ homeVenues }),
      setVenueData: ({ venues, venueCities, venueAreas }) =>
        set(() => ({
          venues,
          venueCities,
          venueAreas,
        })),
      setEventGroupData: ({ events, categories, subCategories, tags }) =>
        set(() => ({
          events,
          categories,
          subCategories,
          tags,
        })),
      setEvents: ({ events }) =>
        set(() => ({
          events,
        })),
      setEventSettings: ({ eventSettings }) =>
        set(() => ({
          eventSettings,
        })),
      setSelectedTags: (selectedTags: string[]) => set({ selectedTags }),
      setRecentlySearchedEvents: (eventIds: number[] | ((prev: number[]) => number[])) =>
        set((state) => ({
          recentlySearchedEvents: typeof eventIds === 'function' ? eventIds(state.recentlySearchedEvents) : eventIds,
        })),
      recentlySearchedVenues: [],
      setRecentlySearchedVenues: (venues: Result[] | ((prev: Result[]) => Result[])) =>
        set((state) => ({
          recentlySearchedVenues: typeof venues === 'function' ? venues(state.recentlySearchedVenues) : venues,
        })),
      recentlySearchedArtists: [],
      setRecentlySearchedArtists: (artists: Result[] | ((prev: Result[]) => Result[])) =>
        set((state) => ({
          recentlySearchedArtists: typeof artists === 'function' ? artists(state.recentlySearchedArtists) : artists,
        })),
      selectedKeyWord: null,
      setSelectedKeyWord: (title) => set({ selectedKeyWord: title }),
      selectedCities: [],
      setSelectedCities: (cities) => set({ selectedCities: cities }),
      selectedSubCategoryIds: [],
      setSelectedSubCategoryIds: (ids) => set({ selectedSubCategoryIds: ids }),
      isCategoryOptional: false,
      setIsCategoryOptional: (isOptional) => set({ isCategoryOptional: isOptional }),
      addSubCategory: (id) => {
        const prev = get().selectedSubCategoryIds;
        if (!prev.includes(id)) {
          set({ selectedSubCategoryIds: [id, ...prev] });
        }
      },

      removeSubCategory: (id) => {
        const prev = get().selectedSubCategoryIds;
        const filtered = prev.filter((sid) => sid !== id);
        if (filtered.length !== prev.length) {
          set({ selectedSubCategoryIds: filtered });
        }
      },
      favourites: { byId: {}, ids: [] },
      isFavouritesLoading: true,
      setIsFavouritesLoading: (loading: boolean) => set({ isFavouritesLoading: loading }),
      setFavourites: (favs: { byId: EventEntity; ids: number[] }) => {
        // Normalize IDs to ensure they're always numbers (handle mixed string/number types)
        const normalizedIds = favs.ids.map((id) => (typeof id === 'string' ? parseInt(id, 10) : id));
        // Remove duplicates using Set
        const uniqueIds = Array.from(new Set(normalizedIds));

        const normalizedFavs = {
          byId: favs.byId,
          ids: uniqueIds,
        };

        set({ favourites: normalizedFavs });
      },
      setLoading: (loading: boolean) => set({ loading }),
      isCategoryFiltering: false,
      setIsCategoryFiltering: (isFiltering: boolean) => set({ isCategoryFiltering: isFiltering }),
      error: false,
      setError: (error: boolean) => set({ error }),
      refetchAllData: () => {},
      setRefetchAllData: (fn: () => void) => set({ refetchAllData: fn }),
      isRefetching: false,
      setIsRefetching: (isRefetching: boolean) => set({ isRefetching }),
      resetStore: () => {
        // Clear persisted storage

        set({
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
          eventSettings: {
            byId: {},
            ids: [],
          },
          homeEvents: {
            byId: {},
            ids: [],
          },
          carouselEvents: {
            byId: {},
            ids: [],
          },
          homeVenues: {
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
          selectedTags: [],
          selectedCategory: 'all',
          selectedMapCategories: [],
          keyWords: { byId: {}, ids: [] },
          searchTiles: { byId: {}, ids: [] },
          selectedKeyWord: null,
          selectedCities: [],
          selectedSubCategoryIds: [],
          loading: true,
          error: null,
        });
      },
      resetFavourites: () => set({ favourites: { byId: {}, ids: [] }, isFavouritesLoading: true }),
      selectedEventGroupCode: null,
      setSelectedEventGroupCode: (code: string | null) => set({ selectedEventGroupCode: code }),
      selectedEntityType: 'event' as 'event' | 'artist',
      setSelectedEntityType: (type: 'event' | 'artist') => set({ selectedEntityType: type }),
      selectedArtistNodeId: null,
      setSelectedArtistNodeId: (nodeId: number | null) => set({ selectedArtistNodeId: nodeId }),
    }),
    {
      name: 'event-store',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state: EventStoreState) => ({
        homeEvents: state.homeEvents,
        carouselEvents: state.carouselEvents,
        events: state.events,
        favourites: state.favourites,
        categories: state.categories,
        subCategories: state.subCategories,
        venues: state.venues,
        venueAreas: state.venueAreas,
        venueCities: state.venueCities,
        homeVenues: state.homeVenues,
        tags: state.tags,
        keyWords: state.keyWords,
        searchTiles: state.searchTiles,
        eventSettings: state.eventSettings,
        recentlySearchedEvents: state.recentlySearchedEvents,
        recentlySearchedVenues: state.recentlySearchedVenues,
        recentlySearchedArtists: state.recentlySearchedArtists,
      }),
    },
  ),
);

export default useEventStore;
