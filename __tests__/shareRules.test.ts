import {
  acceptFailureAction,
  buildShareRows,
  canOfferSendTickets,
  checkShareEmail,
  emailErrorFor,
  getFlowStart,
  getOwnerLabel,
  getSharedShareId,
  getStepCounter,
  systemConfirmsCopy,
} from '../src/helpers/ticketShareRules';
import { isShareTicketsEnabled } from '../src/helpers/shareTicketsFlag';
import type { OrderTicket, TicketStatus } from '../src/types/orderDetails';
import type { ShareStatus, ShareStatusTicket } from '../src/types/ticketShares';

const mockGetValue = jest.fn();

jest.mock('@react-native-firebase/remote-config', () => ({
  __esModule: true,
  default: () => ({ getValue: mockGetValue }),
}));

const SHARE_ID = 'fadb1d3f-7244-420f-b551-0cc04e886ca6';

const ticket = (id: number, status: TicketStatus = 'CO') => ({ id, status } as OrderTicket);

const shareStatus = (tickets: ShareStatusTicket[], overrides: Partial<ShareStatus> = {}): ShareStatus => ({
  canShare: true,
  reason: null,
  isSignedIn: true,
  tickets,
  ...overrides,
});

const statusTicket = (
  id: string,
  state: ShareStatusTicket['state'] = 'available',
  recipientName: string | null = null,
): ShareStatusTicket => ({ id, state, recipientName });

