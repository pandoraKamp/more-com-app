import { create } from 'zustand';
import { fetchCategories, fetchEvents, fetchFavorites, fetchVenues } from '../api/mockData'; // Simulated API
import { mapCategoriesData, mapEventData, mapVenueData } from '../mappings/getEvents';

const useEventStore = create((set, get) => ({
  categories: {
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
  favorites: [],
  categoryEventMapping: {},
  loading: true,
  error: null,

  fetchData: async ({ country }: { country: 'string' }) => {
    set({ loading: true, error: null });
    try {
      const { categories } = await fetchCategories();
      const normalizedCategories = await mapCategoriesData(categories);
      const events = await fetchEvents(country);
      const normalizedEvents = mapEventData(events);
      const favorites = await fetchFavorites();
      const venues = await fetchVenues();
      const normalizedVenues = mapVenueData(venues);

      set({
        categories: normalizedCategories,
        events: normalizedEvents,
        venues: normalizedVenues,
        loading: false,
        favorites: favorites,
      });
    } catch (error) {
      console.log({ error });
      set({ error: 'Failed to fetch data', loading: false });
    }
  },
}));

export default useEventStore;
