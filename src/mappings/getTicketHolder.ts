import { mapTicketPersonFormFields } from './getReservation';
import type { TicketHolderForm } from '../api/ticketHolder';

/** Maps a holder form answer; an empty or waived form must never come from a malformed response. */
export const parseTicketHolderForm = (data: any, ticketId: number): TicketHolderForm => {
  if (!Array.isArray(data?.fields) || typeof data?.ticketPrice !== 'number') {
    throw new Error('Ticket holder form response is missing fields or ticketPrice');
  }
  return {
    ticketId: data.ticketId ?? ticketId,
    ticketPrice: data.ticketPrice,
    fields: mapTicketPersonFormFields(data.fields),
  };
};

/**
 * The analytics parameters of a failed holder call: only the HTTP status and the server's error code, because the
 * request and the response may carry the holder's personal data.
 */
export const holderFailureParams = (error: any): { status: string; errorCode: string } => {
  const data = error?.response?.data ?? error?.data;
  return {
    status: String(error?.response?.status ?? error?.status ?? 'unknown'),
    errorCode: String(data?.errorCode ?? 'unknown'),
  };
};
