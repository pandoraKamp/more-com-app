import { create } from 'zustand';
import { fetchNormalizedData } from '../api/mockData'; // Simulated API

const useEventStore = create((set, get) => ({
  categories: {
    entities: {},
    ids: [],
  },
  events: {
    entities: {},
    ids: [],
  },
  categoryEventMapping: {},
  loading: false,
  error: null,

  fetchData: async () => {
    set({ loading: true, error: null });
    try {
      const { categories, events, categoryEventMapping } = await fetchNormalizedData();
      set({
        categories: {
          entities: categories.entities,
          ids: categories.ids,
        },
        events: {
          entities: events.entities,
          ids: events.ids,
        },
        categoryEventMapping,
        loading: false,
      });
    } catch (error) {
      set({ error: 'Failed to fetch data', loading: false });
    }
  },

  getEventsByCategory: (categoryId: number) => {
    const categoryEventIds = get().categoryEventMapping[categoryId] || [];
    return categoryEventIds.map((eventId: number) => get().events.entities[eventId]);
  },

  getCategories: () => {
    const categories = get().categories;
    return categories.ids.map((id) => categories.entities[id]);
  },

  getAllEvents: () => {
    const events = get().events;
    return events.ids.map((id) => events.entities[id]);
  },
}));

export default useEventStore;
