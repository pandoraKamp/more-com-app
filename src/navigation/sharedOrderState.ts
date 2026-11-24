import type { NavigationState, PartialState } from '@react-navigation/native';

import { ORDERS_ROUTES, ROOT_ROUTES, SHARE_ROUTES, TAB_ROUTES } from '../constants/routes';

type PartialStackState = PartialState<NavigationState>;
type StackState = NavigationState | PartialStackState;
type AnyRoute = StackState['routes'][number];

// Both branches are identical at runtime; narrowing on `stale` lets a full state keep full routes and a partial one partial.
const mapRoutes = (state: StackState, next: <R extends AnyRoute>(route: R) => R): StackState => {
  if (state.stale === false) return { ...state, routes: state.routes.map(next) };
  return { ...state, routes: state.routes.map(next) };
};

// Fresh routes without keys: an owner order that sat in OrdersStack is dropped instead of polling under the shared one.
const sharedOrderStack = (shareId: string): PartialStackState => ({
  index: 1,
  routes: [
    { name: ORDERS_ROUTES.ORDERS },
    { name: SHARE_ROUTES.SHARED_ORDER, params: { shareId, justAccepted: true } },
  ],
});

/**
 * Builds a root state whose OrdersStack shows Orders with the accepted shared order on top.
 * Every other route object keeps its key, so React Navigation does not remount the tab navigator. The OrdersStack
 * params are dropped, because a deep link's `params.state` would otherwise win over the state given here.
 */
export const buildOpenSharedOrderState = (rootState: NavigationState, shareId: string): NavigationState => {
  const appRoute = rootState.routes.find((r) => r.name === ROOT_ROUTES.APP);
  const tabState = appRoute?.state;
  if (!appRoute || !tabState) return rootState;

  const nextTab = <R extends AnyRoute>(tabRoute: R): R =>
    tabRoute.name === TAB_ROUTES.ORDERS_STACK
      ? { ...tabRoute, params: undefined, state: sharedOrderStack(shareId) }
      : tabRoute;
  const nextApp = { ...appRoute, state: mapRoutes(tabState, nextTab) };
  return { ...rootState, routes: rootState.routes.map((r) => (r === appRoute ? nextApp : r)) };
};
