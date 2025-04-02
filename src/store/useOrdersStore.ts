import { EntertainmentOrder, Entity, FerryOrder } from 'types/orders';
import { create } from 'zustand';

type OrdersStore = {
  seasonTickets: number;
  activeTickets: Entity<EntertainmentOrder | FerryOrder>;
  setActiveTickets: (tick: EntertainmentOrder | FerryOrder) => void;
  selectedOrderUrl: string;
  pastTickets: Entity<EntertainmentOrder | FerryOrder>;
  setPastTickets: (tick: EntertainmentOrder | FerryOrder) => void;
  setSelecteOrderUrl: (selectedOrderUrl: string) => void;
};

export const useOrdersStore = create<OrdersStore>()((set) => ({
  seasonTickets: 0,
  activeTickets: { byId: {}, allIds: [] },
  setActiveTickets: (tick) => set({ activeTickets: tick }),
  pastTickets: { byId: {}, allIds: [] },
  setPastTickets: (tick) => set({ pastTickets: tick }),
  selectedOrderUrl: '',
  setSelecteOrderUrl: (url) => set({ selectedOrderUrl: url }),
}));
