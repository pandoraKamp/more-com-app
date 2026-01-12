import { EntertainmentOrder, Entity, FerryOrder } from 'types/orders';
import { create } from 'zustand';

import {
  OrderDetails,
  OrderTicket,
  OrderProduct,
  OrderProducersInfo,
  OrderPayment,
  StreamingInfo,
  OrderStatusInfo,
  EventProperties,
} from 'types/orderDetails';

type OrdersStore = {
  seasonTickets: Entity<EntertainmentOrder>;
  setSeasonTickets: (tick: EntertainmentOrder | FerryOrder) => void;
  activeTickets: Entity<EntertainmentOrder | FerryOrder>;
  setActiveTickets: (tick: EntertainmentOrder | FerryOrder) => void;
  selectedOrderUrl: string;
  pastTickets: Entity<EntertainmentOrder | FerryOrder>;
  setPastTickets: (tick: EntertainmentOrder | FerryOrder) => void;
  setSelecteOrderUrl: (selectedOrderUrl: string) => void;
  clearUserData: () => void;

  // Order Details state slices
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
  // Clear all order details
  clearOrderDetails: () => void;
};

export const useOrdersStore = create<OrdersStore>()((set) => ({
  seasonTickets: { byId: {}, allIds: [] },
  setSeasonTickets: (tick) => set({ seasonTickets: tick }),
  activeTickets: { byId: {}, allIds: [] },
  setActiveTickets: (tick) => set({ activeTickets: tick }),
  pastTickets: { byId: {}, allIds: [] },
  setPastTickets: (tick) => set({ pastTickets: tick }),
  selectedOrderUrl: '',
  setSelecteOrderUrl: (url) => set({ selectedOrderUrl: url }),

  // Order Details state slices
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

  clearOrderDetails: () =>
    set({
      orderDetails: null,
      orderTickets: [],
      orderProducts: [],
      orderProducers: null,
      orderPayment: null,
      orderStreamingVideo: null,
      orderStatus: null,
      eventProperties: null,
    }),

  clearUserData: () =>
    set({
      seasonTickets: { byId: {}, allIds: [] },
      activeTickets: { byId: {}, allIds: [] },
      pastTickets: { byId: {}, allIds: [] },
      selectedOrderUrl: '',
      orderDetails: null,
      orderTickets: [],
      orderProducts: [],
      orderProducers: null,
      orderPayment: null,
      orderStreamingVideo: null,
      orderStatus: null,
      eventProperties: null,
    }),
}));
