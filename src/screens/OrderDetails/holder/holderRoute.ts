import {
  getTicketHolderForm,
  saveTicketHolder,
  type HolderAttribute,
  type TicketHolderForm,
} from '../../../api/ticketHolder';
import { getSharedHolderForm, saveSharedHolder } from '../../../api/ticketShares';

/** Where one ticket's holder details are read and saved: the owner's order, or a recipient's share. */
export type HolderRoute = { kind: 'order'; contentId: string } | { kind: 'share'; shareId: string };

/** A shared order always goes through its share: its tickets carry no contentId, and the owner's is never sent. */
export const holderRouteFor = (shareId: string | undefined, contentId: string): HolderRoute =>
  shareId ? { kind: 'share', shareId } : { kind: 'order', contentId };

export const loadHolderForm = (route: HolderRoute, ticketId: number): Promise<TicketHolderForm> =>
  route.kind === 'share'
    ? getSharedHolderForm(route.shareId, ticketId)
    : getTicketHolderForm(route.contentId, ticketId);

export const saveHolder = (route: HolderRoute, ticketId: number, attributes: HolderAttribute[]): Promise<void> =>
  route.kind === 'share'
    ? saveSharedHolder(route.shareId, ticketId, attributes)
    : saveTicketHolder(route.contentId, ticketId, attributes);
