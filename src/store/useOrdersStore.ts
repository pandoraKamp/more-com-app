import { EntertainmentOrder, Entity, FerryOrder } from 'types/orders';
import { create } from 'zustand';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import { reactotronZustand } from '../config/ReactotronZustand';

import {
  OrderDetails,
  OrderTicket,
  OrderProduct,
  OrderProducersInfo,
  OrderPayment,
  StreamingInfo,
  OrderStatusInfo,
  EventProperties,
  SeasonEvent,
} from 'types/orderDetails';

const ordersStorage = new MMKV({
  id: 'orders-storage',
  encryptionKey: 'to_be_replaced',
});

const mmkvStorage: StateStorage = {
  setItem: (name, value) => {
    return ordersStorage.set(name, value);
  },
  getItem: (name) => {
    const value = ordersStorage.getString(name);
    return value ?? null;
  },
  removeItem: (name) => {
    return ordersStorage.delete(name);
  },
};

type OrdersStore = {
  seasonTickets: Entity<EntertainmentOrder>;
  setSeasonTickets: (tick: Entity<EntertainmentOrder>) => void;
  activeTickets: Entity<EntertainmentOrder | FerryOrder>;
  setActiveTickets: (tick: Entity<EntertainmentOrder | FerryOrder>) => void;
  selectedOrderUrl: string;
  pastTickets: Entity<EntertainmentOrder | FerryOrder>;
  setPastTickets: (tick: Entity<EntertainmentOrder | FerryOrder>) => void;
  setSelecteOrderUrl: (selectedOrderUrl: string) => void;
  clearUserData: () => void;

  // Order Details state slices
  contentId?: string;
  setContentId: (contentId: string) => void;

  orderDetails: OrderDetails | null;
  setOrderDetails: (orderDetails: OrderDetails | null) => void;

  orderTickets: OrderTicket[];
  setOrderTickets: (tickets: OrderTicket[]) => void;

  orderProducts: OrderProduct[];
  setOrderProducts: (products: OrderProduct[]) => void;

  orderProducers: OrderProducersInfo | null;
  setOrderProducers: (producers: OrderProducersInfo | null) => void;

  orderPayment: OrderPayment | null;
  setOrderPayment: (payment: OrderPayment | null) => void;

  orderStreamingVideo: StreamingInfo | null;
  setOrderStreamingVideo: (streaming: StreamingInfo | null) => void;

  orderStatus: OrderStatusInfo | null;
  setOrderStatus: (status: OrderStatusInfo | null) => void;

  eventProperties: EventProperties | null;
  setEventProperties: (properties: EventProperties | null) => void;

  seasonEvents: SeasonEvent[];
  setSeasonEvents: (events: SeasonEvent[]) => void;

  // Clear all order details
  clearOrderDetails: () => void;
};

export const useOrdersStore = create<OrdersStore>()(
  persist(
    reactotronZustand(
      (set) => ({
        seasonTickets: { byId: {}, allIds: [] } as any,
        setSeasonTickets: (tick) => set({ seasonTickets: tick }),
        activeTickets: { byId: {}, allIds: [] } as any,
        setActiveTickets: (tick) => set({ activeTickets: tick }),
        pastTickets: { byId: {}, allIds: [] } as any,
        setPastTickets: (tick) => set({ pastTickets: tick }),
        selectedOrderUrl: '',
        setSelecteOrderUrl: (url) => set({ selectedOrderUrl: url }),

        // Order Details state slices
        contentId: undefined,
        setContentId: (contentId) => set({ contentId }),

        orderDetails: null,
        setOrderDetails: (orderDetails) => set({ orderDetails }),

        orderTickets: [],
        setOrderTickets: (tickets) => set({ orderTickets: tickets }),

        orderProducts: [],
        setOrderProducts: (products) => set({ orderProducts: products }),

        orderProducers: null,
        setOrderProducers: (producers) => set({ orderProducers: producers }),

        orderPayment: null,
        setOrderPayment: (payment) => set({ orderPayment: payment }),

        orderStreamingVideo: null,
        setOrderStreamingVideo: (streaming) => set({ orderStreamingVideo: streaming }),

        orderStatus: null,
        setOrderStatus: (status) => set({ orderStatus: status }),

        eventProperties: null,
        setEventProperties: (properties) => set({ eventProperties: properties }),

        seasonEvents: [],
        setSeasonEvents: (events) => set({ seasonEvents: events }),

        clearOrderDetails: () =>
          set({
            contentId: undefined,
            orderDetails: null,
            orderTickets: [],
            orderProducts: [],
            orderProducers: null,
            orderPayment: null,
            orderStreamingVideo: null,
            orderStatus: null,
            eventProperties: null,
            seasonEvents: [],
          }),

        clearUserData: () => {
          // Clear persisted storage
          ordersStorage.clearAll();
          // Clear state
          set({
            seasonTickets: { byId: {}, allIds: [] } as any,
            activeTickets: { byId: {}, allIds: [] } as any,
            pastTickets: { byId: {}, allIds: [] } as any,
            selectedOrderUrl: '',
            contentId: undefined,
            orderDetails: null,
            orderTickets: [],
            orderProducts: [],
            orderProducers: null,
            orderPayment: null,
            orderStreamingVideo: null,
            orderStatus: null,
            eventProperties: null,
            seasonEvents: [],
            calendarEventsAdded: [],
          });
        },
      }),
      'Orders Store',
    ),
    {
      name: 'orders-store',
      storage: createJSONStorage(() => mmkvStorage),
      onRehydrateStorage: () => {
        console.log('orders hydration starts');
        return (_state, error) => {
          if (error) {
            console.log('an error happened during orders hydration', error);
          } else {
            console.log('orders hydration finished');
          }
        };
      },
      partialize: ({ seasonTickets, activeTickets, pastTickets, calendarEventsAdded }) => ({
        seasonTickets,
        activeTickets,
        pastTickets,
        calendarEventsAdded,
      }),
    },
  ),
);
