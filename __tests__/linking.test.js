import { Linking } from 'react-native';
import { linking, openLinkInApp, getLaunchURL } from '../src/navigation/linking';

jest.mock('../src/helpers/shareTicketsFlag', () => ({
  SHARE_TICKETS_FLAG: 'share_tickets_enabled',
  isShareTicketsEnabled: jest.fn(() => true),
}));
jest.mock('react-native-inappbrowser-reborn', () => ({
  __esModule: true,
  default: { open: jest.fn(() => Promise.resolve()) },
}));

const GUID = 'fadb1d3f-7244-420f-b551-0cc04e886ca6';

const leafRoute = (state) => {
  let route = state?.routes?.[state.routes.length - 1];
  while (route?.state) {
    route = route.state.routes[route.state.routes.length - 1];
  }
  return route;
};

const resolve = (path) => leafRoute(linking.getStateFromPath(path, linking.config));

describe('linking getStateFromPath', () => {
  it('resolves the https link-order path to LinkOrderScreen', () => {
    const state = linking.getStateFromPath(`/_api/orders/${GUID}/link-order`, linking.config);
    expect(state.routes[0].name).toBe('App');
    expect(state.routes[0].state.routes[0].name).toBe('SearchStack');
    expect(leafRoute(state)).toEqual({ name: 'LinkOrderScreen', params: { contentId: GUID } });
  });

  it('resolves the morecom link-order/{contentId} path', () => {
    expect(resolve(`link-order/${GUID}`)).toEqual({ name: 'LinkOrderScreen', params: { contentId: GUID } });
  });

  it('accepts a trailing slash and a query string', () => {
    const expected = { name: 'LinkOrderScreen', params: { contentId: GUID } };
    expect(resolve(`/_api/orders/${GUID}/link-order/?utm_source=vending`)).toEqual(expected);
    expect(resolve(`link-order/${GUID}/?utm_source=vending`)).toEqual(expected);
  });

  it('does not route a non-GUID contentId to LinkOrderScreen', () => {
    ['/_api/orders/not-a-guid/link-order', 'link-order/not-a-guid', 'link-order/..'].forEach((path) => {
      expect(resolve(path)?.name).not.toBe('LinkOrderScreen');
    });
  });

  it('keeps order-details links on EventDetails', () => {
    expect(resolve(`/order-details/${GUID}`)).toEqual({
      name: 'EventDetails',
      params: { category: 'order-details', eventGroupId: GUID },
    });
  });

  it('keeps reservation links on ReservationScreen', () => {
    expect(resolve('search/reservation/12345')).toEqual({
      name: 'ReservationScreen',
      params: { reservationId: '12345' },
    });
  });
});

