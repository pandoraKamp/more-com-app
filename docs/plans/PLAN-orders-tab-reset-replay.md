# Fix: the Orders tab press replays a closed share link

> status: approved
> scope: confirmed 2026-11-24 — "Navigate, then full reset (Recommended)"; token: "No, navigation fix only
> (Recommended)"; Search tab: "Keep it separate (Recommended)"

## Problem
After a warm share link is closed, the first Orders-tab press opens a hidden `ShareInviteScreen` in HomeStack again. It
re-sends the stale invite token, and Back from Orders shows the accept screen (Galaxy A16, 4 of 4 runs,
→ knowledge:concerns/orders-tab-reset-replays-share-link.md).

- **Trigger:** the Orders `tabPress` resets the tab navigator with `{ index, routes }` and no `stale: false`
  (`src/navigation/MainNavigator.tsx:362-383`). React Navigation therefore rehydrates the tab state.
- **Replay:** rehydration rebuilds the HomeStack route's params from the App route. The App route still holds the warm
  link's `screen: 'ShareInviteScreen'`. HomeStack sees new params and navigates there
  (`node_modules/@react-navigation/core/src/useNavigationBuilder.tsx:383-404` and `:496-506`).
- **Reproduced in jest** with the real routers: the current reset mounts the share screen a second time. The concern's
  candidate (drop `params` from the other tab routes) still replays. Full chain and probe: the notes file.
- **Cost of doing nothing:** one extra failing request today. Once www serves the share API, a user who left an invite
  gets its Accept card back. The same reset replays a warm order-details link too: in jest, the Orders tap mounts the
  order again instead of the list (not run on a device).

## Goal
- **Observables:**
  - `__tests__/ordersTabReset.test.tsx` passes 5 of 5 cases (the first Acceptance block counts them, so a skipped case
    fails). Its replay cases (a), (b) and (e) failed against today's reset shape (red proof recorded in Phase 1).
  - On the Galaxy A16, after a cold launch, a warm share link and Back, the first Orders tap sends no
    `_api/ticket-shares` request, and Back from Orders lands on Home.
  - The full jest suite passes, except `__tests__/App.test.tsx`, which cannot load (cause: `## Left out`).
- **Artifacts:**
  - `src/navigation/ordersTabReset.ts` exports `resetOrdersTab(navigation, rootScreen)`.
  - `__tests__/ordersTabReset.test.tsx` drives `resetOrdersTab` on real React Navigation routers.
- **Wiring:** the Orders `tabPress` calls the helper inside `if (shouldReset)`: the seventh Acceptance block's
  multiline `rg -U` on `src/navigation/MainNavigator.tsx`. Negative: the partial reset `index: ordersRouteIndex` is gone
  from that file.

## What you are approving
A new helper, `resetOrdersTab`, replaces the inline reset in the Orders tab press. It navigates to the Orders tab
first, so the tab router puts Orders in the tab history and Back from Orders still lands on Home. Then it resets with
the full tab state, `stale: false` kept, and changes only the Orders route's stack to `[rootScreen]`. That is the
shape `useLeaveToHomeTab` already uses (`src/hooks/useLeaveToHomeTab.ts:14-17`). When the reset runs does not change
(`shouldReset`).
One side effect: the navigate drops the Orders tab route's own params (`routers/src/TabRouter.tsx:347-354`). That is
wanted: a deep link's `params.state` there would otherwise win over the reset, as `buildOpenSharedOrderState` notes.
No user-facing wording ships. Once the device check passes, the concern page is marked fixed and points at a new
pattern entry, and the knowledge line refs into `MainNavigator.tsx` that the edit moves are re-anchored; one copy in
a `concerns.md` index entry, which only a later append to its page can refresh, is recorded as stale.
`Yours to decide:` none. The fix shape, no token clearing, and a separate Search-tab fix were settled on 2026-11-24.

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| None — main agent owns every file | — | `src/navigation/ordersTabReset.ts`, `src/navigation/MainNavigator.tsx`, `__tests__/ordersTabReset.test.tsx`, `docs/knowledge/**`, `docs/plans/NOTES-orders-tab-reset-replay.md` | `src/navigation/linking.js`, `src/constants/routes.ts`, `src/hooks/useLeaveToHomeTab.ts` | — |

NO FILE OVERLAP between subagents confirmed.

Why no subagents: three small, tightly coupled files, and the red-then-green order is sequential. Phase 2 exists
because the device check needs the gate-passed code on a phone.

