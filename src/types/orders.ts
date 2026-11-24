import { ORDER_STATUS, ORDER_TYPE } from '../constants/orders';

export type Entity<Type> = {
  byId: Type;
  allIds: string[];
};

export type EntertainmentOrder = {
  id: string;
  type: typeof ORDER_TYPE.ENTERTAINMENT;
  status: typeof ORDER_STATUS;
  tickets: number;
  products: number;
  imageUrl: string;
  title: string;
  date: Date;
  venue: string;
  isSeasonTicket: boolean;
  isShared: boolean;
  sharedBy: string;
  orderHistoryPath: string;
};

export type FerryOrder = {
  id: string;
  type: typeof ORDER_TYPE.FERRY;
  status: typeof ORDER_STATUS;
  outboundDeparturePort: string;
  inboundDeparturePort: string;
  outboundArrivalPort: string;
  inboundArrivalPort: string;
  outboundDepartureName: string;
  inboundDepartureName: string;
  outboundArrivalName: string;
  inboundArrivalName: string;
  outboundDepartureDate: Date;
  inboundDepartureDate: Date;
  passengers: number;
  vehicles: number;
  outboundCompanyName: string;
  outboundCompanyCode: string;
  inboundCompanyName: string;
  inboundCompanyCode: string;
  orderHistoryPath: string;
};

export type EntertainmentOrderDTO = {
  orderId: string;
  title: string;
  orderDetailsPath: string;
  eventDate: string;
  orderStatus: 'CO' | 'CN' | 'IN' | 'PE';
  venue: string;
  numberOfTickets: number;
  numberOfProducts: number;
  numberOfDeletedTickets: number;
  numberOfDeletedProducts: number;
  featuredImage: string;
  isSeasonTicket: boolean;
  dateCreated: string;
  isShared?: boolean;
  sharedBy?: string;
};

export type FerryOrderDTO = {
  orderId: string;
  outboundDeparturePort: string;
  inboundDeparturePort: string;
  outboundArrivalPort: string;
  inboundArrivalPort: string;
  outboundDepartureName: string;
  inboundDepartureName: string;
  outboundArrivalName: string;
  inboundArrivalName: string;
  outboundDepartureDate: string;
  inboundDepartureDate: string;
  numberOfPassengers: number;
  numberOfVehicles: number;
  outboundCompanyName: string;
  outboundCompanyCode: string;
  inboundCompanyName: string;
  inboundCompanyCode: string;
  orderHistoryPath: string;
  isCancelled: boolean;
  dateCreated: string;
  eventDate: string;
};
