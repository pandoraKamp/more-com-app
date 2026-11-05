# Brief: S1 — lag fixes — PLAN-link-order-lag
Plan `docs/plans/PLAN-link-order-lag.md`, row "S1 — lag fixes", agent `software-engineer`.

## Why
`LinkOrderScreen` feels laggy for three reasons.
1. Closing it dispatches `RESET_TO_HOME` (`src/screens/LinkOrder/LinkOrderScreen.tsx:20-31`), a root
   `CommonActions.reset` with key-less routes. React Navigation gives those routes new keys
   (`node_modules/@react-navigation/routers/src/StackRouter.tsx:144`), so `MainNavigator`, every tab and `HomeScreen`
   remount on the tap. `ReservationEventDetails.tsx` `onLeaveReservation` does the same.
2. A full-screen Lottie runs in `renderMode="SOFTWARE"` behind the buttons (`LinkOrderContent.tsx:35-41`, and
   `ErrorScreen.tsx:24-30` on the error state).
3. The screen waits for both order details and tickets (`useLinkOrder.ts:26-32`), though tickets only give the image.

The fixes: a key-preserving "leave to Home" helper, a static SVG copy of the Figma background, and the image read from
order details (backend field `imageUrl`, same URL format as `OrderTicket.imageUrl`).

## Files Owned
- `src/navigation/leaveToHomeState.ts`
- `src/hooks/useLeaveToHomeTab.ts`
- `src/screens/LinkOrder/LinkOrderBackground.tsx`
- `src/screens/LinkOrder/LinkOrderContent.tsx`
- `src/screens/LinkOrder/LinkOrderScreen.tsx`
- `src/screens/LinkOrder/useLinkOrder.ts`
- `src/components/errorHandling/ErrorScreen.tsx`
- `src/screens/Reservation/ReservationEventDetails.tsx`
- `src/types/orderDetails.ts`
- `src/mappings/getOrderDetails.ts`

## Files Read-Only
- __tests__/leaveToHomeState.test.ts and __tests__/mapOrderDetails.test.ts — the contract tests you make pass (written by the main agent).
- src/navigation/MainNavigator.tsx — the auth effect's key-preserving reset of OrdersStack, the precedent to mirror.
- src/helpers/navigationTracking.ts — `navigationRef` (`createNavigationContainerRef()`, `:12`).
- src/constants/routes.ts — `ROOT_ROUTES.APP`, `TAB_ROUTES.HOME_STACK`, `HOME_ROUTES.HOME`, `COMMON_ROUTES.EVENT_DETAILS`.
- node_modules/@react-navigation/core/src/BaseNavigationContainer.tsx — the container state is synchronous (`useSyncState`, `:98-101`), so a second dispatch sees the first.

Do not edit: the two test files, `docs/plans/**`, `docs/knowledge/**`.

## What exists today
- `MainNavigator.tsx` auth effect (`useEffect` on `isAuthenticated`) shows the pattern. It reads
  `navigationRef.getState()`, maps the `App` route → tab routes → OrdersStack, and gives OrdersStack a partial state
  `{ index: 0, routes: [{ name }] }` while every other object keeps its key. Copy that shape. Do NOT copy its
  `routes.find((r: any) …)` `any` casts.
- `ReservationEventDetails.tsx` `onLeaveReservation` deletes the reservation, hides the prompt and calls
  `setCurrentUrl(...)`, then dispatches a root reset to `App` → HomeStack `[Home, EventDetails]`. Keep the first three
  steps and replace only the dispatch. `EventDetails` must be a fresh route (no key), so it mounts and reads the new
  `currentUrl`, as it does today.
- `ErrorScreen.tsx` (default export `Error`) renders a full-screen `LottieView` gradient, then the image, title,
  subtitle and button. It has other callers app-wide; they must keep the animation.
- `LinkOrderContent.tsx` puts the `LottieView` inside the padded container. `LinkOrderScreen.tsx` has the
  module-level `RESET_TO_HOME`, `goHome`, and `LinkOrderError`, which wraps `ErrorScreen` with a Home button.
- `useLinkOrder.ts` `fetchSummary` runs `Promise.all` over `getOrderDetails` and `getOrderTickets`, and takes
  `imageUrl` from `tickets[0]`.
- `src/types/orderDetails.ts` `OrderDetails` has no image field. `mapOrderDetails` (`src/mappings/getOrderDetails.ts`)
  maps each field as `data.x || data.X || default`, and it is the only place an `OrderDetails` object is built.
