import type { OrderTicket } from '../../../types/orderDetails';

/** A ticket is pending only when the server says its holder details are still missing; never inferred. */
export function isHolderPending(ticket?: Pick<OrderTicket, 'holderDetailsMissing'> | null): boolean {
  return ticket?.holderDetailsMissing === true;
}

/** True when at least one ticket of the order still waits for its holder details. */
export function hasHolderPending(tickets?: OrderTicket[] | null): boolean {
  return Array.isArray(tickets) && tickets.some((ticket) => isHolderPending(ticket));
}
