import dayjs from 'dayjs';
import { ORDER_STATUS, ORDER_TYPE } from '../constants/orders';
import { EntertainmentOrder, EntertainmentOrderDTO, Entity, FerryOrder, FerryOrderDTO } from '../types/orders';
import { getSharedShareId } from '../helpers/ticketShareRules';
import { sortOrdersByEventDate } from '../utils/orderSortingHelpers';
import { useUserStore } from '@store';

type ResponseOrders = {
  pagination: {
    currentPage: number;
    maxNumberOfPages: number;
    hasEvent: boolean;
    hasFerry: boolean;
    hasSeason: boolean;
    hasStreaming: boolean;
  };
  entertainment: EntertainmentOrderDTO[];
  ferry: FerryOrderDTO[];
};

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

  // Sort all orders by event date using shared helper
  const sortedIds = sortOrdersByEventDate(combinedIds, combinedById, isPast);

  // Sort season tickets by event date using shared helper (only for active orders)
  const sortedSeasonIds = sortOrdersByEventDate(seasonTickets.allIds, seasonTickets.byId, isPast);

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
  numberOfDeletedTickets,
  numberOfDeletedProducts,
  numberOfProducts,
  numberOfTickets,
}: {
  status: 'CO' | 'CN' | 'IN' | 'PE';
  numberOfDeletedTickets: number;
  numberOfProducts: number;
  numberOfDeletedProducts: number;
  numberOfTickets: number;
}) => {
  const allTicketsDeleted = numberOfDeletedTickets > 0 && numberOfDeletedTickets === numberOfTickets;
  const allProductsDeletedOrNone = numberOfDeletedProducts >= numberOfProducts;

  if (status === 'CN' || (allTicketsDeleted && allProductsDeletedOrNone))
    return ORDER_STATUS.CANCELLED;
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

    // A shared row is keyed by its shareId: the owner's row may carry the same orderId (D11)
    const shareId = order.isShared === true ? getSharedShareId(order.orderDetailsPath) : null;
    const key = shareId ? `shared:${shareId}` : order.orderId;

    finalOrders.byId = {
      ...finalOrders.byId,

      [key]: {
        id: order.orderId,
        type: ORDER_TYPE.ENTERTAINMENT,
        status: getOrderStatus({
          status: order.orderStatus,
          numberOfDeletedTickets: order.numberOfDeletedTickets,
          numberOfProducts: order.numberOfProducts,
          numberOfDeletedProducts: order.numberOfDeletedProducts ?? 0,
          numberOfTickets: order.numberOfTickets,
        }),
        tickets: order.numberOfTickets - order.numberOfDeletedTickets,
        numberOfDeletedTickets: order.numberOfDeletedTickets,
        products: order.numberOfProducts - (order.numberOfDeletedProducts ?? 0),
        imageUrl: `https://www.more.com/getattachment/${order.featuredImage}`,
        title: order.title,
        date: order.eventDate,
        eventDate: order.eventDate,
        venue: order.venue,
        isSeasonTicket: order.isSeasonTicket,
        isShared: order.isShared === true,
        sharedBy: order.sharedBy ?? '',
        orderHistoryPath: order.orderDetailsPath,
      },
    };
    finalOrders.allIds = [...finalOrders.allIds, key];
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
        outboundDeparturePort: order.outboundDeparturePort,
        inboundDeparturePort: order.inboundDeparturePort,
        outboundArrivalPort: order.outboundArrivalPort,
        inboundArrivalPort: order.inboundArrivalPort,
        outboundDepartureName: order.outboundDepartureName,
        inboundDepartureName: order.inboundDepartureName,
        outboundArrivalName: order.outboundArrivalName,
        inboundArrivalName: order.inboundArrivalName,
        outboundDepartureDate: order.outboundDepartureDate,
        inboundDepartureDate: order.inboundDepartureDate,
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