describe('linking launch URL', () => {
  const LAUNCH_URL = `morecom://link-order/${GUID}`;
  // The react-native preset's Linking methods are shared jest.fn()s; put their defaults back after each test
  const defaultGetInitialURL = Linking.getInitialURL.getMockImplementation();

  beforeEach(() => {
    jest.useFakeTimers();
    Linking.addEventListener.mockClear();
    Linking.getInitialURL.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
    Linking.getInitialURL.mockImplementation(defaultGetInitialURL);
  });

  it('waits past 150 ms for a slow launch URL', async () => {
    Linking.getInitialURL.mockImplementation(
      () => new Promise((resolveUrl) => setTimeout(() => resolveUrl(LAUNCH_URL), 300)),
    );
    const result = linking.getInitialURL();
    jest.advanceTimersByTime(300);
    await expect(result).resolves.toBe(LAUNCH_URL);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('gives up after INITIAL_URL_TIMEOUT_MS when the launch URL never arrives', async () => {
    Linking.getInitialURL.mockImplementation(() => new Promise(() => {}));
    const result = linking.getInitialURL();
    jest.advanceTimersByTime(2000);
    await expect(result).resolves.toBeUndefined();
  });

  it('subscribe does not re-send the launch URL', async () => {
    Linking.getInitialURL.mockImplementation(() => Promise.resolve(LAUNCH_URL));
    const listener = jest.fn();
    const unsubscribe = linking.subscribe(listener);
    await jest.runAllTimersAsync();
    expect(Linking.getInitialURL).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('subscribe forwards url events', () => {
    const remove = jest.fn();
    Linking.addEventListener.mockReturnValueOnce({ remove });
    const listener = jest.fn();
    const unsubscribe = linking.subscribe(listener);
    const [event, onUrl] = Linking.addEventListener.mock.calls[0];
    expect(event).toBe('url');
    onUrl({ url: LAUNCH_URL });
    expect(listener).toHaveBeenCalledWith(LAUNCH_URL);
    unsubscribe();
    expect(remove).toHaveBeenCalled();
  });
});

describe('share invite links', () => {
  const TOKEN = '0123456789abcdef'.repeat(4);
  const { getActionFromState } = require('@react-navigation/native');
  const InAppBrowser = require('react-native-inappbrowser-reborn').default;
  // Required per test, so a missing module fails these tests and not the whole file.
  let isShareTicketsEnabled;
  let useShareInviteStore;

  const storedToken = () => useShareInviteStore.getState().token;

  beforeEach(() => {
    ({ isShareTicketsEnabled } = require('../src/helpers/shareTicketsFlag'));
    ({ useShareInviteStore } = require('../src/store/useShareInviteStore'));
    useShareInviteStore.getState().clearToken();
    isShareTicketsEnabled.mockReturnValue(true);
    InAppBrowser.open.mockClear();
  });

  it('routes /share/<token> to the invite screen with no token in params', () => {
    const state = linking.getStateFromPath(`/share/${TOKEN}`, linking.config);

    expect(state).toEqual({
      routes: [
        {
          name: 'App',
          state: {
            routes: [{ name: 'HomeStack', state: { routes: [{ name: 'Home' }, { name: 'ShareInviteScreen' }] } }],
          },
        },
      ],
    });
    expect(JSON.stringify(state)).not.toContain(TOKEN);
    expect(leafRoute(state).params).toBeUndefined();
  });

  it('routes the /en/ prefixed link', () => {
    [`/en/share/${TOKEN}`, `/en/share/${TOKEN}/?utm_source=email`, `share/${TOKEN}`, `/el-gr/share/${TOKEN}`].forEach(
      (path) => {
        expect(resolve(path)).toEqual({ name: 'ShareInviteScreen' });
      },
    );
  });

  it('stores the lower-cased token for the invite screen', () => {
    linking.getStateFromPath(`/share/${TOKEN.toUpperCase()}`, linking.config);
    expect(storedToken()).toBe(TOKEN);
  });

  it('ignores a token that is not 64 hex characters', () => {
    [`/share/${TOKEN.slice(1)}`, `/share/${TOKEN}0`, `/share/${'g'.repeat(64)}`, '/share/'].forEach((path) => {
      expect(resolve(path)?.name).not.toBe('ShareInviteScreen');
    });
    expect(storedToken()).toBeNull();
  });

  it('opens the browser and routes to Home when the flag is off', () => {
    isShareTicketsEnabled.mockReturnValue(false);

    const state = linking.getStateFromPath(`/share/${TOKEN}`, linking.config);

    expect(InAppBrowser.open).toHaveBeenCalledTimes(1);
    expect(InAppBrowser.open.mock.calls[0][0]).toBe(`https://www.more.com/share/${TOKEN}`);
    expect(state.routes[0].state.routes[0].name).toBe('HomeStack');
    expect(leafRoute(state)).toEqual({ name: 'Home' });
    expect(storedToken()).toBeNull();
  });

  it('opens the invite over the existing Home without resetting HomeStack', () => {
    const state = linking.getStateFromPath(`/share/${TOKEN}`, linking.config);
    const action = getActionFromState(state, linking.config);

    expect(action.type).toBe('NAVIGATE');
    expect(action.payload.params.params.screen).toBe('ShareInviteScreen');
    expect(action.payload.params.params.initial).toBe(false);
    expect(action.payload.params.params.state).toBeUndefined();
  });
});

describe('openLinkInApp', () => {
  it('hands morecom:// links straight to the subscribed navigation listener', () => {
    Linking.addEventListener.mockReturnValueOnce({ remove: jest.fn() });
    const listener = jest.fn();
    const unsubscribe = linking.subscribe(listener);
    expect(openLinkInApp('morecom://search/event/music/costa-navarino-soundtrack/')).toBe(true);
    expect(listener).toHaveBeenCalledWith('morecom://search/event/music/costa-navarino-soundtrack/');
    unsubscribe();
  });

  it('leaves https links to Linking.openURL (they may belong in the browser)', () => {
    Linking.addEventListener.mockReturnValueOnce({ remove: jest.fn() });
    const listener = jest.fn();
    const unsubscribe = linking.subscribe(listener);
    expect(openLinkInApp('https://www.more.com/gr-el/tickets/music/x/')).toBe(false);
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('returns false when navigation is not subscribed', () => {
    expect(openLinkInApp('morecom://home')).toBe(false);
  });
});

describe('getLaunchURL', () => {
  it("reuses the linking config's lookup instead of calling Linking.getInitialURL again", async () => {
    Linking.getInitialURL.mockClear();
    Linking.getInitialURL.mockImplementation(() => Promise.resolve(null));
    await linking.getInitialURL();
    await getLaunchURL();
    expect(Linking.getInitialURL).toHaveBeenCalledTimes(1);
  });
});
