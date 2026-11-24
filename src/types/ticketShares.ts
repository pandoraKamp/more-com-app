import { OrderDetails } from './orderDetails';

export type ShareTicketState = 'available' | 'pending' | 'accepted';

export type ShareBlockReason =
  | 'notCompleted'
  | 'govWallet'
  | 'ended'
  | 'streaming'
  | 'guest'
  | 'notOwner'
  | 'noTickets';

export interface ShareStatusTicket {
  id: string;
  state: ShareTicketState;
  recipientName: string | null;
}

export interface ShareStatus {
  canShare: boolean;
  reason: ShareBlockReason | null;
  isSignedIn: boolean;
  tickets: ShareStatusTicket[];
}

export type InviteState = 'guest' | 'canAccept' | 'otherAccount' | 'owner' | 'inactive';

export interface ShareInviteEvent {
  title: string;
  dateTime: string;
  venue: string;
  imageUrl: string;
}

export interface ShareInvite {
  state: InviteState;
  senderName: string;
  event: ShareInviteEvent | null;
  ticketCount: number;
  inviteKey: string | null;
  me: string | null;
  maskedEmail: string | null;
}

export interface SharedOrder {
  orderDetails: OrderDetails;
  sharedBy: string;
  shareId: string;
}

export const SHARE_ERROR = {
  NOT_SIGNED_IN: 32000,
  NOT_OWNER: 32001,
  ORDER_NOT_SHAREABLE: 32002,
  TICKET_NOT_SHAREABLE: 32003,
  EMAIL_EMPTY: 32004,
  EMAIL_INVALID: 32005,
  OWN_EMAIL: 32006,
  INVITATION_INACTIVE: 32007,
  OTHER_ACCOUNT: 32008,
  RATE_LIMITED: 32009,
  SHARE_NOT_FOUND: 32010,
  INVITATION_CHANGED: 32011,
} as const;

export type ShareErrorCode = (typeof SHARE_ERROR)[keyof typeof SHARE_ERROR];
