import { EntertainmentOrder, Entity, FerryOrder } from 'types/orders';
import { create } from 'zustand';

type OrdersStore = {
  seasonTickets: Entity<EntertainmentOrder>;
  setSeasonTickets: (tick: EntertainmentOrder | FerryOrder) => void;
  pastSeasonTickets: Entity<EntertainmentOrder>;
  setPastSeasonTickets: (tick: EntertainmentOrder | FerryOrder) => void;
  activeTickets: Entity<EntertainmentOrder | FerryOrder>;
  setActiveTickets: (tick: EntertainmentOrder | FerryOrder) => void;
  selectedOrderUrl: string;
  pastTickets: Entity<EntertainmentOrder | FerryOrder>;
  setPastTickets: (tick: EntertainmentOrder | FerryOrder) => void;
  setSelecteOrderUrl: (selectedOrderUrl: string) => void;
  clearUserData: () => void;
};

export const useOrdersStore = create<OrdersStore>()((set) => ({
  seasonTickets: { byId: {}, allIds: [] },
  setSeasonTickets: (tick) => set({ seasonTickets: tick }),
  pastSeasonTickets: { byId: {}, allIds: [] },
  setPastSeasonTickets: (tick) => set({ pastSeasonTickets: tick }),
  activeTickets: { byId: {}, allIds: [] },
  setActiveTickets: (tick) => set({ activeTickets: tick }),
  pastTickets: { byId: {}, allIds: [] },
  setPastTickets: (tick) => set({ pastTickets: tick }),
  selectedOrderUrl: '',
  setSelecteOrderUrl: (url) => set({ selectedOrderUrl: url }),
  clearUserData: () =>
    set({
      seasonTickets: { byId: {}, allIds: [] },
      pastSeasonTickets: { byId: {}, allIds: [] },
      activeTickets: { byId: {}, allIds: [] },
      pastTickets: { byId: {}, allIds: [] },
      selectedOrderUrl: '',
    }),   
}));
