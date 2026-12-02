import {
  ShareApiError,
  acceptInvite,
  cancelTicketShare,
  createEmailShare,
  createLinkShare,
  getInvite,
  getShareFileRequest,
  getShareStatus,
  getSharedGoogleWalletUrl,
  getSharedHolderForm,
  getSharedOrder,
  getSharedTickets,
  saveSharedHolder,
} from '../src/api/ticketShares';
import { logEvent } from '../src/helpers/analyticsHelper';

type Cfg = {
  method?: string;
  url?: string;
  baseURL?: string;
  data?: unknown;
  params?: Record<string, unknown>;
  headers?: Record<string, string>;
  withCredentials?: boolean;
  skipAuthInterceptor?: boolean;
  _retry?: boolean;
};

type AuthTokens = { accessToken: string; accessTokenExpirationDate: string } | undefined;

const BASE = 'https://www.more.com';
const ROOT = `${BASE}/_api/ticket-shares`;
const SHARE_ID = 'fadb1d3f-7244-420f-b551-0cc04e886ca6';
const TOKEN = '0123456789abcdef'.repeat(4);
const DAY_AHEAD = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

const mockRequest = jest.fn();
const mockHttpClient = { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() };
const mockNativeRequest = jest.fn();
const mockAuth: { tokens: AuthTokens; refresh: jest.Mock } = { tokens: undefined, refresh: jest.fn() };
const mockUser = { selectedLanguage: { code: 'en' } };

jest.mock('axios', () => {
  const instance = {
    request: (...args: unknown[]) => mockRequest(...args),
    isAxiosError: (e: { isAxiosError?: boolean } | undefined) => Boolean(e?.isAxiosError),
  };
  return { __esModule: true, default: instance, ...instance };
});
jest.mock('react-native-config', () => ({ __esModule: true, default: { BASE_URL_HOME_API: 'https://www.more.com' } }));
jest.mock('../src/store', () => ({
  useAuthStore: { getState: () => mockAuth },
  useUserStore: { getState: () => mockUser },
}));
jest.mock('../src/api/tokenRefreshManager', () => ({
  waitForRefresh: jest.fn(() => Promise.resolve()),
  isCurrentlyRefreshing: jest.fn(() => false),
  getRefreshPromise: jest.fn(() => null),
  setRefreshing: jest.fn(),
  setRefreshPromise: jest.fn(),
}));
jest.mock('../src/helpers/analyticsHelper', () => ({ logEvent: jest.fn(() => Promise.resolve()) }));
jest.mock('../src/api/NativeHttpClient', () => ({
  __esModule: true,
  default: { request: (...args: unknown[]) => mockNativeRequest(...args) },
  NativeHttpClient: { request: (...args: unknown[]) => mockNativeRequest(...args) },
}));
jest.mock('../src/api/httpClient', () => ({ __esModule: true, default: mockHttpClient, httpClient: mockHttpClient }));

const cfgAt = (n: number): Cfg => mockRequest.mock.calls[n][0];

const urlOf = (cfg: Cfg) =>
  cfg.baseURL ? `${cfg.baseURL.replace(/\/$/, '')}/${(cfg.url ?? '').replace(/^\//, '')}` : cfg.url;

const headerNames = (cfg: Cfg) => Object.keys(cfg.headers ?? {}).map((h) => h.toLowerCase());

const ok = (data: unknown) => Promise.resolve({ status: 200, data, headers: {} });

const fail = (status: number | null, data?: unknown) =>
  Promise.reject({ isAxiosError: true, message: 'failed', response: status === null ? undefined : { status, data } });

const answerFor = (cfg: Cfg): unknown => {
  const url = urlOf(cfg) ?? '';
  if (url.endsWith('/invite/current')) return { state: 'inactive' };
  if (url.endsWith('/invite/current/accept')) return { shareId: SHARE_ID };
  if (url.endsWith(`${SHARE_ID}/order`))
    return { id: '1234', eventName: 'Show', sharedBy: 'Maria P.', shareId: SHARE_ID };
  if (url.endsWith(`${SHARE_ID}/tickets`)) return [];
  if (url.includes('/wallet/google/')) return { url: 'https://pay.google.com/gp/v/save/abc' };
  if (url.endsWith('/order/cid')) {
    return String(cfg.method).toUpperCase() === 'GET'
      ? { canShare: true, reason: null, isSignedIn: true, tickets: [] }
      : { url: 'https://more.com/en/share/abc' };
  }
  return {};
};

