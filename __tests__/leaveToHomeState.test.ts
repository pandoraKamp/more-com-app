import type { NavigationState, PartialState } from '@react-navigation/native';
import { buildLeaveToHomeState } from '../src/navigation/leaveToHomeState';

type Route = NavigationState['routes'][number];
type StackRoutes = Partial<Record<string, Route[]>>;

const TAB_NAMES = ['HomeStack', 'FavouritesStack', 'SearchStack', 'OrdersStack', 'ProfileStack'];

// Each stack's first declared screen, which React Navigation lists first in `routeNames`.
const STACK_ROOTS: Record<string, string> = {
  HomeStack: 'Home',
  FavouritesStack: 'Favourites',
  SearchStack: 'Search',
  OrdersStack: 'Orders',
  ProfileStack: 'Profile',
};

const route = (key: string, name: string): Route => ({ key, name });

const stackState = (name: string, routes: Route[]): NavigationState => ({
  stale: false,
  type: 'stack',
  key: `${name}-state`,
  index: routes.length - 1,
  routeNames: [STACK_ROOTS[name], ...routes.map((r) => r.name).filter((n) => n !== STACK_ROOTS[name])],
  routes,
});

const tabRoute = (name: string, routes?: Route[], params?: object): Route => ({
  key: `${name}-k`,
  name,
  ...(routes ? { state: stackState(name, routes) } : {}),
  ...(params ? { params } : {}),
});

// The user is on the Search tab (index 2), having visited Home first.
const rootWith = (stacks: StackRoutes, params: Partial<Record<string, object>> = {}): NavigationState => ({
  stale: false,
  type: 'stack',
  key: 'root',
  index: 0,
  routeNames: ['App', 'Onboarding'],
  routes: [
    {
      key: 'App-k',
      name: 'App',
      state: {
        stale: false,
        type: 'tab',
        key: 'tab',
        index: 2,
        routeNames: TAB_NAMES,
        history: [
          { type: 'route', key: 'HomeStack-k' },
          { type: 'route', key: 'SearchStack-k' },
        ],
        routes: TAB_NAMES.map((name) => tabRoute(name, stacks[name], params[name])),
      } as NavigationState,
    },
  ],
});

const tabState = (state: NavigationState) => state.routes[0].state as NavigationState;

const tab = (state: NavigationState, name: string) => tabState(state).routes.find((r) => r.name === name);

const stackOf = (state: NavigationState, name: string) =>
  tab(state, name)?.state as PartialState<NavigationState> | undefined;

const HOME = ['Home'];
const EVENT_PAGE = ['Home', 'EventDetails'];

describe('buildLeaveToHomeState', () => {
  it('keeps the App route key so MainNavigator does not remount', () => {
    const root = rootWith({ SearchStack: [route('lo', 'LinkOrderScreen')] });
    const next = buildLeaveToHomeState(root, 'lo', HOME);

    expect(next.routes[0].key).toBe('App-k');
    expect(tabState(next).key).toBe('tab');
    expect(tabState(next).index).toBe(2);
  });

  // Not `state: undefined`: a stack first mounted by a deep link keeps `params.screen` as its router's
  // initialRouteName, so an empty state would mount the closed screen again.
  it('restarts the origin stack at its root when the closed screen is its only route', () => {
    const deepLinkParams = { initial: true, screen: 'LinkOrderScreen', params: { contentId: 'c1' } };
    const root = rootWith({ SearchStack: [route('lo', 'LinkOrderScreen')] }, { SearchStack: deepLinkParams });
    const next = buildLeaveToHomeState(root, 'lo', HOME);

    expect(tab(next, 'SearchStack')?.key).toBe('SearchStack-k');
    expect(stackOf(next, 'SearchStack')).toEqual({ index: 0, routes: [{ name: 'Search' }] });
    expect(tab(next, 'SearchStack')?.params).toBeUndefined();
  });

  // A deep link's `params.state` would win over the state we hand the stack, so the closed tab's params are dropped.
  it('keeps the routes below the closed screen with their keys', () => {
    const s1 = route('s1', 'Search');
    const s2 = route('s2', 'ExploreScreen');
    const deepLinkParams = { state: { index: 1, routes: [{ name: 'Search' }, { name: 'LinkOrderScreen' }] } };
    const root = rootWith({ SearchStack: [s1, s2, route('lo', 'LinkOrderScreen')] }, { SearchStack: deepLinkParams });
    const next = buildLeaveToHomeState(root, 'lo', HOME);

    expect(stackOf(next, 'SearchStack')).toEqual({ index: 1, routes: [s1, s2] });
    expect(tab(next, 'SearchStack')?.params).toBeUndefined();
  });

  it('sets the Home tab to the existing Home route for a link-order close', () => {
    const root = rootWith({
      HomeStack: [route('h1', 'Home'), route('e1', 'EventDetails')],
      SearchStack: [route('lo', 'LinkOrderScreen')],
    });
    const next = buildLeaveToHomeState(root, 'lo', HOME);

    expect(stackOf(next, 'HomeStack')).toEqual({ index: 0, routes: [{ key: 'h1', name: 'Home' }] });
  });

  it('builds Home then a fresh EventDetails when leaving a reservation', () => {
    const s1 = route('s1', 'Search');
    const root = rootWith({
      HomeStack: [route('h1', 'Home')],
      SearchStack: [s1, route('r1', 'ReservationScreen')],
    });
    const next = buildLeaveToHomeState(root, 'r1', EVENT_PAGE);

    expect(stackOf(next, 'HomeStack')).toEqual({
      index: 1,
      routes: [{ key: 'h1', name: 'Home' }, { name: 'EventDetails' }],
    });
    expect(stackOf(next, 'SearchStack')).toEqual({ index: 0, routes: [s1] });
  });

  it('replaces the Home stack when the reservation was opened in the Home tab', () => {
    const root = rootWith({
      HomeStack: [route('h1', 'Home'), route('e1', 'EventDetails'), route('r1', 'ReservationScreen')],
    });
    const next = buildLeaveToHomeState(root, 'r1', EVENT_PAGE);

    expect(stackOf(next, 'HomeStack')).toEqual({
      index: 1,
      routes: [{ key: 'h1', name: 'Home' }, { name: 'EventDetails' }],
    });
  });

  it('leaves unrelated tabs untouched', () => {
    const root = rootWith({
      SearchStack: [route('lo', 'LinkOrderScreen')],
      ProfileStack: [route('p1', 'Profile'), route('p2', 'MyProfile')],
    });
    const next = buildLeaveToHomeState(root, 'lo', HOME);

    expect(tab(next, 'ProfileStack')).toBe(tab(root, 'ProfileStack'));
  });

  it('starts the Home stack at Home when it was never opened', () => {
    const root = rootWith({ SearchStack: [route('lo', 'LinkOrderScreen')] });
    const next = buildLeaveToHomeState(root, 'lo', HOME);

    expect(stackOf(next, 'HomeStack')).toEqual({ index: 0, routes: [{ name: 'Home' }] });
  });
});
