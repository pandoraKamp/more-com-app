import { OrderTicket } from '../types/orderDetails';
import { SHARE_ERROR, ShareErrorCode, ShareStatus, ShareTicketState } from '../types/ticketShares';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SHARED_PATH = /shared-tickets\/([0-9a-f-]{36})/i;

export const checkShareEmail = (raw: string): { email: string; result: 'ok' | 'empty' | 'invalid' } => {
  const email = raw.trim();
  if (!email) return { email, result: 'empty' };
  return { email, result: EMAIL_PATTERN.test(email) ? 'ok' : 'invalid' };
};

export const canOfferSendTickets = (status: ShareStatus | null): boolean =>
  status !== null && (status.canShare || status.reason === 'guest');

export interface ShareRow {
  ticket: OrderTicket;
  state: ShareTicketState;
  recipientName: string | null;
}

export const buildShareRows = (tickets: OrderTicket[], status: ShareStatus): ShareRow[] => {
  const byId = new Map(status.tickets.map((item) => [item.id, item]));
  return tickets.flatMap((ticket) => {
    const item = byId.get(String(ticket.id));
    return ticket.status !== 'CN' && item ? [{ ticket, state: item.state, recipientName: item.recipientName }] : [];
  });
};

export type FlowStep = 'guest' | 'method' | 'select' | 'share' | 'confirmCancel';

export const getFlowStart = (
  isSignedIn: boolean,
  rows: ShareRow[],
): { step: 'guest' | 'method'; skipSelect: boolean } => ({
  step: isSignedIn ? 'method' : 'guest',
  skipSelect: rows.length === 1 && rows[0].state === 'available',
});

export const getStepCounter = (step: FlowStep, skipSelect: boolean): { current: number; total: number } => {
  const total = skipSelect ? 2 : 3;
  if (step === 'method') return { current: 1, total };
  if (step === 'share') return { current: total, total };
  return { current: 2, total };
};

export const emailErrorFor = (code: ShareErrorCode | null): 'empty' | 'invalid' | 'own' | 'generic' => {
  if (code === SHARE_ERROR.EMAIL_EMPTY) return 'empty';
  if (code === SHARE_ERROR.EMAIL_INVALID) return 'invalid';
  if (code === SHARE_ERROR.OWN_EMAIL) return 'own';
  return 'generic';
};

export const acceptFailureAction = (
  status: number | null,
  code: ShareErrorCode | null,
): 'inactive' | 'reload' | 'error' => {
  if (status === 404 || code === SHARE_ERROR.INVITATION_INACTIVE || code === SHARE_ERROR.SHARE_NOT_FOUND) {
    return 'inactive';
  }
  if (
    code === SHARE_ERROR.NOT_SIGNED_IN ||
    code === SHARE_ERROR.NOT_OWNER ||
    code === SHARE_ERROR.OTHER_ACCOUNT ||
    code === SHARE_ERROR.INVITATION_CHANGED
  ) {
    return 'reload';
  }
  return 'error';
};

export type OwnerLabel = { kind: 'pending' } | { kind: 'accepted'; name: string } | null;

export const getOwnerLabel = (ticket: OrderTicket | undefined, status: ShareStatus | null): OwnerLabel => {
  if (!ticket || ticket.status === 'CN' || !status) return null;
  const item = status.tickets.find((entry) => entry.id === String(ticket.id));
  if (item?.state === 'pending') return { kind: 'pending' };
  if (item?.state === 'accepted') return { kind: 'accepted', name: item.recipientName ?? '' };
  return null;
};

export const getSharedShareId = (path: string | undefined): string | null => path?.match(SHARED_PATH)?.[1] ?? null;

export const toShareLang = (code: string | undefined): 'el' | 'en' => (code === 'el' ? 'el' : 'en');

/** Android 13 (API 33) and later confirm every copy themselves, so the app adds no snackbar of its own (S14). */
export const systemConfirmsCopy = (os: string, version: number | string): boolean =>
  os === 'android' && Number(version) >= 33;
