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

export const mapOrderHistory = (orders: ResponseOrders, isPast: boolean = false) => {
  let entertainmentOrders = { byId: {}, allIds: [] };
  let ferryOrders = { byId: {}, allIds: [] };
  let seasonTickets = { byId: {}, allIds: [] };

  if (orders.entertainment.length > 0) {
    if (isPast) {
      // For past orders: map ALL entertainment orders together (no separation)
      entertainmentOrders = mapEntertainmentOrders(orders.entertainment, null);
    } else {
      // For active orders: separate regular and season tickets
      entertainmentOrders = mapEntertainmentOrders(orders.entertainment, false);
      seasonTickets = mapEntertainmentOrders(orders.entertainment, true);
    }
  }
  if (orders.ferry.length > 0) ferryOrders = mapFerryOrders(orders.ferry);

  const combinedById = { ...entertainmentOrders.byId, ...ferryOrders.byId };
  const combinedIds = [...entertainmentOrders.allIds, ...ferryOrders.allIds];

  // Sort all orders by event date
  const sortedIds = combinedIds.sort((a, b) => {
    const orderA = combinedById[a];
    const orderB = combinedById[b];

    const dateA = new Date(orderA.eventDate);
    const dateB = new Date(orderB.eventDate);

    // For past orders: oldest first (dateA - dateB)
    // For active orders: newest first (dateB - dateA)
    return isPast ? dateB.getTime() - dateA.getTime() : dateA.getTime() - dateB.getTime();
  });

  // Sort season tickets by event date (only for active orders)
  const sortedSeasonIds = seasonTickets.allIds.sort((a, b) => {
    const orderA = seasonTickets.byId[a];
    const orderB = seasonTickets.byId[b];

    const dateA = new Date(orderA.eventDate);
    const dateB = new Date(orderB.eventDate);

    // For past orders: oldest first (dateA - dateB)
    // For active orders: newest first (dateB - dateA)
    return isPast ? dateA.getTime() - dateB.getTime() : dateB.getTime() - dateA.getTime();
  });

  return {
    regularOrders: {
      byId: combinedById,
      allIds: sortedIds,
    },
    seasonTickets: {
      byId: seasonTickets.byId,
      allIds: sortedSeasonIds,
    },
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
  includeSeason: boolean | null,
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
    // If includeSeason is null, include ALL orders
    // If includeSeason is true, only include season tickets
    // If includeSeason is false, exclude season tickets
    if (includeSeason !== null) {
      if (includeSeason && !order.isSeasonTicket) return;
      if (!includeSeason && order.isSeasonTicket) return;
    }

    // Create unique ID by prefixing with type to avoid conflicts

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
        eventDate: order.eventDate,
        venue: order.venue,
        isSeasonTicket: order.isSeasonTicket,
        orderHistoryPath: order.orderDetailsPath,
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
        eventDate: order.eventDate,
        passengers: order.numberOfPassengers,
        vehicles: order.numberOfVehicles,
        outboundCompanyName: order.outboundCompanyName,
        outboundCompanyCode: order.outboundCompanyCode,
        inboundCompanyName: order.inboundCompanyName,
        inboundCompanyCode: order.inboundCompanyCode,
        orderHistoryPath: order.orderHistoryPath,
      },
    };
    finalOrders.allIds = [...finalOrders.allIds, order.orderId];
  });
  return finalOrders;
};
