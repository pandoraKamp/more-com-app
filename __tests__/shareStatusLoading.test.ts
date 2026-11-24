import { refreshShareStatus, useShareStatusStore } from '../src/screens/OrderDetails/sendTickets/useShareStatus';
import { getShareStatus } from '../src/api/ticketShares';
import type { ShareStatus } from '../src/types/ticketShares';

jest.mock('../src/store', () => ({
  useAuthStore: { subscribe: jest.fn() },
  useOrdersStore: jest.fn(),
}));

jest.mock('../src/api/ticketShares', () => ({
  getShareStatus: jest.fn(),
}));

jest.mock('@react-native-firebase/remote-config', () => ({
  __esModule: true,
  default: () => ({ getValue: jest.fn() }),
}));

const mockGetShareStatus = getShareStatus as jest.MockedFunction<typeof getShareStatus>;

const STATUS: ShareStatus = { canShare: true, reason: null, isSignedIn: true, tickets: [] };

const deferred = () => {
  let resolve!: (status: ShareStatus) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<ShareStatus>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const loadingId = () => useShareStatusStore.getState().loadingContentId;

describe('share status loading', () => {
  beforeEach(() => {
    mockGetShareStatus.mockReset();
    useShareStatusStore.setState({ contentId: null, status: null, loadingContentId: null });
  });

  it('sets loadingContentId during the request and clears it on success', async () => {
    const request = deferred();
    mockGetShareStatus.mockReturnValueOnce(request.promise);

    const pending = refreshShareStatus('A');
    expect(loadingId()).toBe('A');

    request.resolve(STATUS);
    await pending;
    expect(loadingId()).toBeNull();
    expect(useShareStatusStore.getState()).toMatchObject({ contentId: 'A', status: STATUS });
  });

  it('clears loadingContentId on failure and keeps the store', async () => {
    const request = deferred();
    mockGetShareStatus.mockReturnValueOnce(request.promise);

    const pending = refreshShareStatus('A');
    expect(loadingId()).toBe('A');

    request.reject(new Error('500'));
    await expect(pending).resolves.toBeNull();
    expect(loadingId()).toBeNull();
    expect(useShareStatusStore.getState().status).toBeNull();
  });

  it('keeps the newer request loading when an older one settles after it started', async () => {
    const older = deferred();
    const newer = deferred();
    mockGetShareStatus.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);

    const olderPending = refreshShareStatus('A');
    const newerPending = refreshShareStatus('B');
    expect(loadingId()).toBe('B');

    older.resolve(STATUS);
    await olderPending;
    expect(loadingId()).toBe('B');
    expect(useShareStatusStore.getState().status).toBeNull();

    newer.reject(new Error('500'));
    await newerPending;
    expect(loadingId()).toBeNull();
  });
});
