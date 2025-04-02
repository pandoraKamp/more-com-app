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
  OrderId: string;
  Title: string;
  OrderDetailsPath: string;
  EventDate: string;
  OrderStatus: 'CO' | 'CN' | 'IN' | 'PE';
  Venue: string;
  NumberOfTickets: number;
  NumberOfProducts: number;
  FeaturedImage: string;
  IsSeasonTicket: boolean;
  DateCreated: string;
};

export type FerryOrderDTO = {
  OrderId: string;
  OutbountDeparturePort: string;
  InboundDeparturePort: string;
  OutboundArrivalPort: string;
  InboundArrivalPort: string;
  OutboundDepartureName: string;
  InboundDepartureName: string;
  OutboundArrivalName: string;
  InboundArrivalName: string;
  OutboundDepartureDate: string;
  InboundDepartureDate: string;
  NumberOfPassengers: number;
  NumberOfVehicles: number;
  OutboundCompanyName: string;
  OutboundCompanyCode: string;
  InboundCompanyName: string;
  InboundCompanyCode: string;
  OrderHistoryPath: string;
  IsCancelled: boolean;
  DateCreated: string;
};
