import dayjs from 'dayjs';
import { ORDER_STATUS, ORDER_TYPE } from '../constants/orders';
import { EntertainmentOrder, EntertainmentOrderDTO, Entity, FerryOrder, FerryOrderDTO } from '../types/orders';

type ResponseOrders = {
  Pagination: {
    seasonOrdersCount: number;
    totalOrderCount: number;
    currentPage: number;
  };
  entertainment: EntertainmentOrderDTO[];
  ferry: FerryOrderDTO[];
};

const formatDate = (date: string, format: string) => dayjs(date).format(format);

export const mapOrderHistory = (orders: ResponseOrders) => {
  let entertainmentOrders = { byId: {}, allIds: [] };
  let ferryOrders = { byId: {}, allIds: [] };
  if (orders.entertainment.length > 0) entertainmentOrders = mapEntertainmentOrders(orders.entertainment, false);
  if (orders.ferry.length > 0) ferryOrders = mapFerryOrders(orders.ferry);
  return {
    byId: { ...entertainmentOrders.byId, ...ferryOrders.byId },
    allIds: [...entertainmentOrders.allIds, ...ferryOrders.allIds],
  };
};

const getOrderStatus = ({
  status,
  numberOfTickets,
}: {
  status: 'CO' | 'CN' | 'IN' | 'PE';
  numberOfTickets: number;
}) => {
  if (status === 'CN' || numberOfTickets === 0) return ORDER_STATUS.CANCELLED;
  if (status === 'CO') return ORDER_STATUS.COMPLETED;
  if (status === 'PE') return ORDER_STATUS.PENDING;
  if (status === 'IN') return ORDER_STATUS.IN_PROGRESS;
};

export const mapEntertainmentOrders = (
  orders: EntertainmentOrderDTO[],
  includeSeason: boolean,
): Entity<EntertainmentOrder> => {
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
    if (!includeSeason && order.isSeasonTicket) return;
    finalOrders.byId = {
      ...finalOrders.byId,

      [order.orderId]: {
        id: order.orderId,
        type: ORDER_TYPE.ENTERTAINMENT,
        status: getOrderStatus({ status: order.orderStatus, numberOfTickets: order.numberOfTickets }),
        tickets: order.numberOfTickets,
        products: order.numberOfProducts,
        imageUrl: order.featuredImage,
        title: order.title,
        date: formatDate(order.eventDate, 'D MMM YYYY, HH:mm'),
        venue: order.venue,
        isSeasonTicket: order.isSeasonTicket,
        orderHistoryPath: `https://www.more.com${order.orderDetailsPath}`,
      },
    };
    finalOrders.allIds = [...finalOrders.allIds, order.orderId];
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
      [order.orderId]: {
        id: order.orderId,
        type: ORDER_TYPE.FERRY,
        status: order.isCancelled ? ORDER_STATUS.CANCELLED : ORDER_STATUS.COMPLETED,
        outboundDeparturePort: order.outbountDeparturePort,
        inboundDeparturePort: order.inboundDeparturePort,
        outboundArrivalPort: order.outboundArrivalPort,
        inboundArrivalPort: order.inboundArrivalPort,
        outboundDepartureName: order.outboundDepartureName,
        inboundDepartureName: order.inboundDepartureName,
        outboundArrivalName: order.outboundArrivalName,
        inboundArrivalName: order.inboundArrivalName,
        outboundDepartureDate: formatDate(order.outboundDepartureDate, 'D MMM YYYY, HH:mm'),
        inboundDepartureDate: formatDate(order.inboundDepartureDate, 'D MMM YYYY, HH:mm'),
        passengers: order.numberOfPassengers,
        vehicles: order.numberOfVehicles,
        outboundCompanyName: order.outboundCompanyName,
        outboundCompanyCode: order.outboundCompanyCode,
        inboundCompanyName: order.inboundCompanyName,
        inboundCompanyCode: order.inboundCompanyCode,
        orderHistoryPath: `https://travel.more.com${order.orderHistoryPath}`,
      },
    };
    finalOrders.allIds = [...finalOrders.allIds, order.orderId];
  });
  return finalOrders;
};