describe('ticket share rules', () => {
  it('validates email: trims, empty, format, ok', () => {
    expect(checkShareEmail('  b@x.com ')).toEqual({ email: 'b@x.com', result: 'ok' });
    expect(checkShareEmail('   ')).toEqual({ email: '', result: 'empty' });
    expect(checkShareEmail('').result).toBe('empty');
    expect(checkShareEmail('b@x').result).toBe('invalid');
    expect(checkShareEmail('b@x.c').result).toBe('invalid');
    expect(checkShareEmail('a b@x.com').result).toBe('invalid');
    expect(checkShareEmail('bx.com').result).toBe('invalid');
  });

  it('offers Send tickets when canShare or reason guest only', () => {
    expect(canOfferSendTickets(null)).toBe(false);
    expect(canOfferSendTickets(shareStatus([]))).toBe(true);
    expect(canOfferSendTickets(shareStatus([], { canShare: false, reason: 'guest', isSignedIn: false }))).toBe(true);
    expect(canOfferSendTickets(shareStatus([], { canShare: false, reason: 'ended' }))).toBe(false);
    expect(canOfferSendTickets(shareStatus([], { canShare: false, reason: 'govWallet' }))).toBe(false);
    expect(canOfferSendTickets(shareStatus([], { canShare: false, reason: null }))).toBe(false);
  });

  it('skips step 2 for one available ticket and counts steps', () => {
    const tickets = [ticket(1), ticket(2, 'CN'), ticket(3), ticket(4)];
    const rows = buildShareRows(
      tickets,
      shareStatus([statusTicket('3', 'pending'), statusTicket('1'), statusTicket('2')]),
    );
    expect(rows.map((row) => [row.ticket.id, row.state])).toEqual([
      [1, 'available'],
      [3, 'pending'],
    ]);

    const oneAvailable = buildShareRows([ticket(1)], shareStatus([statusTicket('1')]));
    expect(getFlowStart(true, oneAvailable)).toEqual({ step: 'method', skipSelect: true });
    const onePending = buildShareRows([ticket(1)], shareStatus([statusTicket('1', 'pending')]));
    expect(getFlowStart(true, onePending)).toEqual({ step: 'method', skipSelect: false });
    expect(getFlowStart(true, rows)).toEqual({ step: 'method', skipSelect: false });

    expect(getStepCounter('method', true)).toEqual({ current: 1, total: 2 });
    expect(getStepCounter('share', true)).toEqual({ current: 2, total: 2 });
    expect(getStepCounter('method', false)).toEqual({ current: 1, total: 3 });
    expect(getStepCounter('select', false)).toEqual({ current: 2, total: 3 });
    expect(getStepCounter('confirmCancel', false)).toEqual({ current: 2, total: 3 });
    expect(getStepCounter('share', false)).toEqual({ current: 3, total: 3 });
  });

  it('starts at guest when not signed in', () => {
    const rows = buildShareRows([ticket(1)], shareStatus([statusTicket('1')]));
    expect(getFlowStart(false, rows).step).toBe('guest');
    expect(getFlowStart(false, []).step).toBe('guest');
  });

  it('maps email errors 32004-32006 to the field and the rest to generic', () => {
    expect(emailErrorFor(32004)).toBe('empty');
    expect(emailErrorFor(32005)).toBe('invalid');
    expect(emailErrorFor(32006)).toBe('own');
    expect(emailErrorFor(32009)).toBe('generic');
    expect(emailErrorFor(32003)).toBe('generic');
    expect(emailErrorFor(null)).toBe('generic');
  });

  it('maps accept failures to inactive, reload or error', () => {
    expect(acceptFailureAction(404, null)).toBe('inactive');
    expect(acceptFailureAction(422, 32007)).toBe('inactive');
    expect(acceptFailureAction(422, 32010)).toBe('inactive');
    expect(acceptFailureAction(403, 32000)).toBe('reload');
    expect(acceptFailureAction(403, 32001)).toBe('reload');
    expect(acceptFailureAction(422, 32008)).toBe('reload');
    expect(acceptFailureAction(422, 32011)).toBe('reload');
    expect(acceptFailureAction(429, 32009)).toBe('error');
    expect(acceptFailureAction(500, null)).toBe('error');
    expect(acceptFailureAction(null, null)).toBe('error');
  });

  it('builds owner labels only for pending and accepted, never on a cancelled ticket', () => {
    const status = shareStatus([
      statusTicket('1', 'pending'),
      statusTicket('2', 'accepted', 'Maria P.'),
      statusTicket('3'),
      statusTicket('4', 'accepted'),
      statusTicket('5', 'accepted', 'Nikos D.'),
    ]);

    expect(getOwnerLabel(ticket(1), status)).toEqual({ kind: 'pending' });
    expect(getOwnerLabel(ticket(2), status)).toEqual({ kind: 'accepted', name: 'Maria P.' });
    expect(getOwnerLabel(ticket(3), status)).toBeNull();
    expect(getOwnerLabel(ticket(4), status)).toEqual({ kind: 'accepted', name: '' });
    expect(getOwnerLabel(ticket(5, 'CN'), status)).toBeNull();
    expect(getOwnerLabel(ticket(99), status)).toBeNull();
    expect(getOwnerLabel(undefined, status)).toBeNull();
    expect(getOwnerLabel(ticket(1), null)).toBeNull();
  });

  it('reads the shareId from a shared order path', () => {
    expect(getSharedShareId(`/shared-tickets/${SHARE_ID}`)).toBe(SHARE_ID);
    expect(getSharedShareId(`/en/shared-tickets/${SHARE_ID.toUpperCase()}`)).toBe(SHARE_ID.toUpperCase());
    expect(getSharedShareId(`/order-details/${SHARE_ID}`)).toBeNull();
    expect(getSharedShareId('/shared-tickets/not-a-guid')).toBeNull();
    expect(getSharedShareId(undefined)).toBeNull();
  });

  it('reads the flag as on until Remote Config has a value', () => {
    const value = (source: string, asBoolean: boolean) => ({ getSource: () => source, asBoolean: () => asBoolean });

    mockGetValue.mockReturnValue(value('static', false));
    expect(isShareTicketsEnabled()).toBe(true);
    expect(mockGetValue).toHaveBeenCalledWith('share_tickets_enabled');

    mockGetValue.mockReturnValue(value('remote', false));
    expect(isShareTicketsEnabled()).toBe(false);

    mockGetValue.mockReturnValue(value('remote', true));
    expect(isShareTicketsEnabled()).toBe(true);

    mockGetValue.mockReturnValue(value('default', true));
    expect(isShareTicketsEnabled()).toBe(true);
  });
});

describe('systemConfirmsCopy', () => {
  it('is true on Android 13 (API 33) and later', () => {
    expect(systemConfirmsCopy('android', 33)).toBe(true);
    expect(systemConfirmsCopy('android', 37)).toBe(true);
  });

  it('is false before Android 13 and on iOS', () => {
    expect(systemConfirmsCopy('android', 32)).toBe(false);
    expect(systemConfirmsCopy('ios', '33.0')).toBe(false);
  });
});
