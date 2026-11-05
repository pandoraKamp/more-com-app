# Leave to Home tab
> useLeaveToHomeTab + buildLeaveToHomeState close a screen and land on Home without remounting MainNavigator.

## Leave a screen for the Home tab with useLeaveToHomeTab, a key-preserving reset, not a root CommonActions.reset
<!-- meta: status=current confidence=verified scope=navigation last-verified=2026-11-05 -->
`useLeaveToHomeTab(homeRouteNames)` (`src/hooks/useLeaveToHomeTab.ts`) closes the current screen and lands on the Home tab without remounting `MainNavigator`. LinkOrder's Done / Not mine / error Home (`src/screens/LinkOrder/LinkOrderScreen.tsx`, `HOME_ROUTE_NAMES`) and the reservation "leave" (`src/screens/Reservation/ReservationEventDetails.tsx`, `EVENT_PAGE_ROUTE_NAMES`) use it.

It dispatches `navigate(HomeStack)` and then `reset(buildLeaveToHomeState(navigationRef.getRootState(), key, names))`. The second dispatch sees the first because the container state is synchronous (`useSyncState`). The pure builder (`src/navigation/leaveToHomeState.ts`) keeps every existing route object and key. It sets HomeStack to `[existing Home, …fresh names]`. In the tab that held the closed screen it keeps the routes below it, or, when the closed screen was that stack's only route, restarts the stack at its first declared screen (`state.routeNames[0]`). It also drops that tab route's `params`, because a deep link's `params.state` would win over the given state (`useNavigationBuilder.tsx:422-433`). Contract: `__tests__/leaveToHomeState.test.ts`.

Rejected options:
- **A key-less root `CommonActions.reset` to `App`** (the old `RESET_TO_HOME`). It remounts the whole tab tree (→ knowledge:concerns/root-reset-remounts-tabs.md).
- **`state: undefined` for an emptied origin stack.** A stack first mounted by a deep link keeps `params.screen` as its router's frozen `initialRouteName` (`node_modules/@react-navigation/core/src/useNavigationBuilder.tsx:279-288`), so it re-initialises to the closed screen (`:410-421`). On the device this re-mounted LinkOrderScreen in the background.
- **Clearing `params`.** The router's initial route stays `LinkOrderScreen`, now without `contentId`.

Pass `homeRouteNames` as module-level constants so the callback identity is stable. On the device, Home/Done now logs 1 JS line instead of 36 (no `fetchAndActivate`, no `banner_view`), and a Favourites sub-screen survives (`docs/plans/NOTES-link-order-lag.md`).

Known trade-off: screens dropped by the reset get no `beforeRemove`, so `EventDetailsScreen`'s `beforeRemove` `fetchFavourites` (`src/screens/Home/EventDetailsScreen.tsx:219`) does not run for an EventDetails dropped from HomeStack.
