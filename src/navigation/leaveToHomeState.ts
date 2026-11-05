import type { NavigationState, PartialState } from '@react-navigation/native';

import { HOME_ROUTES, ROOT_ROUTES, TAB_ROUTES } from '../constants/routes';

type PartialStackState = PartialState<NavigationState>;
type StackState = NavigationState | PartialStackState;
type AnyRoute = StackState['routes'][number];

// A kept route may carry a full nested state, which React Navigation accepts inside a partial state;
// only the typings reject it (`stale: false` vs `stale?: true`), so this cast is the one bridge.
const toPartialRoutes = (routes: AnyRoute[]) => routes as PartialStackState['routes'];

const childRoutes = (route: AnyRoute): readonly AnyRoute[] => route.state?.routes ?? [];

// Home stack routes: reuse the mounted Home route (keeps its key), every other name is a fresh route.
const buildHomeRoutes = (homeRoute: AnyRoute, homeRouteNames: string[]): AnyRoute[] => {
  const existingHome = childRoutes(homeRoute).find((r) => r.name === HOME_ROUTES.HOME);
  return homeRouteNames.map((name, i) => (i === 0 && name === HOME_ROUTES.HOME && existingHome ? existingHome : { name }));
};

const showHome = <R extends AnyRoute>(tabRoute: R, homeRouteNames: string[]): R => {
  const routes = buildHomeRoutes(tabRoute, homeRouteNames);
  const state: PartialStackState = { index: routes.length - 1, routes: toPartialRoutes(routes) };
  return { ...tabRoute, state };
};

// The stack's first declared screen. An empty state is not enough: a stack first mounted by a deep link keeps
// `params.screen` as its router's initialRouteName, so it would mount the closed screen again.
const rootRoutes = (tabRoute: AnyRoute): AnyRoute[] => {
  const rootName = tabRoute.state?.routeNames?.[0];
  return rootName ? [{ name: rootName }] : [];
};

// Removes the closed screen (and anything above it) from the stack it was opened in. The tab's params are dropped:
// a deep link's `params.state` would otherwise win over the state given here (useNavigationBuilder rehydration).
const closeInTab = <R extends AnyRoute>(tabRoute: R, closedRouteKey: string): R => {
  const stackRoutes = childRoutes(tabRoute);
  const i = stackRoutes.findIndex((r) => r.key === closedRouteKey);
  if (i === -1) return tabRoute;
  const routes = i === 0 ? rootRoutes(tabRoute) : stackRoutes.slice(0, i);
  // Only a type guard: a mounted stack's full state always has routeNames.
  if (!routes.length) return { ...tabRoute, params: undefined, state: undefined };
  const state: PartialStackState = { index: routes.length - 1, routes: toPartialRoutes(routes) };
  return { ...tabRoute, params: undefined, state };
};

// Both branches are identical at runtime; narrowing on `stale` lets a full state keep full routes and a partial one partial.
const mapRoutes = (state: StackState, next: <R extends AnyRoute>(route: R) => R): StackState => {
  if (state.stale === false) return { ...state, routes: state.routes.map(next) };
  return { ...state, routes: state.routes.map(next) };
};

/**
 * Builds a root state that shows the Home tab with `homeRouteNames` and removes the closed screen from its stack.
 * Every existing route object keeps its key, so React Navigation does not remount the tab navigator.
 */
export const buildLeaveToHomeState = (
  rootState: NavigationState,
  closedRouteKey: string,
  homeRouteNames: string[],
): NavigationState => {
  const appRoute = rootState.routes.find((r) => r.name === ROOT_ROUTES.APP);
  const tabState = appRoute?.state;
  if (!appRoute || !tabState) return rootState;

  const nextTab = <R extends AnyRoute>(tabRoute: R): R =>
    tabRoute.name === TAB_ROUTES.HOME_STACK ? showHome(tabRoute, homeRouteNames) : closeInTab(tabRoute, closedRouteKey);
  const nextApp = { ...appRoute, state: mapRoutes(tabState, nextTab) };
  return { ...rootState, routes: rootState.routes.map((r) => (r === appRoute ? nextApp : r)) };
};
