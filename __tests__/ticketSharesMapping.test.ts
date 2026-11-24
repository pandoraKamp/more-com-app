import {
  parseGoogleWalletUrl,
  parseInvite,
  parseShareStatus,
  parseSharedOrder,
  parseSharedTickets,
  toShareErrorCode,
} from '../src/mappings/getTicketShares';
import { mapOrderDetails } from '../src/mappings/getOrderDetails';

const SHARE_ID = 'fadb1d3f-7244-420f-b551-0cc04e886ca6';
const ZERO_GUID = '00000000-0000-0000-0000-000000000000';

describe('ticket share parsers', () => {
  it('parses share status with string ticket ids', () => {
    const status = parseShareStatus({
      canShare: true,
      reason: null,
      isSignedIn: true,
      tickets: [
        { id: 12, state: 'pending', recipientName: null },
        { id: 13, state: 'accepted', recipientName: 'Maria P.' },
        { id: 14, state: 'somethingNew', recipientName: null },
      ],
    });

    expect(status).toEqual({
      canShare: true,
      reason: null,
      isSignedIn: true,
      tickets: [
        { id: '12', state: 'pending', recipientName: null },
        { id: '13', state: 'accepted', recipientName: 'Maria P.' },
        { id: '14', state: 'available', recipientName: null },
      ],
    });
    expect(parseShareStatus({ canShare: false, reason: 'guest', isSignedIn: false, tickets: [] }).reason).toBe('guest');
    expect(parseShareStatus({ canShare: false, reason: 'otherSite', isSignedIn: true, tickets: [] }).reason).toBeNull();
  });

  it('treats a missing tickets list as empty', () => {
    expect(parseShareStatus({ canShare: false, reason: 'ended', isSignedIn: true }).tickets).toEqual([]);
  });

  it('parses an inactive invite with no event', () => {
    expect(parseInvite({ state: 'inactive', me: 'me@x.com' })).toEqual({
      state: 'inactive',
      senderName: '',
      event: null,
      ticketCount: 0,
      inviteKey: null,
      me: 'me@x.com',
      maskedEmail: null,
    });
    expect(parseInvite({ state: 'somethingNew' }).state).toBe('inactive');
  });

  it('parses a live invite with the masked email for otherAccount', () => {
    const event = {
      title: 'Show',
      dateTime: '2026-12-01T20:00:00',
      venue: 'Theatre',
      imageUrl: 'https://www.more.com/a.jpg',
    };
    expect(
      parseInvite({
        state: 'otherAccount',
        senderName: 'Vasilis K.',
        event,
        ticketCount: 2,
        me: 'me@x.com',
        maskedEmail: 'b***@x.com',
        inviteKey: 'key-1',
      }),
    ).toEqual({
      state: 'otherAccount',
      senderName: 'Vasilis K.',
      event,
      ticketCount: 2,
      inviteKey: 'key-1',
      me: 'me@x.com',
      maskedEmail: 'b***@x.com',
    });
    expect(parseInvite({ state: 'canAccept', senderName: '', event, ticketCount: 1, inviteKey: 'k' }).senderName).toBe(
      '',
    );
  });

  it('blanks contentId on every shared ticket', () => {
    const tickets = parseSharedTickets([
      { id: '5', status: 'CO', contentId: ZERO_GUID, barcode: 'abc' },
      { id: '6', status: 'CO', ContentId: ZERO_GUID, barcode: 'def' },
    ]);

    expect(tickets).toHaveLength(2);
    tickets.forEach((ticket) => expect(ticket.contentId).toBe(''));
    expect(tickets.map((ticket) => ticket.barcode)).toEqual(['abc', 'def']);
  });

  it('maps the shared order through the order-details mapper and keeps sharedBy', () => {
    const data = { id: '1234', status: 'CO', eventName: 'Show', sharedBy: 'Maria P.', shareId: SHARE_ID };

    expect(parseSharedOrder(data)).toEqual({
      orderDetails: mapOrderDetails(data),
      sharedBy: 'Maria P.',
      shareId: SHARE_ID,
    });
    expect(parseSharedOrder({ id: '1234', shareId: SHARE_ID }).sharedBy).toBe('');
  });

  it('rejects a Google wallet url that is not https', () => {
    expect(parseGoogleWalletUrl('https://pay.google.com/gp/v/save/abc')).toBe('https://pay.google.com/gp/v/save/abc');
    expect(() => parseGoogleWalletUrl('http://pay.google.com/gp/v/save/abc')).toThrow();
    expect(() => parseGoogleWalletUrl('ftp://pay.google.com/gp/v/save/abc')).toThrow();
    expect(() => parseGoogleWalletUrl(undefined)).toThrow();
  });

  it('keeps only share error codes 32000-32011', () => {
    expect(toShareErrorCode({ errorCode: 32000 })).toBe(32000);
    expect(toShareErrorCode({ errorCode: 32005 })).toBe(32005);
    expect(toShareErrorCode({ errorCode: 32011 })).toBe(32011);
    expect(toShareErrorCode({ errorCode: 31999 })).toBeNull();
    expect(toShareErrorCode({ errorCode: 32012 })).toBeNull();
    expect(toShareErrorCode({ errorCode: 0 })).toBeNull();
    expect(toShareErrorCode({ message: 'boom' })).toBeNull();
    expect(toShareErrorCode(undefined)).toBeNull();
  });
});
