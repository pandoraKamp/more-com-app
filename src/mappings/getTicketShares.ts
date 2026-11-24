import { OrderTicket } from '../types/orderDetails';
import {
  InviteState,
  SHARE_ERROR,
  ShareBlockReason,
  ShareErrorCode,
  ShareInvite,
  ShareInviteEvent,
  ShareStatus,
  ShareTicketState,
  SharedOrder,
} from '../types/ticketShares';
import { mapOrderDetails, mapOrderTickets } from './getOrderDetails';

const BLOCK_REASONS: readonly string[] = [
  'notCompleted',
  'govWallet',
  'ended',
  'streaming',
  'guest',
  'notOwner',
  'noTickets',
] satisfies ShareBlockReason[];
const TICKET_STATES: readonly string[] = ['available', 'pending', 'accepted'] satisfies ShareTicketState[];
const INVITE_STATES: readonly string[] = [
  'guest',
  'canAccept',
  'otherAccount',
  'owner',
  'inactive',
] satisfies InviteState[];
const ERROR_CODES: readonly number[] = Object.values(SHARE_ERROR);
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ZERO_GUID = '00000000-0000-0000-0000-000000000000';

type Raw = Record<string, any>;

const asRecord = (data: unknown): Raw => (data && typeof data === 'object' ? (data as Raw) : {});
const asString = (value: unknown): string => (typeof value === 'string' ? value : '');
const asNullableString = (value: unknown): string | null => (typeof value === 'string' ? value : null);

export const parseShareStatus = (data: unknown): ShareStatus => {
  const raw = asRecord(data);
  const tickets: unknown[] = Array.isArray(raw.tickets) ? raw.tickets : [];
  return {
    canShare: Boolean(raw.canShare),
    reason: BLOCK_REASONS.includes(raw.reason) ? (raw.reason as ShareBlockReason) : null,
    isSignedIn: Boolean(raw.isSignedIn),
    tickets: tickets.map((item) => {
      const ticket = asRecord(item);
      return {
        id: String(ticket.id),
        state: TICKET_STATES.includes(ticket.state) ? (ticket.state as ShareTicketState) : 'available',
        recipientName: asNullableString(ticket.recipientName),
      };
    }),
  };
};

export const parseShareLinkUrl = (data: unknown): string => {
  const url = asRecord(data).url;
  if (typeof url !== 'string') throw new Error('Share link response has no url');
  return url;
};

const parseInviteEvent = (data: unknown): ShareInviteEvent | null => {
  if (!data || typeof data !== 'object') return null;
  const raw = data as Raw;
  return {
    title: asString(raw.title),
    dateTime: asString(raw.dateTime),
    venue: asString(raw.venue),
    imageUrl: asString(raw.imageUrl),
  };
};

export const parseInvite = (data: unknown): ShareInvite => {
  const raw = asRecord(data);
  return {
    state: INVITE_STATES.includes(raw.state) ? (raw.state as InviteState) : 'inactive',
    senderName: asString(raw.senderName),
    event: parseInviteEvent(raw.event),
    ticketCount: typeof raw.ticketCount === 'number' ? raw.ticketCount : 0,
    inviteKey: asNullableString(raw.inviteKey),
    me: asNullableString(raw.me),
    maskedEmail: asNullableString(raw.maskedEmail),
  };
};

export const parseAcceptShareId = (data: unknown): string => {
  const shareId = asRecord(data).shareId;
  if (typeof shareId !== 'string' || !GUID.test(shareId) || shareId === ZERO_GUID) {
    throw new Error('Accept response has no valid shareId');
  }
  return shareId;
};

export const parseSharedOrder = (data: unknown): SharedOrder => {
  const raw = asRecord(data);
  return { orderDetails: mapOrderDetails(raw), sharedBy: asString(raw.sharedBy), shareId: asString(raw.shareId) };
};

export const parseSharedTickets = (data: unknown): OrderTicket[] =>
  mapOrderTickets(data as any[]).map((ticket) => ({ ...ticket, contentId: '' }));

export const parseGoogleWalletUrl = (url: unknown): string => {
  if (typeof url !== 'string' || !url.startsWith('https://')) throw new Error('Google Wallet url is not https');
  return url;
};

export const toShareErrorCode = (body: unknown): ShareErrorCode | null => {
  const code = asRecord(body).errorCode;
  return ERROR_CODES.includes(code) ? (code as ShareErrorCode) : null;
};
