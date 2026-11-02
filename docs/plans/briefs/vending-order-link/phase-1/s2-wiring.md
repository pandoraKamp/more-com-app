# Brief: S2 — wiring — PLAN-vending-order-link
Plan `docs/plans/PLAN-vending-order-link.md`, row "S2 — wiring", agent `software-engineer`.

## Why
A vending-machine link must open the new `LinkOrderScreen`:
- `https://{more.com,www.more.com,preview.more.com}/_api/orders/{contentId}/link-order`
- `morecom://link-order/{contentId}`. React Navigation strips the prefix, so the handler receives `link-order/{contentId}`.

Today `src/navigation/linking.js` `getStateFromPath` has no rule for this path, and the default parser returns
`undefined` for it. Android has no https intent filter for it. The screen (S1) and the route constant (main agent)
exist in the same phase.

## Files Owned
- `src/navigation/linkOrderDeepLink.ts`
- `src/navigation/linking.js`
- `src/navigation/SearchStack.tsx`
- `android/app/src/main/AndroidManifest.xml`

## Files Read-Only
- src/constants/routes.ts — `LINK_ORDER_ROUTES.LINK_ORDER` (`'LinkOrderScreen'`), `ROOT_ROUTES.APP`,
  `TAB_ROUTES.SEARCH_STACK`.
- __tests__/linking.test.js — the contract tests you make green (written by the main agent).
- src/screens/LinkOrder/LinkOrderScreen.tsx — S1's default export; you only import it.

Do not edit: anything under src/screens/LinkOrder/ (S1); src/constants/routes.ts, src/api/*, __tests__/linking.test.js
(main agent).

## What exists today
- `linking.js` (737 lines, already over the 400-line cap) starts `getStateFromPath` with the
  `search/event/order-details` handler. A substring-based "bouncer" list follows; none of its patterns occur in
  `/_api/orders/`.
- The reservation handler (`reservationMatch`, near the end) returns
  `{ routes: [{ name: 'App', state: { routes: [{ name: TAB_ROUTES.SEARCH_STACK, state: { routes: [{ name, params }] } }] } }] }`.
  Your state has the same shape.
- `linking.js` loads routes with `require('../constants/routes')`. A TS module required from this JS file works under
  Metro and jest.
- `SearchStack.tsx` imports `{ RESERVATION_ROUTES, SEARCH_ROUTES, COMMON_ROUTES } from '../constants/routes'` and
  registers `<Stack.Screen name={RESERVATION_ROUTES.RESERVATION} component={ReservationScreen} options={{ animation:
  'none', gestureEnabled: false  }} />`.
- `AndroidManifest.xml` has the `<!-- Universal links for order details pages -->` intent filter
  (`autoVerify="true"`, three hosts). Copy its structure but NOT its paths.

## Steps
1. Create `src/navigation/linkOrderDeepLink.ts`:
   - It imports `LINK_ORDER_ROUTES`, `ROOT_ROUTES` and `TAB_ROUTES` from `'../constants/routes'`.
   - It defines the two path patterns, each with the same GUID capture group:
     ```ts
     const HTTPS_PATH = /^\/?_api\/orders\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/link-order\/?(?:\?.*)?$/i;
     const SCHEME_PATH = /^\/?link-order\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?(?:\?.*)?$/i;
     ```
   - It exports `getLinkOrderState(path: string)`. It tries `HTTPS_PATH`, then `SCHEME_PATH`. On no match it returns
     `undefined`. On a match it returns the App → SearchStack → `LINK_ORDER_ROUTES.LINK_ORDER` state with
     `params: { contentId: match[1] }`.
   - Add a one-line comment naming both URL forms.
2. In `linking.js`, require the module at the top (`const { getLinkOrderState } = require('./linkOrderDeepLink');`).
   As the FIRST statements of `getStateFromPath`, before the order-details handler, add:
   `const linkOrderState = getLinkOrderState(path);` and `if (linkOrderState) { return linkOrderState; }`. Add a
   comment naming the vending-machine link. Change nothing else in the file.
3. In `SearchStack.tsx`, add `LINK_ORDER_ROUTES` to the existing routes import and add
   `import LinkOrderScreen from '@screens/LinkOrder/LinkOrderScreen';` beside the other screen imports. Directly after
   the `RESERVATION_ROUTES.RESERVATION` screen, add
   `<Stack.Screen name={LINK_ORDER_ROUTES.LINK_ORDER} component={LinkOrderScreen} options={{ animation: 'none', gestureEnabled: false }} />`.
4. In `AndroidManifest.xml`, directly after the order-details intent filter's closing tag, add a new filter with the
   comment `<!-- Universal links for vending machine order linking -->`:
   - `android:autoVerify="true"`, the same `VIEW` action and `DEFAULT` + `BROWSABLE` categories;
   - three `<data android:scheme="https" android:host="…" android:pathPattern="/_api/orders/.*/link-order.*" />`
     entries, for `more.com`, `www.more.com` and `preview.more.com`.

   Match the file's 12-space indentation.

