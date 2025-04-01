import { create } from 'zustand';

type OrdersStore = {
  selectedOrderUrl: string;
  setSelecteOrderUrl: (selectedOrderUrl: string) => void;
};

export const useOrdersStore = create<OrdersStore>()((set) => ({
  selectedOrderUrl: '',
  setSelecteOrderUrl: (url) => set({ selectedOrderUrl: url }),
}));
