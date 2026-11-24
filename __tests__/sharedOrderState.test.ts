import type { NavigationState, PartialState } from '@react-navigation/native';
import { buildOpenSharedOrderState } from '../src/navigation/sharedOrderState';

type Route = NavigationState['routes'][number];
type StackRoutes = Partial<Record<string, Route[]>>;

const SHARE_ID = 'fadb1d3f-7244-420f-b551-0cc04e886ca6';

const TAB_NAMES = ['HomeStack', 'FavouritesStack', 'SearchStack', 'OrdersStack', 'ProfileStack'];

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

// The accept screen sits on the Home tab (index 0); Orders was visited before.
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
        index: 0,
        routeNames: TAB_NAMES,
        history: [
          { type: 'route', key: 'OrdersStack-k' },
          { type: 'route', key: 'HomeStack-k' },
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

const EXPECTED_ORDERS = {
  index: 1,
  routes: [{ name: 'Orders' }, { name: 'SharedOrderScreen', params: { shareId: SHARE_ID, justAccepted: true } }],
};

describe('buildOpenSharedOrderState', () => {
  it('puts a fresh Orders under the shared order in OrdersStack', () => {
    const deepLinkParams = { screen: 'OrderDetailsScreen', params: { contentId: 'c1' } };
    const root = rootWith(
      {
        HomeStack: [route('h1', 'Home')],
        OrdersStack: [route('o1', 'Orders'), route('od1', 'OrderDetailsScreen')],
      },
      { OrdersStack: deepLinkParams },
    );
    const next = buildOpenSharedOrderState(root, SHARE_ID);

    expect(tab(next, 'OrdersStack')?.key).toBe('OrdersStack-k');
    expect(stackOf(next, 'OrdersStack')).toEqual(EXPECTED_ORDERS);
    expect(stackOf(next, 'OrdersStack')?.routes[0]).not.toHaveProperty('key');
    expect(tab(next, 'OrdersStack')?.params).toBeUndefined();

    const neverMounted = buildOpenSharedOrderState(rootWith({ HomeStack: [route('h1', 'Home')] }), SHARE_ID);
    expect(stackOf(neverMounted, 'OrdersStack')).toEqual(EXPECTED_ORDERS);
  });

  it('keeps every other tab route and key', () => {
    const root = rootWith({
      HomeStack: [route('h1', 'Home'), route('e1', 'EventDetails')],
      OrdersStack: [route('o1', 'Orders')],
      ProfileStack: [route('p1', 'Profile'), route('p2', 'MyProfile')],
    });
    const next = buildOpenSharedOrderState(root, SHARE_ID);

    expect(next.key).toBe('root');
    expect(next.index).toBe(0);
    expect(next.routes[0].key).toBe('App-k');
    expect(tabState(next).key).toBe('tab');
    expect(tabState(next).index).toBe(0);
    TAB_NAMES.filter((name) => name !== 'OrdersStack').forEach((name) => {
      expect(tab(next, name)).toBe(tab(root, name));
    });
  });
});
