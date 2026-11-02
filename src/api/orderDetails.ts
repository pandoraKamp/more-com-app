import { useAuthStore, useUserStore } from '@store';
import httpClient from './httpClient';
import Config from 'react-native-config';
import { isAxiosError } from 'axios';
import type {
  OrderDetails,
  OrderTicket,
  OrderProduct,
  OrderPayment,
  StreamingInfo,
  OrderStatusInfo,
  OrderLayoutInfo,
  OrderProducersInfo,
  SeasonEvent,
} from '../types/orderDetails';

/**
 * Fetches complete order details including event info, policies, and metadata
 * Endpoint: GET /api/Orders/get-order-details
 */
export const getOrderDetails = async (contentId: string): Promise<OrderDetails> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    const response = await httpClient.get<OrderDetails>(`${Config.BASE_URL_HOME_API}/_api/orders/get-order-details`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params: {
        contentId,
      },
    });
    return response.data;
  } catch (error: any) {
    console.error('[OrderDetails API] Error fetching order details:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * Fetches all tickets for an order
 * Endpoint: GET /api/Orders/OrderTickets/{contentId}
 */
export const getOrderTickets = async (contentId: string): Promise<OrderTicket[]> => {
  try {
    const response = await httpClient.post<OrderTicket[]>(
      `${Config.BASE_URL_HOME_API}/_api/orders/get-order-tickets`,
      contentId,
      {
        headers: {
          'Content-Type': 'application/json',
        },
        skipAuth: true,
      },
    );
    return response.data;
  } catch (error: any) {
    console.error('[OrderDetails API] Error fetching tickets:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * Fetches all products for an order
 * Endpoint: GET /api/Orders/OrderProducts/{contentId}
 */
export const getOrderProducts = async (contentId: string): Promise<OrderProduct[]> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    const response = await httpClient.post<OrderProduct[]>(
      `${Config.BASE_URL_HOME_API}/_api/orders/get-order-products`,
      contentId,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data;
  } catch (error: any) {
    console.error('[OrderDetails API] Error fetching products:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * Fetches payment and billing information including receipts
 * Endpoint: GET /api/Orders/OrderPayment/{contentId}
 */
export const getOrderPayment = async (contentId: string): Promise<OrderPayment> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    const response = await httpClient.post<OrderPayment>(
      `${Config.BASE_URL_HOME_API}/_api/orders/get-order-payment/`,
      contentId,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data;
  } catch (error: any) {
    console.error('[OrderDetails API] Error fetching payment info:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * Fetches streaming information for streaming events
 * Endpoint: GET /api/Orders/StreamingInfo/{contentId}
 * Only call this if orderDetails.isStreaming === true
 */
export const getStreamingInfo = async (contentId: string): Promise<StreamingInfo> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    const response = await httpClient.post<StreamingInfo>(
      `${Config.BASE_URL_HOME_API}/_api/orders/get-StreamingInfo`,
      contentId,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data;
  } catch (error: any) {
    console.error('[OrderDetails API] Error fetching streaming info:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * Checks the current status of an order
 * Endpoint: GET /api/Orders/OrderStatus/{contentId}
 */
export const getOrderStatus = async (contentId: string): Promise<OrderStatusInfo | null> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    const response = await httpClient.get<OrderStatusInfo>(`${Config.BASE_URL_HOME_API}/_api/orders/get-order-status`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      params: {
        contentId,
      },
    });
    return response.data;
  } catch (error: any) {
    console.error('[OrderDetails API] Error fetching order status:', error.response?.data || error.message);
    // Return null if order not found
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
};

/**
 * Links a vending-machine order to the signed-in user
 * Endpoint: POST /_api/orders/{contentId}/link-user
 */
export const linkOrderToUser = async (contentId: string): Promise<void> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    await httpClient.post(
      `${Config.BASE_URL_HOME_API}/_api/orders/${encodeURIComponent(contentId)}/link-user`,
      undefined,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );
  } catch (error: unknown) {
    console.error(
      '[OrderDetails API] Error linking order to user:',
      isAxiosError(error) ? error.response?.data || error.message : error,
    );
    throw error;
  }
};

/**
 * Fetches producers associated with an order
 * Endpoint: POST /api/playdetails/getProducers
 */
export const getProducers = async (eventGroupCode: string, producerId: number): Promise<OrderProducersInfo | null> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    const response = await httpClient.post<OrderProducersInfo>(
      `${Config.BASE_URL_HOME_API}/_api/playdetails/getProducers`,
      {
        eventGroupCode,
        producerId,
      },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data;
  } catch (error: any) {
    console.error('[OrderDetails API] Error fetching order producers:', error.response?.data || error.message);
    // Return null if order not found
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
};

/**
 * Fetches event properties associated with an order
 * Endpoint: POST /api/playdetails/getEventProperties
 */
export const getEventProperties = async (eventId: number): Promise<OrderProducersInfo | null> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    const response = await httpClient.post<OrderProducersInfo>(
      `${Config.BASE_URL_HOME_API}/_api/playdetails/getEventProperties`,
      eventId,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data;
  } catch (error: any) {
    console.error('[OrderDetails API] Error fetching event properties:', error.response?.data || error.message);
    // Return null if order not found
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
};

/**
 * Cancels selected tickets for an order
 * Endpoint: POST /_api/ticket-management/cancel
 * Note: Email validation is handled by the backend using the access token
 */
export const cancelTickets = async ({
  ticketIds,
  orderId,
}: {
  ticketIds: number[];
  orderId: string;
}): Promise<void> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const email = useUserStore.getState().user?.email ?? '';

  if (!ticketIds || ticketIds.length === 0) {
    throw new Error('No ticket IDs provided for cancellation');
  }

  try {
    const response = await httpClient.post<void>(
      `${Config.BASE_URL_HOME_API}/_api/ticket-management/cancel`,
      { ticketIds, orderId, email },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data;
  } catch (error: any) {
    throw error;
  }
};

/**
 * Fetches individual game events for selected season tickets
 * Endpoint: POST /_api/ticket-management/GetSeasonTicketEvents
 */
export const getSeasonTicketEvents = async (ticketIds: number[]): Promise<Omit<SeasonEvent, 'compositeId'>[]> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  try {
    const response = await httpClient.post<Omit<SeasonEvent, 'compositeId'>[]>(
      `${Config.BASE_URL_HOME_API}/_api/ticket-management/GetSeasonTicketEvents`,
      ticketIds,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data;
  } catch (error: any) {
    throw error;
  }
};

/**
 * Releases selected season ticket seats
 * Endpoint: POST /_api/ticket-management/ReleaseSeats
 */
export const releaseSeats = async (
  ticketEvents: { TicketId: number; EventId: number }[],
): Promise<void> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!ticketEvents || ticketEvents.length === 0) {
    throw new Error('No ticket events provided for release');
  }

  try {
    const response = await httpClient.post<void>(
      `${Config.BASE_URL_HOME_API}/_api/ticket-management/ReleaseSeats`,
      { TicketEvents: ticketEvents },
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      },
    );
    return response.data;
  } catch (error: any) {
    throw error;
  }
};

// export const cancelTickets = async ({
//   ticketIds,
//   orderId,
// }: {
//   ticketIds: number[];
//   orderId: string;
// }): Promise<void> => {
//   const accessToken = useAuthStore.getState().tokens?.accessToken;
//   const email = useUserStore.getState().user?.email ?? '';

//   if (!accessToken) {
//     throw new Error('Access token is missing');
//   }

//   if (!ticketIds || ticketIds.length === 0) {
//     throw new Error('No ticket IDs provided for cancellation');
//   }

//   try {
//     const response = await httpClient.post<void>(
//       `https://teller.more.com/web/tickets/cancel`,
//       { ticketIds, orderId, email },
//       {
//         headers: {
//           Authorization: `Bearer ${accessToken}`,
//           'Content-Type': 'application/json',
//           'X-Teller-Api-Key': 'TH7GWAeDKLdV1nmHbvTDpkHRWxBkfr40WU0bGWEvWFV6XbzWxjPHYDZz3i236LIJ5TtDXPiK69IxuBJVxXftZBAmTkrKSNIR0Yx2wSf7fHodcmGsAo6D3FDbBVlufAnx'
//         },
//       },
//     );
//     return response.data;
//   } catch (error: any) {
//     throw error;
//   }
// };

