import Config from 'react-native-config';

import httpClient from './httpClient';
import { logEvent } from '../helpers/analyticsHelper';
import { holderFailureParams, parseTicketHolderForm } from '../mappings/getTicketHolder';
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
 * Loads the holder fields of one pending ticket.
 * Endpoint: GET /_api/orders/{contentId}/tickets/{ticketId}/holder
 */
export const getTicketHolderForm = async (contentId: string, ticketId: number): Promise<TicketHolderForm> => {
  try {
    const response = await httpClient.get<any>(holderUrl(contentId, ticketId), { headers: JSON_HEADERS });
    return parseTicketHolderForm(response.data, ticketId);
  } catch (error: any) {
    logEvent('ticket_holder_load_failed', holderFailureParams(error));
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
    logEvent('ticket_holder_save_failed', holderFailureParams(error));
    throw error;
  }
};
