import { TICKET_LABEL_COLORS, getTicketLabel, labelBorderColor } from '../src/screens/OrderDetails/helpers/ticketLabel';
import type { OrderTicket, TicketStatus } from '../src/types/orderDetails';
import type { ShareStatus, ShareTicketState } from '../src/types/ticketShares';

const ticket = (holderDetailsMissing: boolean, status: TicketStatus = 'CO') =>
  ({ id: 1, status, holderDetailsMissing } as OrderTicket);

const shared = (state: ShareTicketState): ShareStatus => ({
  canShare: true,
  reason: null,
  isSignedIn: true,
  tickets: [{ id: '1', state, recipientName: state === 'accepted' ? 'Maria P.' : null }],
});

test('a share label wins over the holder label', () => {
  expect(getTicketLabel(ticket(true), shared('pending'))).toEqual({ kind: 'pending' });
  expect(getTicketLabel(ticket(true), shared('accepted'))).toEqual({ kind: 'accepted', name: 'Maria P.' });
});

test('a ticket missing holder details that is not shared gets the holder label', () => {
  expect(getTicketLabel(ticket(true), shared('available'))).toEqual({ kind: 'holder' });
  expect(getTicketLabel(ticket(true), null)).toEqual({ kind: 'holder' });
});

test('a ready ticket that is not shared, a cancelled ticket and no ticket get no label', () => {
  expect(getTicketLabel(ticket(false), shared('available'))).toBeNull();
  expect(getTicketLabel(ticket(false), null)).toBeNull();
  expect(getTicketLabel(ticket(false, 'CN'), shared('accepted'))).toBeNull();
  expect(getTicketLabel(undefined, null)).toBeNull();
});

test('each label has the prototype pill colours', () => {
  expect(TICKET_LABEL_COLORS).toEqual({
    accepted: { background: '#01e6ff', text: '#0d0c1c' },
    pending: { background: '#e6fdff', text: '#00616b' },
    holder: { background: '#fee7c4', text: '#6a4a1b' },
  });
});

test("a labelled card's border is its label's pill colour, and an unlabelled card has none", () => {
  expect(labelBorderColor({ kind: 'accepted', name: 'Maria P.' })).toBe('#01e6ff');
  expect(labelBorderColor({ kind: 'pending' })).toBe('#e6fdff');
  expect(labelBorderColor({ kind: 'holder' })).toBe('#fee7c4');
  expect(labelBorderColor(null)).toBeUndefined();
});