## Risks and stop conditions
- `navigation.getState()` must return the state after the navigate in the same handler. The probe shows it does, and
  `useLeaveToHomeTab` relies on the same at root level. Stop if the test does not show Orders focused after the helper.
- Stop if the red step does not fail cases (a), (b) and (e): the test would not discriminate.
- The device check looks for the absence of a request, so it does not depend on the share API answering. Stop and
  report if logcat shows any `_api/ticket-shares` call after the Orders tap, or if a positive control in Phase 2
  step 1 does not match (the run then proved nothing).
- Rebuild the APK before the device check when the native diff since the installed APK (`d16f46fc`) is not empty
  (5-50 min; condition and command in Phase 2). The plan itself changes no native file.

## Proof
Main agent: the Acceptance blocks, then a read-only `code-reviewer` over the diff, fixes, and one confirming review.

### Acceptance
```sh
test "$(npx jest --ci --json __tests__/ordersTabReset.test.tsx \
  | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.numPassedTests+'/'+r.numTotalTests")" = 5/5
```
```sh
npx jest --ci --testPathIgnorePatterns /node_modules/ __tests__/App.test.tsx
```
```sh
npx eslint --max-warnings 0 src/navigation/ordersTabReset.ts __tests__/ordersTabReset.test.tsx
```
```sh
test "$(npx eslint -f compact src/navigation/MainNavigator.tsx | rg -c ', (Error|Warning) - ')" = 5
```
```sh
test "$(npx tsc --noEmit -p . | rg -c 'MainNavigator|ordersTabReset')" = 5
```
```sh
npx prettier --check --end-of-line auto src/navigation/ordersTabReset.ts __tests__/ordersTabReset.test.tsx
```
```sh
rg -U -q 'if \(shouldReset\) \{\s*e\.preventDefault\(\);\s*resetOrdersTab\(navigation, rootScreen\);' src/navigation/MainNavigator.tsx
```
```sh
rc=0; rg -q "index: ordersRouteIndex" src/navigation/MainNavigator.tsx || rc=$?; test "$rc" -eq 1
```

## Left out, and references
- Clearing the invite token on exit: decided against (scope line).
- The Search tab's stale tab history: → knowledge:concerns/search-tab-reset-stale-history.md.
- Red at HEAD, excluded by the narrow filters above, not repaired: `__tests__/App.test.tsx` cannot load, because
  `App.tsx` imports `react-native-config`, an ES module the jest preset leaves untransformed
  (→ knowledge:concerns/jest-untransformed-esm-native-modules.md); and the lint, tsc and Prettier problems in
  `MainNavigator.tsx`. The app team owns the type errors and jest mocks (concerns.md, "All three repo gates");
  the lint and Prettier problems have no recorded owner.
- Evidence, probes and dry runs: `docs/plans/NOTES-orders-tab-reset-replay.md`.

<!-- approver-page-end -->

## Phase 1 — Implementation
### Baseline (observed at fc4100b0)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest, full | `npx jest --ci` | Git Bash, Windows | 1 suite failed (App.test.tsx: `SyntaxError` on `react-native-config`'s `import`, see `## Left out`); 19 passed; 108 tests |
| jest, gate | second Acceptance block | Git Bash, Windows | 19 suites, 108 tests, exit 0 |
| eslint, repo | `npx eslint .` | Git Bash, Windows | 375 errors, 1923 warnings; not gated |
| eslint, MainNavigator | fourth Acceptance block | Git Bash, Windows | 5 (lines 130, 188, 199, 292, 293; none in the Orders listener) |
| tsc | fifth Acceptance block | Git Bash, Windows | `tsc` exit 2, 514 errors; 5 match `MainNavigator\|ordersTabReset` (lines 43 ×3 and 199 ×2; none in the Orders listener); 0 in `__tests__` |
| prettier, MainNavigator | `npx prettier --check --end-of-line auto src/navigation/MainNavigator.tsx` | Git Bash, Windows | already fails; not gated |

The gates below grade files the work creates, so they are red at HEAD by construction. Each was dry-run against a
bad and a good example at planning time (third arm, `~/.claude/guides/claim-grounding.md`; detail in the notes file):