- `react-native-svg` 15.15.3 is installed; `src/components/spinners/AnimatedSpinner.tsx` shows the import style.
  `RadialGradient` accepts `gradientTransform`.

## Steps
1. Create `src/navigation/leaveToHomeState.ts`. Use only type imports from `@react-navigation/native` plus the route
   constants: no React Native import, because jest loads it.
   - Export `buildLeaveToHomeState(rootState: NavigationState, closedRouteKey: string, homeRouteNames: string[]): NavigationState`.
     Find the `ROOT_ROUTES.APP` route and its tab `state`; if either is missing, return `rootState` unchanged.
   - Map each tab route. For `TAB_ROUTES.HOME_STACK`: if `homeRouteNames[0]` is `HOME_ROUTES.HOME`, reuse the
     existing `HOME_ROUTES.HOME` route object when one exists; every other name becomes `{ name }` with no key.
     Return `{ ...tabRoute, state: { index: routes.length - 1, routes } }`.
   - For any other tab whose `state.routes` holds `closedRouteKey` at index `i`: when `i === 0`, return
     `{ ...tabRoute, state: undefined }`, so the stack restarts at its root on next focus. Otherwise return
     `{ ...tabRoute, state: { index: i - 1, routes: state.routes.slice(0, i) } }`. All other tab routes come back as
     the same object.
   - Return the root state with the `App` route replaced by `{ ...appRoute, state: { ...tabState, routes: newTabRoutes } }`.
     Keep the tab `index` and `history` as they are: the hook focuses Home by `navigate` first.
2. Create `src/hooks/useLeaveToHomeTab.ts`: `useLeaveToHomeTab(homeRouteNames: string[])` returns a `useCallback`
   that does three things:
   - returns early unless `navigationRef.isReady()`;
   - calls `navigationRef.dispatch(CommonActions.navigate({ name: TAB_ROUTES.HOME_STACK }))`;
   - calls `navigationRef.dispatch(CommonActions.reset(buildLeaveToHomeState(navigationRef.getRootState(), key, homeRouteNames)))`,
     where `key` comes from `useRoute()`.

   Deps are `[key, homeRouteNames]`. Add a one-line JSDoc: it leaves the current screen for the Home tab without
   remounting the tab navigator.
3. `ReservationEventDetails.tsx`:
   - Add a module-level `const EVENT_PAGE_ROUTE_NAMES = [HOME_ROUTES.HOME, COMMON_ROUTES.EVENT_DETAILS];` and
     `const leaveToEventPage = useLeaveToHomeTab(EVENT_PAGE_ROUTE_NAMES);`.
   - In `onLeaveReservation`, replace the `navigation.dispatch(CommonActions.reset(...))` call with
     `leaveToEventPage();`.
   - Remove the imports this orphans (`CommonActions`, and `useNavigation`/`navigation` if nothing else uses them).
