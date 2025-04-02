import dayjs from 'dayjs';
import { ORDER_STATUS, ORDER_TYPE } from '../constants/orders';
import { EntertainmentOrder, EntertainmentOrderDTO, Entity, FerryOrder, FerryOrderDTO } from '../types/orders';

type ResponseOrders = {
  Pagination: {
    SeasonTicketsCount: number;
    TotalOrderCount: number;
    CurrentPage: number;
  };
  Entertainment: EntertainmentOrderDTO[];
  Ferry: FerryOrderDTO[];
};

const formatDate = (date: string, format: string) => dayjs(date).format(format);

export const mapOrderHistory = (orders: ResponseOrders) => {
  let entertainmentOrders = { byId: {}, allIds: [] };
  let ferryOrders = { byId: {}, allIds: [] };
  if (orders.Entertainment.length > 0) entertainmentOrders = mapEntertainmentOrders(orders.Entertainment);
  if (orders.Ferry.length > 0) ferryOrders = mapFerryOrders(orders.Ferry);
  return {
    byId: { ...entertainmentOrders.byId, ...ferryOrders.byId },
    allIds: [...entertainmentOrders.allIds, ...ferryOrders.allIds],
  };
};

const getOrderStatus = (status: 'CO' | 'CN' | 'IN' | 'PE') => {
  if (status === 'CO') return ORDER_STATUS.COMPLETED;
  if (status === 'PE') return ORDER_STATUS.PENDING;
  if (status === 'CN') return ORDER_STATUS.CANCELLED;
  if (status === 'IN') return ORDER_STATUS.IN_PROGRESS;
};

export const mapEntertainmentOrders = (orders: EntertainmentOrderDTO[]): Entity<EntertainmentOrder> => {
  if (orders.length === 0)
    return {
      byId: {},
      allIds: [],
    };

  let finalOrders = {
    byId: {},
    allIds: [],
  };

  orders.map((order: EntertainmentOrderDTO) => {
    finalOrders.byId = {
      ...finalOrders.byId,
      [order.OrderId]: {
        id: order.OrderId,
        type: ORDER_TYPE.ENTERTAINMENT,
        status: getOrderStatus(order.OrderStatus),
        tickets: order.NumberOfTickets,
        products: order.NumberOfProducts,
        imageUrl: order.FeaturedImage,
        title: order.Title,
        date: formatDate(order.EventDate, 'D MMM YYYY, HH:mm'),
        venue: order.Venue,
        isSeasonTicket: order.IsSeasonTicket,
        orderHistoryPath: `https://www.more.com${order.OrderDetailsPath}`,
      },
    };
    finalOrders.allIds = [...finalOrders.allIds, order.OrderId];
  });
  return finalOrders;
};

export const mapFerryOrders = (orders: FerryOrderDTO[]): Entity<FerryOrder> => {
  if (orders.length === 0)
    return {
      byId: {},
      allIds: [],
    };

  let finalOrders = {
    byId: {},
    allIds: [],
  };

  orders.map((order: FerryOrderDTO) => {
    finalOrders.byId = {
      ...finalOrders.byId,
      [order.OrderId]: {
        id: order.OrderId,
        type: ORDER_TYPE.FERRY,
        status: order.IsCancelled ? ORDER_STATUS.CANCELLED : ORDER_STATUS.COMPLETED,
        outboundDeparturePort: order.OutbountDeparturePort,
        inboundDeparturePort: order.InboundDeparturePort,
        outboundArrivalPort: order.OutboundArrivalPort,
        inboundArrivalPort: order.InboundArrivalPort,
        outboundDepartureName: order.OutboundDepartureName,
        inboundDepartureName: order.InboundDepartureName,
        outboundArrivalName: order.OutboundArrivalName,
        inboundArrivalName: order.InboundArrivalName,
        outboundDepartureDate: formatDate(order.OutboundDepartureDate, 'D MMM YYYY, HH:mm'),
        inboundDepartureDate: formatDate(order.InboundDepartureDate, 'D MMM YYYY, HH:mm'),
        passengers: order.NumberOfPassengers,
        vehicles: order.NumberOfVehicles,
        outboundCompanyName: order.OutboundCompanyName,
        outboundCompanyCode: order.OutboundCompanyCode,
        inboundCompanyName: order.InboundCompanyName,
        inboundCompanyCode: order.InboundCompanyCode,
        orderHistoryPath: `https://travel.more.com${order.OrderHistoryPath}`,
      },
    };
    finalOrders.allIds = [...finalOrders.allIds, order.OrderId];
  });
  return finalOrders;
};