| Gate | Command | Where it ran | Observed (bad → good) |
| --- | --- | --- | --- |
| replay test | first Acceptance block | scratch probe, same jest preset | today's reset: 2 mounts, Back lands on `ShareInviteScreen`, order-details link mounts `OrderDetailsScreen` twice → fix: 1 mount, Back lands on `Home`, Orders stack `['Orders']`. Count form: file absent (HEAD) or a five-case fixture with (e) skipped (`4/5`): exit 1 → the five-case fixture: exit 0 |
| eslint, new files | third Acceptance block | Git Bash, Windows | command form on `MainNavigator.tsx`: exit 1 → on `src/hooks/useLeaveToHomeTab.ts`: exit 0 |
| prettier, new files | sixth Acceptance block | Git Bash, Windows | command form on `MainNavigator.tsx`: fails → on `src/hooks/useLeaveToHomeTab.ts`: passes |
| wiring, positive | seventh Acceptance block | Git Bash, Windows | `MainNavigator.tsx` at HEAD, a fixture with the call after the `if` block, a fixture with the call commented out: exit 1 each → fixture with the step 1 block (CRLF): exit 0 |
| wiring, negative | eighth Acceptance block | Git Bash, Windows | `MainNavigator.tsx` at HEAD: exit 1 → same fixture: exit 0 |

