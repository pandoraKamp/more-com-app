import Config from 'react-native-config';

import httpClient from './httpClient';
import { logEvent } from '../helpers/analyticsHelper';
import { mapTicketPersonFormFields } from '../mappings/getReservation';
import type { TicketPersonFormField } from '../types/reservation';

export type TicketHolderForm = {
  ticketId: number;
  ticketPrice: number;
  fields: TicketPersonFormField[];
};

export type HolderAttribute = {
  attributeId: string;
  dynamicValue: string;
};

const JSON_HEADERS = { 'Content-Type': 'application/json' };

const holderUrl = (contentId: string, ticketId: number) =>
  `${Config.BASE_URL_HOME_API}/_api/orders/${encodeURIComponent(contentId)}/tickets/${ticketId}/holder`;

/**
 * Logs only the HTTP status and the server's error code: the request and the
 * response may carry the holder's personal data, so neither is ever logged.
 */
const logHolderFailure = (eventName: string, error: any) => {
  const data = error?.response?.data ?? error?.data;
  logEvent(eventName, {
    status: String(error?.response?.status ?? error?.status ?? 'unknown'),
    errorCode: String(data?.errorCode ?? 'unknown'),
  });
};

/**
 * Loads the holder fields of one pending ticket.
 * Endpoint: GET /_api/orders/{contentId}/tickets/{ticketId}/holder
 */
export const getTicketHolderForm = async (contentId: string, ticketId: number): Promise<TicketHolderForm> => {
  try {
    const response = await httpClient.get<any>(holderUrl(contentId, ticketId), { headers: JSON_HEADERS });
    const data = response.data;
    // An empty or waived form must never come from a malformed response, so both keys are required.
    if (!Array.isArray(data?.fields) || typeof data?.ticketPrice !== 'number') {
      throw new Error('Ticket holder form response is missing fields or ticketPrice');
    }
    return {
      ticketId: data.ticketId ?? ticketId,
      ticketPrice: data.ticketPrice,
      fields: mapTicketPersonFormFields(data.fields),
    };
  } catch (error: any) {
    logHolderFailure('ticket_holder_load_failed', error);
    throw error;
  }
};

/**
 * Submits the holder details of one pending ticket; the server answers 204 on success.
 * Endpoint: POST /_api/orders/{contentId}/tickets/{ticketId}/holder
 */
export const saveTicketHolder = async (
  contentId: string,
  ticketId: number,
  attributes: HolderAttribute[],
): Promise<void> => {
  try {
    await httpClient.post(holderUrl(contentId, ticketId), { attributes }, { headers: JSON_HEADERS, skipAuth: true });
  } catch (error: any) {
    logHolderFailure('ticket_holder_save_failed', error);
    throw error;
  }
};
