import { Theme } from '@theme';
import { getOwnerLabel } from '../../../helpers/ticketShareRules';
import type { OrderTicket } from '../../../types/orderDetails';
import type { ShareStatus } from '../../../types/ticketShares';
import { isHolderPending } from './holderPending';

export type TicketLabel = { kind: 'accepted'; name: string } | { kind: 'pending' } | { kind: 'holder' } | null;

/** The one label a ticket shows: a share label wins over the holder label (D16); a cancelled one has no share label. */
export const getTicketLabel = (ticket: OrderTicket | undefined, status: ShareStatus | null): TicketLabel =>
  getOwnerLabel(ticket, status) ?? (isHolderPending(ticket) ? { kind: 'holder' } : null);

/** Every label is a pill in these colours (prototype `.lbl`, owner ruling 2026-11-25). */
export const TICKET_LABEL_COLORS = {
  accepted: { background: Theme.colors.oceanBlue[500], text: Theme.colors.darkBlue[900] },
  pending: { background: Theme.colors.oceanBlue[50], text: Theme.colors.oceanBlue[900] },
  holder: { background: Theme.colors.orange[100], text: Theme.colors.orange[900] },
};

/** A labelled card's 1px border takes its label's pill colour; an unlabelled card has none. */
export const labelBorderColor = (label: TicketLabel): string | undefined =>
  label ? TICKET_LABEL_COLORS[label.kind].background : undefined;