4. Create `src/screens/LinkOrder/LinkOrderBackground.tsx`: a default-exported component, exactly the code below. It is
   the Figma export of frame `1` (node `7729:55683`) with the outer `clipPath` dropped (the viewport clips).
   ```tsx
   import React from 'react';
   import { StyleSheet } from 'react-native';
   import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

   // Static copy of the Figma vending-flow background (frame "1", node 7729:55683). The viewBox is the part of the
   // 414x896 artwork that the 390x844 Figma frame shows, so `slice` crops it the same way on every screen size.
   const LinkOrderBackground = () => (
     <Svg style={StyleSheet.absoluteFill} viewBox="12 0 390 844" preserveAspectRatio="xMidYMin slice">
       <Defs>
         <RadialGradient
           id="linkOrderPurple"
           cx="0"
           cy="0"
           r="1"
           gradientUnits="userSpaceOnUse"
           gradientTransform="matrix(-713.891 -556.59 -626.242 803.338 502.134 -514.071)"
         >
           <Stop offset="0.25" stopColor="#703EFF" />
           <Stop offset="0.5" stopColor="#703EFF" stopOpacity="0.8" />
           <Stop offset="0.68" stopColor="#703EFF" stopOpacity="0.4" />
           <Stop offset="0.88" stopColor="#FE9EA1" stopOpacity="0" />
         </RadialGradient>
         <RadialGradient
           id="linkOrderLime"
           cx="0"
           cy="0"
           r="1"
           gradientUnits="userSpaceOnUse"
           gradientTransform="matrix(-506.88 -395.192 -444.647 570.389 -360.979 154.059)"
         >
           <Stop offset="0.25" stopColor="#DAFF33" />
           <Stop offset="0.5" stopColor="#DAFF33" stopOpacity="0.8" />
           <Stop offset="0.68" stopColor="#DAFF33" stopOpacity="0.4" />
           <Stop offset="0.88" stopColor="#DAFF33" stopOpacity="0" />
         </RadialGradient>
       </Defs>
       <Rect width="414" height="896" fill="white" />
       <Path
         d="M-287.509 -973.172C-447.083 -758.596 -482.942 -479.46 -435.734 -221.935C-391.995 16.6699 -241.859 212.879 -45.2701 348.289C139.632 475.65 367.319 530.301 592.268 486.15C806.44 444.113 963.281 282.05 1115.26 120.509C1291.66 -66.98 1504.77 -247.65 1521.49 -501.524C1540.44 -789.263 1430.59 -1087.69 1205.97 -1256.79C983.723 -1424.1 679.052 -1398.77 400.039 -1345.78C136.575 -1295.75 -124.794 -1191.97 -287.509 -973.172Z"
         fill="url(#linkOrderPurple)"
         fillRule="evenodd"
         clipRule="evenodd"
       />
       <Path
         d="M-921.644 -171.914C-1034.94 -19.5597 -1060.41 178.633 -1026.89 361.482C-995.832 530.897 -889.231 670.211 -749.648 766.355C-618.363 856.784 -456.701 895.587 -296.982 864.239C-144.914 834.392 -33.5531 719.324 74.3576 604.625C199.601 471.504 350.919 343.224 362.79 162.967C376.245 -41.3341 298.249 -253.221 138.76 -373.288C-19.0392 -492.084 -235.363 -474.098 -433.469 -436.477C-620.534 -400.953 -806.113 -327.266 -921.644 -171.914Z"
         fill="url(#linkOrderLime)"
         fillRule="evenodd"
         clipRule="evenodd"
       />
     </Svg>
   );

   export default LinkOrderBackground;
   ```
5. `LinkOrderContent.tsx`: remove `LottieView` and the `gradient` require. Wrap the return in a new root
   `<View style={styles.root}>` (`flex: 1`). Its first child is `<LinkOrderBackground />` and its second is the existing
   padded container. The background must sit outside the padding, so it reaches the status-bar area.
6. `ErrorScreen.tsx`: add an optional `background?: ReactNode` prop. Render `{background ?? <LottieView … />}` in place
   of the current `LottieView`, which stays the unchanged default. Nothing else changes.
7. `LinkOrderScreen.tsx`:
   - Delete `RESET_TO_HOME` and the imports it orphans (`CommonActions`, `ROOT_ROUTES`, `TAB_ROUTES`).
   - Add a module-level `const HOME_ROUTE_NAMES = [HOME_ROUTES.HOME];` and set
     `const goHome = useLeaveToHomeTab(HOME_ROUTE_NAMES);`.
   - In `LinkOrderError`, pass `background={<LinkOrderBackground />}` to `ErrorScreen`.
8. `useLinkOrder.ts`:
   - `fetchSummary` makes one call, `const order = await getOrderDetails(contentId).then(mapOrderDetails);`, and
     returns `imageUrl: order.imageUrl`.
   - Remove `getOrderTickets`, `mapOrderTickets` and the `Promise.all`.
   - Update the JSDoc to "Loads the order summary, including its thumbnail, in one call."
9. `src/types/orderDetails.ts`: in `OrderDetails`, after `eventName`, add
   `imageUrl: string; // Event thumbnail, same URL format as OrderTicket.imageUrl`. In `mapOrderDetails`, after
   `eventName`, add `imageUrl: data.imageUrl || data.ImageUrl || '',`.

## Tests (binding names)
The main agent writes these before you start; the names are fixed. Make them pass and never edit the files.

`__tests__/leaveToHomeState.test.ts` imports `buildLeaveToHomeState` from `../src/navigation/leaveToHomeState`. Its
root fixture is `{ stale: false, type: 'stack', key: 'root', index: 0, routeNames: ['App', 'Onboarding'], routes: [{ key: 'App-k', name: 'App', state: <tab state> }] }`.
The tab state has `stale: false`, `type: 'tab'`, `key: 'tab'`, the five `TAB_ROUTES` names, `history` and an `index`.
1. `keeps the App route key so MainNavigator does not remount` — the App key and the tab state's `key` and `index` are
   unchanged. Red if the App route loses its key.
