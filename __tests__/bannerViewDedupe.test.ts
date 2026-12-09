let mockAppStateListener: (state: string) => void = () => {};
jest.mock('react-native', () => ({
  AppState: {
    addEventListener: (_: string, listener: (state: string) => void) => {
      mockAppStateListener = listener;
      return { remove: jest.fn() };
    },
  },
}));

// require (not import) so the module registers its AppState listener after mockAppStateListener is initialized
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { shouldLogBannerView, resetBannerViewDedupe } = require('../src/helpers/bannerViewDedupe');

describe('shouldLogBannerView', () => {
  let now = 0;
  beforeEach(() => {
    resetBannerViewDedupe();
    jest.spyOn(Date, 'now').mockImplementation(() => now);
  });
  afterEach(() => jest.restoreAllMocks());

  it('logs a banner once per section, even if its section remounts', () => {
    expect(shouldLogBannerView('theatre', 'Show A')).toBe(true);
    expect(shouldLogBannerView('theatre', 'Show A')).toBe(false);
    expect(shouldLogBannerView('theatre', 'Show B')).toBe(true);
  });

  it('counts the same banner separately in different sections', () => {
    expect(shouldLogBannerView('popular', 'Show A')).toBe(true);
    expect(shouldLogBannerView('featured', 'Show A')).toBe(true);
  });

  it('keeps the dedupe after a short background, resets after 30+ minutes (new GA session)', () => {
    shouldLogBannerView('carousel', 'Vodafone 1+1');

    mockAppStateListener('background');
    now += 5 * 60 * 1000;
    mockAppStateListener('active');
    expect(shouldLogBannerView('carousel', 'Vodafone 1+1')).toBe(false);

    mockAppStateListener('background');
    now += 30 * 60 * 1000;
    mockAppStateListener('active');
    expect(shouldLogBannerView('carousel', 'Vodafone 1+1')).toBe(true);
  });
});