beforeEach(() => {
  mockRequest.mockReset();
  mockRequest.mockImplementation((cfg: Cfg) => ok(answerFor(cfg)));
  mockHttpClient.get.mockClear();
  mockHttpClient.post.mockClear();
  mockHttpClient.put.mockClear();
  mockHttpClient.delete.mockClear();
  mockNativeRequest.mockClear();
  mockAuth.tokens = { accessToken: 'tok-1', accessTokenExpirationDate: DAY_AHEAD() };
  mockAuth.refresh = jest.fn(async () => {
    mockAuth.tokens = { accessToken: 'tok-2', accessTokenExpirationDate: DAY_AHEAD() };
  });
  mockUser.selectedLanguage = { code: 'en' };
});

describe('ticketShares api', () => {
  it('sends the bearer token, no x-csrf and no cookie on an owner call', async () => {
    await getShareStatus('cid');

    const cfg = cfgAt(0);
    expect(cfg.headers?.Authorization).toBe('Bearer tok-1');
    expect(headerNames(cfg).some((h) => h.includes('csrf'))).toBe(false);
    expect(headerNames(cfg)).not.toContain('cookie');
    expect(cfg.withCredentials).toBe(false);
    expect(cfg.skipAuthInterceptor).toBe(true);
    expect(cfg._retry).toBe(true);
  });

  it('sends lang el for Greek and en for every other app language', async () => {
    const langs: Array<[string, string]> = [
      ['el', 'el'],
      ['en', 'en'],
      ['bg', 'en'],
      ['ro', 'en'],
      ['', 'en'],
    ];
    for (const [code, expected] of langs) {
      mockUser.selectedLanguage = { code };
      mockRequest.mockClear();
      await getShareStatus('cid');
      expect(cfgAt(0).params?.lang).toBe(expected);
    }
  });

  it('sends X-Share-Token only on the invite routes', async () => {
    const calls: Array<[() => Promise<unknown>, string, string, unknown, boolean]> = [
      [() => getShareStatus('cid'), 'GET', `${ROOT}/order/cid`, undefined, false],
      [
        () => createEmailShare('cid', ['12', '13'], 'b@x.com'),
        'POST',
        `${ROOT}/order/cid`,
        { ticketIds: [12, 13], channel: 'email', email: 'b@x.com' },
        false,
      ],
      [
        () => createLinkShare('cid', ['12']),
        'POST',
        `${ROOT}/order/cid`,
        { ticketIds: [12], channel: 'link', email: null },
        false,
      ],
      [() => cancelTicketShare('cid', '12'), 'POST', `${ROOT}/order/cid/tickets/12/cancel`, undefined, false],
      [() => getInvite(TOKEN), 'GET', `${ROOT}/invite/current`, undefined, true],
      [() => acceptInvite(TOKEN, 'key-1'), 'POST', `${ROOT}/invite/current/accept`, { inviteKey: 'key-1' }, true],
      [() => getSharedOrder(SHARE_ID), 'GET', `${ROOT}/${SHARE_ID}/order`, undefined, false],
      [() => getSharedTickets(SHARE_ID), 'POST', `${ROOT}/${SHARE_ID}/tickets`, undefined, false],
      [() => getSharedGoogleWalletUrl(SHARE_ID, '7'), 'GET', `${ROOT}/${SHARE_ID}/wallet/google/7`, undefined, false],
    ];

    for (const [call, method, url, body, carriesToken] of calls) {
      mockRequest.mockClear();
      await call();
      expect(mockRequest).toHaveBeenCalledTimes(1);
      const cfg = cfgAt(0);
      expect(String(cfg.method).toUpperCase()).toBe(method);
      expect(urlOf(cfg)).toBe(url);
      expect(cfg.data).toEqual(body);
      expect(cfg.headers?.['X-Share-Token']).toBe(carriesToken ? TOKEN : undefined);
      expect(JSON.stringify(cfg.params ?? {})).not.toContain(TOKEN);
      expect(urlOf(cfg)).not.toContain(TOKEN);
    }

    mockRequest.mockClear();
    await expect(getShareFileRequest(SHARE_ID, 'apple', ['5'])).resolves.toEqual({
      url: `${ROOT}/${SHARE_ID}/wallet/apple/5?lang=en`,
      headers: { Authorization: 'Bearer tok-1' },
    });
    await expect(getShareFileRequest(SHARE_ID, 'download', ['5', '6'])).resolves.toEqual({
      url: `${ROOT}/${SHARE_ID}/download?ticketIds=5,6&lang=en`,
      headers: { Authorization: 'Bearer tok-1' },
    });
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it('rejects a 2xx answer that is not an object', async () => {
    mockRequest.mockImplementation(() => ok('<html><body>Sign in</body></html>'));

    const result = getShareStatus('cid');
    await expect(result).rejects.toBeInstanceOf(ShareApiError);
    await expect(getShareStatus('cid')).rejects.toMatchObject({ status: 200, code: null });
  });

  it('omits Authorization when signed out', async () => {
    mockAuth.tokens = undefined;

    await getInvite(TOKEN);

    expect(headerNames(cfgAt(0))).not.toContain('authorization');
    expect(mockAuth.refresh).not.toHaveBeenCalled();
    await expect(getShareFileRequest(SHARE_ID, 'download', ['5'])).resolves.toEqual({
      url: `${ROOT}/${SHARE_ID}/download?ticketIds=5&lang=en`,
      headers: {},
    });
  });

  it('posts ticket ids as numbers with the channel and email', async () => {
    await createEmailShare('cid', ['12', '13'], 'b@x.com');
    expect(cfgAt(0).data).toEqual({ ticketIds: [12, 13], channel: 'email', email: 'b@x.com' });

    mockRequest.mockClear();
    mockRequest.mockImplementation(() => ok({ url: 'https://more.com/en/share/abc' }));
    await expect(createLinkShare('cid', ['7'])).resolves.toBe('https://more.com/en/share/abc');
    expect(cfgAt(0).data).toEqual({ ticketIds: [7], channel: 'link', email: null });
  });

  it('refreshes the token once and retries once on 403 32000', async () => {
    mockRequest
      .mockImplementationOnce(() => fail(403, { message: 'not signed in', errorCode: 32000 }))
      .mockImplementationOnce(() => ok({ canShare: true, reason: null, isSignedIn: true, tickets: [] }));

    await expect(getShareStatus('cid')).resolves.toMatchObject({ canShare: true });

    expect(mockAuth.refresh).toHaveBeenCalledTimes(1);
    expect(mockRequest).toHaveBeenCalledTimes(2);
    expect(cfgAt(0).headers?.Authorization).toBe('Bearer tok-1');
    expect(cfgAt(1).headers?.Authorization).toBe('Bearer tok-2');
  });

  it('gives up after a second 403 32000 with code 32000', async () => {
    mockRequest.mockImplementation(() => fail(403, { message: 'not signed in', errorCode: 32000 }));

    const result = getShareStatus('cid');
    await expect(result).rejects.toBeInstanceOf(ShareApiError);
    await expect(result).rejects.toMatchObject({ status: 403, code: 32000 });
    expect(mockRequest).toHaveBeenCalledTimes(2);
    expect(mockAuth.refresh).toHaveBeenCalledTimes(1);
  });

  it('maps a 422 errorCode to ShareApiError.code and errorCode 0 to null', async () => {
    mockRequest.mockImplementationOnce(() => fail(422, { message: 'invalid', errorCode: 32005 }));
    await expect(createEmailShare('cid', ['12'], 'nope')).rejects.toMatchObject({ status: 422, code: 32005 });

    mockRequest.mockImplementationOnce(() => fail(500, { message: 'boom', errorCode: 0 }));
    await expect(createEmailShare('cid', ['12'], 'b@x.com')).rejects.toMatchObject({ status: 500, code: null });

    mockRequest.mockImplementationOnce(() => fail(null));
    await expect(getShareStatus('cid')).rejects.toMatchObject({ status: null, code: null });
  });

  it('reads the Google wallet url from a bearer call', async () => {
    await expect(getSharedGoogleWalletUrl(SHARE_ID, '7')).resolves.toBe('https://pay.google.com/gp/v/save/abc');

    const cfg = cfgAt(0);
    expect(String(cfg.method).toUpperCase()).toBe('GET');
    expect(urlOf(cfg)).toBe(`${ROOT}/${SHARE_ID}/wallet/google/7`);
    expect(cfg.headers?.Authorization).toBe('Bearer tok-1');
  });

  it('never routes through NativeHttpClient on Android', async () => {
    let isolated: typeof import('../src/api/ticketShares') | undefined;
    let platform: { OS: string } | undefined;
    jest.isolateModules(() => {
      platform = require('react-native').Platform;
      if (platform) platform.OS = 'android';
      isolated = require('../src/api/ticketShares');
    });

    try {
      await isolated?.getShareStatus('cid');
      await isolated?.createEmailShare('cid', ['12'], 'b@x.com');
    } finally {
      if (platform) platform.OS = 'ios';
    }

    expect(mockRequest).toHaveBeenCalledTimes(2);
    expect(mockNativeRequest).not.toHaveBeenCalled();
    expect(mockHttpClient.get).not.toHaveBeenCalled();
    expect(mockHttpClient.post).not.toHaveBeenCalled();
  });
});

describe('shared holder routes', () => {
  const HOLDER = `${ROOT}/${SHARE_ID}/tickets/7/holder`;
  const ATTRIBUTES = [{ attributeId: 'first', dynamicValue: 'Maria' }];
  const noContent = () => Promise.resolve({ status: 204, data: '', headers: {} });

  it('reads the holder form by shareId with the bearer, lang and no cookie', async () => {
    const field = { dynamicAttributeId: 'first', required: true, ticketPersonMap: 'FirstName' };
    mockRequest.mockImplementationOnce(() => ok({ ticketId: 7, ticketPrice: 12.5, fields: [field] }));
    const form = await getSharedHolderForm(SHARE_ID, 7);

    expect(form.ticketPrice).toBe(12.5);
    expect(form.fields.map((f) => [f.dynamicAttributeId, f.required, f.ticketPersonMap])).toEqual([
      ['first', true, 'FirstName'],
    ]);
    const cfg = cfgAt(0);
    expect(String(cfg.method).toUpperCase()).toBe('GET');
    expect(urlOf(cfg)).toBe(HOLDER);
    expect(cfg.headers?.Authorization).toBe('Bearer tok-1');
    expect(cfg.params).toEqual({ lang: 'en' });
    expect(cfg.withCredentials).toBe(false);
    expect(headerNames(cfg).some((h) => h.includes('csrf') || h === 'x-share-token')).toBe(false);
  });

  it('refuses a holder form without fields or ticketPrice', async () => {
    mockRequest.mockImplementationOnce(() => ok({ ticketId: 7, fields: [] }));
    await expect(getSharedHolderForm(SHARE_ID, 7)).rejects.toThrow();
  });

  it('saves the attributes by shareId and takes a 204 with no body as success', async () => {
    mockRequest.mockImplementationOnce(noContent);
    await expect(saveSharedHolder(SHARE_ID, 7, ATTRIBUTES)).resolves.toBeUndefined();

    const cfg = cfgAt(0);
    expect(String(cfg.method).toUpperCase()).toBe('POST');
    expect(urlOf(cfg)).toBe(HOLDER);
    expect(cfg.data).toEqual({ attributes: ATTRIBUTES });
    expect(cfg.headers?.Authorization).toBe('Bearer tok-1');
    expect(headerNames(cfg).some((h) => h.includes('csrf'))).toBe(false);
  });

  it('still refuses an HTML page answered with 200 to a save', async () => {
    mockRequest.mockImplementationOnce(() => ok('<!DOCTYPE html><html></html>'));
    await expect(saveSharedHolder(SHARE_ID, 7, ATTRIBUTES)).rejects.toMatchObject({ status: 200, code: null });
  });

  it('still refuses a 204 with no body on a call that expects JSON', async () => {
    mockRequest.mockImplementationOnce(noContent);
    await expect(getSharedHolderForm(SHARE_ID, 7)).rejects.toMatchObject({ status: 204, code: null });
  });

  it('keeps the 310xx body of a refused save and logs only its status and code', async () => {
    // The refused body carries a holder value: no log may carry it.
    const body = { message: 'Maria: missing', errorCode: 31000, response: { missingAttributeIds: ['first'] } };
    mockRequest.mockImplementationOnce(() => fail(400, body));
    await expect(saveSharedHolder(SHARE_ID, 7, ATTRIBUTES)).rejects.toMatchObject({
      status: 400,
      code: null,
      data: body,
    });

    expect(logEvent).toHaveBeenCalledWith('ticket_holder_save_failed', { status: '400', errorCode: '31000' });
    expect(JSON.stringify((logEvent as jest.Mock).mock.calls)).not.toContain('Maria');
  });

  it('refreshes the token and repeats a save refused with 32000 once', async () => {
    mockRequest.mockImplementationOnce(() => fail(403, { errorCode: 32000 })).mockImplementationOnce(noContent);
    await saveSharedHolder(SHARE_ID, 7, ATTRIBUTES);

    expect(mockRequest).toHaveBeenCalledTimes(2);
    expect(mockAuth.refresh).toHaveBeenCalledTimes(1);
    expect(cfgAt(1).headers?.Authorization).toBe('Bearer tok-2');
  });
});