2. `drops the origin stack state when the closed screen is its only route` — SearchStack `[LinkOrderScreen 'lo']`:
   SearchStack keeps its key and its `state` is `undefined`.
3. `keeps the routes below the closed screen with their keys` — SearchStack `[Search 's1', ExploreScreen 's2', LinkOrderScreen 'lo']`
   becomes `{ index: 1, routes: [s1, s2] }`, keys included. Red on an off-by-one slice.
4. `sets the Home tab to the existing Home route for a link-order close` — HomeStack `[Home 'h1', EventDetails 'e1']`
   with names `['Home']` becomes `{ index: 0, routes: [{ key: 'h1', name: 'Home' }] }`.
5. `builds Home then a fresh EventDetails when leaving a reservation` — `ReservationScreen 'r1'` in SearchStack
   `[Search 's1', ReservationScreen 'r1']` and HomeStack `[Home 'h1']`, with names `['Home', 'EventDetails']`.
   HomeStack becomes `{ index: 1, routes: [{ key: 'h1', name: 'Home' }, { name: 'EventDetails' }] }`; SearchStack
   becomes `[s1]`.
6. `replaces the Home stack when the reservation was opened in the Home tab` — HomeStack
   `[Home 'h1', EventDetails 'e1', ReservationScreen 'r1']` with `'r1'` closed becomes
   `{ index: 1, routes: [{ key: 'h1', name: 'Home' }, { name: 'EventDetails' }] }`, with no `'e1'`.
7. `leaves unrelated tabs untouched` — the ProfileStack route object is returned by identity (`toBe`).
8. `starts the Home stack at Home when it was never opened` — a HomeStack route with no `state` becomes
   `{ index: 0, routes: [{ name: 'Home' }] }`.

`__tests__/mapOrderDetails.test.ts` imports `mapOrderDetails` from `../src/mappings/getOrderDetails`:
1. `maps imageUrl from the camelCase field` — `{ imageUrl: 'https://www.more.com/a.jpg' }`.
2. `maps imageUrl from the PascalCase field` — `{ ImageUrl: 'https://www.more.com/a.jpg' }`.
3. `defaults imageUrl to an empty string` — `{}` gives `''`.

## Done when
From the repo root, `node_modules/.bin/jest __tests__/leaveToHomeState.test.ts __tests__/mapOrderDetails.test.ts`
prints `Tests:       11 passed, 11 total`. Report the output verbatim. The Reanimated babel-plugin notice is expected.
The main agent runs tsc, eslint and the device checks.

## Constraints and traps
- No `any`, `@ts-ignore` or eslint-disable comments, and no `console.log`. Every function is 50 lines or fewer.
- The new and zero-baseline files must lint clean with `--max-warnings 0`. `ErrorScreen.tsx` stays at 1 warning and
  `ReservationEventDetails.tsx` at 4. Do not fix or add any (baselines in the plan).
- `ReservationEventDetails.tsx` has 3 pre-existing tsc errors (`:103`, `:130`, `:137`) and `getOrderDetails.ts` 1
  (`:28`); leave them, and add none.
- Pass `homeRouteNames` as module-level constants. An inline array would change identity every render and re-create
  the callback.
- The gate quotes these wiring patterns; check them yourself:
  - `rg -q "useLeaveToHomeTab\(" src/screens/LinkOrder/LinkOrderScreen.tsx`
  - `rg -q "useLeaveToHomeTab\(" src/screens/Reservation/ReservationEventDetails.tsx`
  - `rg -q "buildLeaveToHomeState\(navigationRef.getRootState\(\)" src/hooks/useLeaveToHomeTab.ts`
  - `rg -q "<LinkOrderBackground" src/screens/LinkOrder/LinkOrderContent.tsx`
  - `rg -q "background=\{<LinkOrderBackground" src/screens/LinkOrder/LinkOrderScreen.tsx`
  - `rg -q "imageUrl: order.imageUrl" src/screens/LinkOrder/useLinkOrder.ts`
- These must be gone: `LottieView` and `in_app_gradient` from `src/screens/LinkOrder`; `getOrderTickets` and
  `mapOrderTickets` from `src/screens/LinkOrder`; and `CommonActions.reset` from `src/screens/LinkOrder` and
  `ReservationEventDetails.tsx`. `ErrorScreen.tsx` must still contain `LottieView`.
- Never stage or commit. Report a wrong brief with evidence before editing.

## Report
Files changed with line counts, the check's verbatim output, the wiring and retired-form greps' exit codes,
assumptions, mistakes and how you corrected them, and anything unresolved.