## Tests (binding names)
The main agent has already written `__tests__/linking.test.js`, and the names are fixed:
1. `resolves the https link-order path to LinkOrderScreen` (`/_api/orders/{guid}/link-order`) — red if the handler is
   missing or placed after a handler that matches first.
2. `resolves the morecom link-order/{contentId} path` (`link-order/{guid}`, no leading slash) — red if only the https
   form is handled, or if the pattern requires a leading `/`.
3. `accepts a trailing slash and a query string` (both forms) — red if either pattern anchors without `/?(?:\?.*)?`.
4. `does not route a non-GUID contentId to LinkOrderScreen` (`/_api/orders/not-a-guid/link-order`,
   `link-order/not-a-guid`, `link-order/..`) — red if either id pattern is loosened to `[^/?]+`.
5. `keeps order-details links on EventDetails` — red if the new handler swallows `/order-details/{id}`.
6. `keeps reservation links on ReservationScreen` — red if the reservation handler breaks.

Make them pass without editing the test file. If you believe a test is wrong, stop and report with evidence.

## Done when
From the repo root, `node_modules/.bin/jest __tests__/linking.test.js` prints `Tests:       6 passed, 6 total`. Also
run `node_modules/.bin/eslint --max-warnings 0 src/navigation/linkOrderDeepLink.ts src/navigation/linking.js`; it
exits 0. Report both outputs verbatim. The Reanimated babel-plugin notice in the jest output is expected.

## Constraints and traps
- The gate quotes these wiring patterns verbatim; run them yourself:
  - `rg -q "getLinkOrderState\(path\)" src/navigation/linking.js`
  - `rg -q "name=\{LINK_ORDER_ROUTES.LINK_ORDER\}" src/navigation/SearchStack.tsx`
  - `rg -qF 'android:pathPattern="/_api/orders/.*/link-order.*"' android/app/src/main/AndroidManifest.xml`
- `linking.js` is over the 400-line cap. That is why the handler lives in its own module: add only the require and the
  three-line call. `SearchStack.tsx` is 159 lines.
- `SearchStack.tsx` has 2 pre-existing eslint errors. Do not fix them, and do not add any: the gate checks `<= 2`.
- Do not add the path to `linking.config.screens`: reverse mapping is out of scope.
- `getStateFromPath` cannot tell which prefix was used, so `https://www.more.com/link-order/{id}` would also resolve if
  opened in the app. That is harmless: no intent filter or AASA path routes it to the app. Add no filter for it.
- `tsc` on `SearchStack.tsx` can fail until S1's file exists. That is not yours to fix; report it if S1's file is
  missing when you finish.
- Never stage or commit. Never touch `android/settings.gradle` (it has unrelated uncommitted edits).

## Report
Files changed, both checks' verbatim output, the three wiring greps' exit codes, assumptions, mistakes and how you
corrected them, and anything unresolved.
