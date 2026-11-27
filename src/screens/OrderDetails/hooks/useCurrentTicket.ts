import { useState } from 'react';

/**
 * The ticket on screen (1-based). A different order shown by the same screen (another first ticket) starts again on
 * its first ticket, so reopening where the user was (H10, owner 2026-11-27) never carries over to another order. An
 * empty ticket list (an order cleared before it reloads) keeps the position.
 */
export const useCurrentTicket = (firstTicketId: number | undefined) => {
  const [currentTicket, setCurrentTicket] = useState(1);
  const [shownFirstTicketId, setShownFirstTicketId] = useState(firstTicketId);
  if (firstTicketId !== undefined && firstTicketId !== shownFirstTicketId) {
    setShownFirstTicketId(firstTicketId);
    setCurrentTicket(1);
  }
  return [currentTicket, setCurrentTicket] as const;
};