1. **Extract unchanged.** Create `src/navigation/ordersTabReset.ts` exporting
   `resetOrdersTab = (navigation: NavigationProp<ParamListBase>, rootScreen: string): void` (both types from
   `@react-navigation/native`; `rootScreen` stays `string` because `ORDERS_ROUTES`/`ONBOARDING_ROUTES` are not
   `as const`, and the listener's `navigation` is `any`), holding today's reset as is: `getState()`, find the Orders
   index, `CommonActions.reset({ index, routes })`. In the Orders listener, the `if (shouldReset)` block becomes
   `e.preventDefault(); resetOrdersTab(navigation, rootScreen);`, two statements on their own lines (the seventh
   Acceptance block matches that shape). Import it with `import { resetOrdersTab } from './ordersTabReset';` on the
   line after the `./navigationEvents` import in `MainNavigator.tsx`.
   Delete the inline `navigation.dispatch(CommonActions.reset(...))` and its two comments. Keep `ordersRouteIndex`,
   which still finds `ordersRoute`. Keep the `CommonActions` import: the auth-change reset still uses it.
2. **Test, red.** Write `__tests__/ordersTabReset.test.tsx`:
   - Minimal stack and tab navigators built with `createNavigatorFactory` and `useNavigationBuilder` over `StackRouter`
     and `TabRouter`, all from `@react-navigation/native`. The stack renders every route in its state. The tab renders
     a route once it has been focused and keeps it mounted, as lazy bottom tabs do. A tab that renders only the focused
     route unmounts HomeStack, and today's reset then passes (a) and (b): the red step would not discriminate.
   - Harness: `react-test-renderer` (`create`, `act`; the only renderer in `package.json` devDependencies), a
     `NavigationContainer` with a `createNavigationContainerRef()` ref, and every dispatch wrapped in `act`. Unmount the
     renderer after each case: the probe that left trees mounted logged "not wrapped in act" warnings, and with
     unmounting it logged none. A screen counts its mounts in `useEffect(() => { mounts += 1; }, [])`. Read the current
     route with `ref.getCurrentRoute()?.name` and the Orders stack's route names from `ref.getRootState()`. One `it` per
     case, five in all (the first Acceptance block counts five); each mounts a fresh tree in `beforeEach`, which also
     zeroes the mount counters and the captured tab navigation.
   - Types: the fifth Acceptance block counts `tsc` errors in this file too (`tsconfig.json` has no `include`, so
     `__tests__` is checked). Two natural reads fail on TS 5.0.4 (scratch probe: 9 errors, all from these two, then 0):
     `.find`/`.map` on a nested `state.routes` read from `ref.getRootState()` (TS2349,
     → knowledge:concerns/ts50-navigation-state-unions.md), so widen it through a local helper, as `childRoutes` in
     `src/navigation/leaveToHomeState.ts` does (its `AnyRoute` is not exported, so declare it in the test):
     `type AnyRoute = (NavigationState | PartialState<NavigationState>)['routes'][number];` and
     `const childRoutes = (route: AnyRoute | undefined): readonly AnyRoute[] => route?.state?.routes ?? [];`
     (both types from `@react-navigation/native`; this exact pair compiled clean in the round-2 probe); and passing `getParent()`, typed `NavigationProp<ParamListBase> | undefined`, to the helper (TS2345), so
     narrow it with a getter that throws when `Home` has not mounted.
   - Tree: root `App` → tabs `HomeStack [Home, ShareInviteScreen]`, `OrdersStack [Orders, OrderDetailsScreen, Login]`,
     named with the constants in `src/constants/routes.ts`. `Home` keeps `navigation.getParent()` as the tab-level
     navigation; `ShareInviteScreen` and `OrderDetailsScreen` count their mounts.
   - Warm link as the app does it: `linking.getStateFromPath(path, linking.config)`, then `ref.dispatch` the result of
     `getActionFromState(state, linking.config)` behind an `if (action)` guard (unguarded, `tsc` reports TS2345 on this
     file, and the fifth Acceptance block counts it). Mock the two modules `__tests__/linking.test.js:4-11` mocks, and
     `../src/store/useAuthStore` as `{ useAuthStore: { getState: () => ({ isAuthenticated: true }) } }`, because the
     order-details branch of `src/navigation/linking.js` requires it. Paths: `` `share/${'0123456789abcdef'.repeat(4)}` ``
     and `search/event/order-details/fadb1d3f-7244-420f-b551-0cc04e886ca6`.
   - Cases: (a) share link, `goBack()`, `resetOrdersTab(nav, 'Orders')`: one mount, current route `Orders`.
     (b) the steps of (a), then `goBack()`: current route `Home`, still one mount. (c) `ref.navigate` to `OrdersStack`,
     then to `OrderDetailsScreen` (Orders focused, stack `[Orders, OrderDetailsScreen]`): after the helper its routes are
     `['Orders']`. (d) the setup of (c), then the helper with `rootScreen` `Login`: routes are `['Login']` (from a fresh
     tree instead, a helper that only navigates with `{ screen: rootScreen }` passes all five cases; scratch probe).
     (e) order-details link (the Orders tab route now
     carries the link's `params.state`), `nav.navigate` to `HomeStack`, then the helper: routes are `['Orders']`,
     current route `Orders`, `OrderDetailsScreen` mounted once.
   - Risk-checklist areas: (a) reachability from the entry point (the real linking config builds the link) and
     lifecycle (a reset replays stale params); (b) lifecycle (tab history after the reset); (c) and (d) lifecycle
     (the Orders stack and its auth-dependent root after the reset); (e) reachability (a second real link) and
     lifecycle (the Orders tab route's deep-link params after the reset).
   - Run it. BEFORE: with today's reset, (a) fails with 2 mounts, (b) fails because Back lands on `ShareInviteScreen`,
     and (e) fails because `OrderDetailsScreen` mounts a second time and the stack stays `[Orders, OrderDetailsScreen]`
     (probe in the notes file); (c) and (d) pass. Record the failing lines as the red proof in
     `docs/plans/NOTES-orders-tab-reset-replay.md`, under a dated heading.
3. **Fix, green.** Replace the helper body; keep a doc comment that says why both steps are needed:
   ```ts
   navigation.navigate(TAB_ROUTES.ORDERS_STACK);
   const tabState = navigation.getState();
   navigation.dispatch(
     CommonActions.reset({
       ...tabState,
       routes: tabState.routes.map((route) =>
         route.name === TAB_ROUTES.ORDERS_STACK
           ? { ...route, state: { index: 0, routes: [{ name: rootScreen }] } }
           : route,
       ),
     }),
   );
   ```
   Then run `npx prettier --write --end-of-line auto src/navigation/ordersTabReset.ts __tests__/ordersTabReset.test.tsx`
   (`.prettierrc.js` sets `printWidth: 120`; the ternary on one line is 123 columns inside the function body).
   Run the test. AFTER: all five cases pass. What each case catches: (a) the partial reset and the params-dropping
   variant; (b) the same, and a spread reset without the navigate; (c) and (d) a helper that forgets the Orders stack;
   (d) also a helper that navigates with `{ screen: rootScreen }` instead of resetting (it pushes `Login` onto
   `[Orders, OrderDetailsScreen]` and passes the other four cases); (e) a helper that keeps the Orders tab route's
   params (a `merge: true` navigate passes (a)-(d) and fails only (e)), a spread reset without the navigate, and the
   partial reset.
4. Run every Acceptance block, then the review in `## Proof`.

## Phase 2 — Verification
Wiring first: re-run the last two Acceptance blocks on the tree that goes to the phone, so the device steps grade the
wired helper: the seventh block's `rg -U` (exit 0), and the `index: ordersRouteIndex` check (exit 1 from `rg`).
Galaxy A16 `RFGL517Q14Y`, production, debug build with Metro. Every `adb` call carries `-s RFGL517Q14Y`: with more
than one device attached, an unpinned `adb` errors.
- Installed APK: recorded as the `d16f46fc` debug APK (`docs/plans/NOTES-share-tickets.md`, device checks of
  2026-11-24; the 2026-11-24 repro ran on it). `adb -s RFGL517Q14Y shell dumpsys package com.more.morecom` showed
  `lastUpdateTime=2026-11-24 00:00:23`. Rebuild when `git diff d16f46fc HEAD -- android ios package.json yarn.lock
  patches` is not empty (empty at `fc4100b0`) or `lastUpdateTime` has changed. `yarn android` fails on this machine; from PowerShell run
  `$env:ANDROID_SERIAL='RFGL517Q14Y'; Set-Location android; .\gradlew.bat app:installDebug -x lint -PreactNativeDevServerPort=8081`
  (as `docs/plans/PLAN-link-order-lag.md` does). Either way, start Metro (`yarn start`) and run
  `adb -s RFGL517Q14Y reverse tcp:8081 tcp:8081`.
- App links: `adb -s RFGL517Q14Y shell pm get-app-links --user cur com.more.morecom` lists `www.more.com` under
  `Enabled` (it did on 2026-11-24). If it does not, the debug build opens the https link in the browser; run
  `adb -s RFGL517Q14Y shell pm set-app-links-user-selection --user cur --package com.more.morecom true www.more.com more.com`
  (→ knowledge:concerns/web-well-known-deeplink-files.md).
- Logs: `L=$(mktemp -d "${TMPDIR:-/tmp}/orders-tab.XXXXXX") && [ -n "$L" ]`, so no dump lands in the repo.
1. Signed in: `getOrders` (`src/api/orders.ts`) throws before any request when there is no access token, so a guest
   never logs the `Orders/v2/page` control below.
   Before each run, `adb -s RFGL517Q14Y shell am force-stop com.more.morecom`, then launch the app and do not open
   Orders first: once OrdersStack is mounted at `[Orders]`, `shouldReset` is false, and later taps never reach the
   helper with the old code or the new. Run `adb -s RFGL517Q14Y logcat -c`, so the link dump below holds only this
   run, then open the link:
   `adb -s RFGL517Q14Y shell am start -a android.intent.action.VIEW -d https://www.more.com/share/<64 hex>` (any 64-hex
   value). Wait until the accept screen has left its loading view.
   - Positive control: `adb -s RFGL517Q14Y logcat -d > "$L/link.log" && rg -q "_api/ticket-shares" "$L/link.log"`
     matches the link's own request (debug builds log request URLs: `configureOkHttp` in
     `android/app/src/main/java/com/more/morecom/MainApplication.kt`).
   - Press hardware Back, run `adb -s RFGL517Q14Y logcat -c`, tap Orders and wait for the Orders list.
     `adb -s RFGL517Q14Y logcat -d > "$L/tap.log" && rg -q "Orders/v2/page" "$L/tap.log"` matches (the dump covers
     the tap: the list request, `src/api/orders.ts`, which `HttpModule` logs as "Making GET request to: …"). Then
     `rg "_api/ticket-shares" "$L/tap.log"` finds nothing.
   - Press Back: Home shows (screenshot). Three runs.
2. The same with "Back to homepage" instead of hardware Back. One run, as a smoke check: the replay was never run
   through this button on the device. It leaves through `navigation.goBack()` (`leave` in
   `src/screens/ShareInvite/ShareInviteScreen.tsx`), the same pop of `ShareInviteScreen` that case (a)'s `goBack()`
   makes.
3. Regression: Orders tab with an order open goes back to the Orders list; Back from Orders shows Home; as a guest
   (sign out, force-stop, relaunch), the first Orders tap shows Login. Sign-out alone does not reach the helper: the
   auth-change reset in `MainNavigator.tsx` already puts `[Login]` in the Orders stack, so `shouldReset` is false.
4. Knowledge (scripts in `~/.claude/hooks/`, body files outside `docs/knowledge/`):
   - Add a `patterns.md` entry, slug `tab-level-reset` (`knowledge-add.py docs/knowledge/patterns.md tab-level-reset
     '<heading>' --body-file <file>`): tab-level resets keep `stale: false` and navigate first, with the rejected
     partial and params-dropping shapes and the order-details case (e).
   - Mark the concern fixed; keep the page and its index entry (owner decision, 2026-11-24). Removing its only section
     strands the page with no index entry, which `check-index.py` blocks, and deleting it breaks the `log.md` links
     to it (→ knowledge:concerns/knowledge-page-refs-and-removal.md). Steps (1)-(2) follow the shape of
     `concerns/firestore-missing-from-lockfile.md`; step (3) also refreshes the index entry, which that page skipped.
     The fix is not committed yet when this step runs (step 5 commits afterwards), so cite it by symbol and date,
     never by commit. Run in this order, on `docs/knowledge/concerns/orders-tab-reset-replays-share-link.md`:
     (1) `knowledge-replace.py <page> --description 'Fixed <today's date> by resetOrdersTab: the Orders tab press
     resets with the full tab state, so a closed deep link no longer replays.'`;
     (2) `knowledge-replace.py <page> '<the page's one ## heading, on one line>' --body-file <file>`, the body opening
     with its own `<!-- meta: status=superseded … -->` line (a body's own meta line wins: `carry_meta`,
     `~/.claude/hooks/_kwrite.py:130`), then "Fixed <today's date> by `resetOrdersTab`
     (`src/navigation/ordersTabReset.ts`, → knowledge:patterns/tab-level-reset.md)", then "Original finding, kept for
     history." and the old text, with its `MainNavigator.tsx` line refs replaced by symbols (the Home and Orders
     `tabPress` listeners), because the section cannot be edited once it is superseded (`_kwrite.py:125-128`);
     (3) `knowledge-add.py docs/knowledge/concerns.md orders-tab-reset-replays-share-link 'Fixed: the Orders tab press
     resets with the full tab state' --body-file <file>`, the body two or three lines: the fix shape (navigate, then
     reset with the spread tab state), the new test file and the pattern link. No `--title`/`--description`: the page
     exists (`_kindex.py:89-93`). It refreshes the `concerns.md` index entry from the new `> ` line
     (`knowledge-add.py:150-166`).
     The link to this page from `concerns/search-tab-reset-stale-history.md` stays valid; leave it.
   - Re-anchor moved refs: the new import line and the shorter Orders listener move every line below them. Run
     `rg -n 'MainNavigator' docs/knowledge` and correct each line ref that now resolves elsewhere, including bare
     `:<line>` refs that follow a `MainNavigator.tsx` ref (`mistakes/tab-press-resets-confound-probes.md`), and the
     file's line count (`455` in `architecture.md` and in `concerns.md` § "Thirteen source files exceed the 400-line
     limit"; take the new count from `wc -l`). A ref in a section: one `knowledge-replace.py` call per section.
     Two exceptions: skip `concerns/orders-tab-reset-replays-share-link.md` (its refs were replaced in the step above),
     and leave the `MainNavigator.tsx:67` quoted in `concerns/knowledge-page-refs-and-removal.md`: it describes the
     index entry this step leaves stale, so it stays true.
     A ref in a page's `> ` line (`concerns/native-stack-freeze-on-blur-noop.md`, which cites `MainNavigator.tsx:67`):
     rewrite it with `knowledge-replace.py <page> --description '<text>'`, naming `AuthenticatedNavigator`'s
     `screenOptions` by symbol instead of a line number. Its copy in the `concerns.md` index entry ("Native stack freeze
     on blur noop") keeps the stale `:67`: `knowledge-replace.py` refuses an index entry (a tombstone, `carry_meta`),
     and only a later append to that page (`knowledge-add.py`, or `knowledge-consolidate.py` moving a section there)
     refreshes it. Leave it (owner decision, 2026-11-24) and
     name it in the log entry below.
   - Add one `log.md` entry: a `## YYYY-MM-DD — event-type` heading and one summary line that also names the stale
     `MainNavigator.tsx:67` left in the `concerns.md` index entry for "Native stack freeze on blur noop". No README
     change: nothing user-facing.
5. Commits. On approval, with the status flip: the plan and notes (`docs [plans]: track PLAN-orders-tab-reset-replay`),
   then the planning-time knowledge edits already in the tree. After steps 1-4 pass, separate commits: the helper
   (`ordersTabReset.ts`), its test, the wiring (`MainNavigator.tsx`), then the knowledge update together with the
   notes file's red-proof and device-run entries.

## Out of scope
- Clearing the invite token when `ShareInviteScreen` closes.
- The Search tab press's stale history, and moving the Search reset onto the same helper.
- Other warm links that the same reset could replay: fixed by the same change. Only the share link runs on the device;
  case (e) runs the order-details link in jest.
- The lint, tsc and Prettier problems in `MainNavigator.tsx` and the App.test.tsx load failure (cause and owner:
  `## Left out`).
