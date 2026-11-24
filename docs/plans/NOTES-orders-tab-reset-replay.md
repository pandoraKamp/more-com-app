# Notes: Orders tab reset replays a closed share link

Evidence for `docs/plans/PLAN-orders-tab-reset-replay.md`. Retires with the plan.

## 2026-11-24 — mechanism, read in the installed source

React Navigation versions: core 6.4.17, routers 6.1.9, native 6.1.18, bottom-tabs 6.6.1 (each `package.json`).

1. The warm share link's state is `App → HomeStack → [Home, ShareInviteScreen]` (`src/navigation/shareInviteDeepLink.ts:16-23,44-45`).
   `getActionFromState` turns it into `navigate('App', { initial: true, screen: 'HomeStack', params: { initial: false,
   screen: 'ShareInviteScreen' } })` (`node_modules/@react-navigation/core/src/getActionFromState.tsx:96-121`; the
   `initial: false` comes from `initialRouteName: 'Home'` in `src/navigation/linking.js:645-647`).
2. The root stack replaces the existing App route's params with those (`routers/src/StackRouter.tsx:441-449`). Nothing
   clears them afterwards.
3. The Orders `tabPress` reset (`src/navigation/MainNavigator.tsx:367-383`) has no `stale: false`. `BaseRouter`
   returns a partial state as is (`routers/src/BaseRouter.tsx:50-68`), so the tab navigator rehydrates it
   (`core/src/useNavigationBuilder.tsx:410-434`).
4. Rehydration takes `initialRouteParamList[HomeStack]` from the App route's `params.params`, because
   `params.screen === 'HomeStack'` and `initial !== false` (`core/src/useNavigationBuilder.tsx:383-404`), and merges it
   under the route's params (`routers/src/TabRouter.tsx:203-211`). The HomeStack route gets a new params object.
5. HomeStack sees `route.params !== previousParams` with a `screen` string and navigates to `ShareInviteScreen`
   (`core/src/useNavigationBuilder.tsx:496-506`).
6. A reset that keeps `stale: false` skips steps 3-5: `BaseRouter` returns it with the same route objects, and the tab
   navigator uses it without rehydrating.
7. `navigation.navigate(name)` without `merge` replaces the tab route's params with `undefined` when the screen has no
   `initialParams` (`routers/src/TabRouter.tsx:347-354`). Orders has none.

## 2026-11-24 — jest probe (scratch file, not committed)

Minimal stack and tab navigators on `useNavigationBuilder` with `StackRouter`/`TabRouter`; the tab renders only the
routes it has focused, as lazy bottom tabs do. Tree: root `[App]` → tabs `HomeStack [Home, ShareInviteScreen]`,
`OrdersStack [Orders]`. Warm link dispatched with `getActionFromState`, then `goBack()`. Run with
`npx jest --rootDir <repo> --roots <scratch> --modulePaths <repo>/node_modules --ci`. All five passed, each asserting
or logging:

| Case | Observed |
| --- | --- |
| Current partial reset `{ index, routes }` | share screen mounted a 2nd time |
| Current partial reset, then `goBack()` (added during the fold) | current route `Orders`, then `ShareInviteScreen`; 2 mounts |
| Navigate, then reset with the spread tab state | mounted once; current route `Orders`; `goBack()` lands on `Home` |
| Partial reset that drops `params` on the other tab routes | mounted a 2nd time (the concern's candidate fails) |
| Search-style reset `{ ...state, index }` from Home | history stays `["HomeStack"]`; `goBack()` logs "GO_BACK was not handled" |

Importing everything from `@react-navigation/native` (a direct dependency) instead of core/routers, re-run after the
fold added the fifth case: same five results (5 passed; Back after today's reset lands on `ShareInviteScreen`).

## 2026-11-24 — scope answers

- Fix shape: "Navigate, then full reset (Recommended)".
- Token clearing on exit: "No, navigation fix only (Recommended)".
- Search tab history: "Keep it separate (Recommended)"; recorded in `docs/knowledge/concerns/search-tab-reset-stale-history.md`.

## 2026-11-24 — census

- `index: ordersRouteIndex` appears once in `src/` (`src/navigation/MainNavigator.tsx:369`).
- `OrdersStack` reads no route params (`src/navigation/OrdersStack.tsx`). The Orders tab route's params only steer the
  nested navigator (`screen`, `params`, `state`).
- Other resets: the checkout resets (`src/screens/Home/EventDetailsScreen.tsx:535,793,1335`,
  `src/screens/SmartCheckout/SmartCheckoutScreen.tsx:45`) rebuild `App` without a key, which remounts the tab
  navigator with fresh routes, so no params replay. `buildOpenSharedOrderState`, `buildLeaveToHomeState` and the
  auth-change reset (`src/navigation/MainNavigator.tsx:155-175`) keep the tab state's `stale: false`.
  `OrderDetailsHeader` resets its own stack. `safeReset` (`src/helpers/safeNavigation.ts:99`) has no callers.

## 2026-11-24 — dry runs of the criteria about files the work creates

| Criterion form | Bad fixture | Good fixture |
| --- | --- | --- |
| `rg -q "resetOrdersTab\(navigation, rootScreen\)"` (planning form, superseded by the next row) | `MainNavigator.tsx` at HEAD: exit 1 | four-line fixture with the new call: exit 0 |
| block 7, anchored `rg -U 'if \(shouldReset\) \{\s*e\.preventDefault\(\);\s*resetOrdersTab\(navigation, rootScreen\);'` (pressure round 1, P5, CRLF copies of `MainNavigator.tsx`) | HEAD rc=1; unconditional call rc=1; commented-out call rc=1 | fixed copy rc=0 (the old plain `rg -q` passed the unconditional and commented copies) |
| block 1, `--json` count `5/5` (pressure round 2) | same five-case fixture with `it.skip` on (e): prints `4/5`, rc=1; exact string at HEAD: "No tests found", then a JSON parse error, rc=1 | five-case fixture: rc=0 |
| `rc=0; rg -q "index: ordersRouteIndex" … \|\| rc=$?; test "$rc" -eq 1` | `MainNavigator.tsx` at HEAD: exit 1 | same fixture: exit 0 |
| `npx eslint --max-warnings 0 <file>` | `MainNavigator.tsx`: exit 1 | `src/hooks/useLeaveToHomeTab.ts`: exit 0 |
| `npx prettier --check --end-of-line auto <file>` | `MainNavigator.tsx`: fails | `src/hooks/useLeaveToHomeTab.ts`: passes |
| replay test | probe, today's reset: 2 mounts; Back lands on `ShareInviteScreen` | probe, navigate then full reset: 1 mount; Back lands on `Home` |

## 2026-11-24 — pressure evidence (rounds 1 and 2)

- **Case (e), order-details link (round 1, P1):** today's reset leaves `["Orders","OrderDetailsScreen"]`, current
  `OrderDetailsScreen`, details mounted twice; the fix gives `["Orders"]`, current `Orders`, once; a `merge: true`
  navigate also fails (e) (details twice). A focused-only tab (one current route) lets today's reset pass (a) and (b).
- **Five-case suite (round 2):** fix `6 passed` (with both (d) starts); today's reset fails (a) `Expected: 1 Received: 2`,
  (b) `Expected: "Home" Received: "ShareInviteScreen"` and (e), passes (c) and (d); a `navigate(ORDERS_STACK,
  { screen: rootScreen })`-only helper fails only (d) started from `[Orders, OrderDetailsScreen]`.
- **tsc (rounds 1-2):** helper typed `(navigation: NavigationProp<ParamListBase>, rootScreen: string): void` and a
  MainNavigator-style caller: no errors. Plan-shaped test without the type fixes: 9 errors (TS2349 on nested
  `.find`/`.map`, TS2345 on `getParent()`); with `childRoutes` and a throwing getter: rc=0; without the `if (action)`
  guard: TS2345. Baseline MainNavigator lines: `(43,42) (43,59) (43,69)` TS7031, `(199,29) (199,36)` TS7006.
- **Prettier (round 1, P4):** the one-line ternary in step 3 measured 123 columns and failed `--check`; `--write`
  produced the three-line form now in the plan.
- **Device, read-only (round 1, P6-P7):** only `RFGL517Q14Y` attached; app links `Enabled: www.more.com more.com`;
  installed `versionName=1.5.1`, `lastUpdateTime=2026-11-24 00:00:23`; `git diff --stat d16f46fc HEAD -- android ios
  package.json yarn.lock patches` empty.
- **Phase 2 log checks (round 1, log fixtures):** good log: control rc=0, absence rc=1; replay log: absence rc=0
  (stop); empty log: control rc=1 (stop); a failed adb dump chained with `&&`: rc=1.
- **Knowledge writes during the rounds:** round 1 corrected the concern page's "Wider" bullet (case (e) now run in
  jest) and added a `log.md` entry; round 2 added `concerns/knowledge-page-refs-and-removal.md`.

## Open review findings

Verdict: NOT READY (pressure, 2026-11-24, plan 5bcca89e4014)
- [closed] Phase 2 step 4's concern retirement strands the page: `--remove` on its only section keeps the H1 and `> ` line, and removing the `concerns.md` entry then trips `check-index.py` ("page has no index entry"); deleting the page breaks three `log.md` links. Owner to choose: mark the page fixed (recommended) or delete it (pressure, 2026-11-24) — owner chose "mark it fixed"; folded 2026-11-24; the fix-check failed it (the "Fixed in `<sha>`" text could not be filled before step 5's commits; the re-anchor sweep would hit the superseded section); repaired: cite the fix by symbol and date, replace the history text's line refs inside step (2), exempt that page from the sweep; repair accepted by the owner 2026-11-24 — folded 2026-11-24
- [closed] Phase 2 step 4 gives no action for the `concerns.md` index entry citing `MainNavigator.tsx:67`, which the new import moves to `:68`; `knowledge-replace.py` refuses index entries. Owner to choose: record it as stale in the log entry (recommended) or refresh it via a `knowledge-add.py` append (pressure, 2026-11-24) — owner chose "record it as stale"; folded 2026-11-24; the fix-check failed it (the page said "no script may edit" the entry; the sweep would "correct" a true `:67` quote); repaired: page wording now "only a later append to its page can refresh", sweep exempts the quote in `concerns/knowledge-page-refs-and-removal.md`; repair accepted by the owner 2026-11-24 — folded 2026-11-24

Verdict: NEEDS REVISION (plan-review, 2026-11-24, plan 3cdc3a410153)
- [closed] Goal uses singular "Observable:"/"Artifact:" labels, so lint's done-categories check fails; use the plural group labels (plan-review, 2026-11-24) — folded 2026-11-24
- [closed] Ownership table lacks the "NO FILE OVERLAP between subagents confirmed." line that lint requires (plan-review, 2026-11-24) — folded 2026-11-24
- [closed] Phase 2 has no Wiring assertion; point it at the Wiring legs of the Acceptance block (plan-review, 2026-11-24) — folded 2026-11-24
- [closed] Acceptance line 87 starts with `!`; use `rc=0; rg -q … || rc=$?; test "$rc" -eq 1` (plan-review, 2026-11-24) — folded 2026-11-24
- [closed] Step 2's expected red is wrong: today's reset also fails case (b), because Back from Orders lands on the replayed share screen; say "(a) and (b) fail", add a labeled BEFORE line, and name each case's risk-checklist area (plan-review, 2026-11-24) — folded; the fix-check failed the notes' "same four results" line; repaired by re-running all five cases with the native imports; repair accepted by the owner 2026-11-24 — folded 2026-11-24
- [closed] Baseline has no rows for the gates on files the work creates (single test, new-file eslint and prettier, both wiring greps); record the third-arm dry runs above (plan-review, 2026-11-24) — folded 2026-11-24
- [closed] The App.test.tsx exclusion names no mechanism or owner; cite the recorded cause (App.tsx → ESM `react-native-config`, untransformed by the jest preset) and its concern pages (plan-review, 2026-11-24) — folded; the fix-check failed "the app team owns that cleanup" as wider than its source; repaired to name the app team for type errors and jest mocks only; repair accepted by the owner 2026-11-24 — folded 2026-11-24

## Run log (pressure, 2026-11-24)

- **Round 1** (3 reviewers; every dimension owned): 15 folds — cold relaunch before each device run; fail-closed
  logcat check with serial, `&&` chains and two positive controls; keep focused tabs mounted in the test; case (e) for
  the params drop; a named test harness; helper parameter types; Prettier-shaped snippet plus `--write`; wiring grep
  anchored inside `if (shouldReset)`; APK commit, build commands and app-link precondition; guest regression after a
  relaunch; explicit knowledge steps; red proof recorded in these notes; separate commits; "Back to homepage" as a
  smoke check; tsc baseline lines. Rejected 6 (tsc traps disproved by probe; Git Bash path conversion already
  measured). 5 PLAUSIBLE claims probed. Page changed: 104 → 107 lines.
- **Round 2** (3 reviewers; every dimension owned): 10 folds — test count `5/5` through `--json`; one `it` per case
  with a fresh tree; test-file type fixes; case (d) starts from a stacked Orders; the import line; signed-in user;
  `logcat -c` before the link; knowledge routes per ref type; "one live link in `docs/knowledge/`"; two-line log
  entry. Rejected 7 (no tsc error on `getStateFromPath`; tab-child navigation equivalence read in
  `useNavigationCache.tsx:94-100`; no import-order lint rule; no fixed suite count for block 2; wiring proven on device;
  commits are not page scope; ownership-table polish). 5 PLAUSIBLE claims probed. Raised 2 decisions. Page changed:
  107 → 108 lines.
- **Codex leg:** skipped in both rounds; the Codex CLI is not installed. External pass: off.
- **Tamper check:** git status and HEAD (`fc4100b0`) unchanged across both rounds apart from the runners' knowledge
  writes.
- **Fix-check** (one fresh read-only reviewer over all 25 folds): 23 passed. R1-11 (concern retirement) and R2-8
  (index-entry ref) did not; both are the owner decisions above and were not folded. Minor issues repaired by the main
  agent: the test's `childRoutes` snippet now carries its types (it was TS7006 under `strict`); the notes now hold the
  case (e), `rg -U` and `5/5` dry runs the plan points at; the notes' red-proof and device entries now ride the
  knowledge commit. Not folded (not blocking): a device signal that the helper actually ran; `$L` set in one shell;
  making the device absence check self-failing.
- **Lint after the last fold:** `VERDICT: PASS`. The page changed in both rounds, so no earlier page-reading result
  applies.

## 2026-11-24 — Phase 1 red and green proof

`npx jest --ci __tests__/ordersTabReset.test.tsx`, Git Bash, Windows.

- **Red** (step 1's extracted helper, today's partial reset `{ index, routes }`): `Tests: 3 failed, 2 passed, 5 total`.
  - (a) `expect(mounts.share).toBe(1)` — `Expected: 1 Received: 2`.
  - (b) `expect(currentRouteName()).toBe(HOME_ROUTES.HOME)` — `Expected: "Home" Received: "ShareInviteScreen"`.
  - (e) `expect(ordersStackRouteNames()).toEqual([ORDERS_ROUTES.ORDERS])` — received `["Orders", "OrderDetailsScreen"]`.
  - (c) and (d) passed.
- **Green** (step 3, navigate then reset with the spread tab state): `Tests: 5 passed, 5 total`.
- **Acceptance blocks 1-8:** all exit 0. Block 2: 20 suites, 113 tests. Blocks 4 and 5: still 5 each, the baseline
  problems moved down one line by the new import (eslint 131, 189, 200, 293, 294; tsc 44 ×3, 200 ×2).
- **Review:** one `code-reviewer` pass, one minor finding (the doc comment said Back lands on "the previous tab"; with
  the default `backBehavior: 'firstRoute'` it lands on Home), fixed; the confirming review found nothing blocking.
  Blocks 1-8 re-run on the final tree: all exit 0.

## 2026-11-24 — Phase 2 device runs

Galaxy A16 `RFGL517Q14Y`, production, the installed `d16f46fc` debug APK (`lastUpdateTime=2026-11-24 00:00:23`; the
native diff since `d16f46fc` is empty), Metro on the working tree, app links `Enabled: www.more.com more.com`.
Signed in. Each run: force-stop, launch, `logcat -c`, the share link with a 64-hex token, wait for the accept screen's
error state (www does not serve the share API yet), exit, `logcat -c`, Orders tap, dumps checked with `rg`.

| Run | Exit | Link control `_api/ticket-shares` | Tap control `Orders/v2/page` | `_api/ticket-shares` after the tap | Back from Orders |
| --- | --- | --- | --- | --- | --- |
| 1 | hardware Back | match | match | none (rg rc=1) | Home |
| 2 | hardware Back | match | match | none | Home |
| 3 | hardware Back | match | match | none | Home |
| step 2 | "Back to homepage" | match | match | none | Home |

- **Discarded runs (proved nothing):** two first attempts at run 1 tapped Orders under a debug LogBox toast, so the
  tap control did not match and Back left the app from Home
  (→ knowledge:mistakes/tab-press-resets-confound-probes.md); a first run 3 pressed Back while the accept screen was
  still loading (its link request was already logged), redone with a longer wait; a first run 2 was stopped after the
  driver script was edited while it ran.
- **Step 3 regressions:** an order opened from the Orders list, Home reached through `morecom://home` (the tab bar is
  hidden on Order Details), then an Orders tap: the Orders list showed. Back from Orders: Home. Signed out, force-stop,
  relaunch, first Orders tap: the sign-in prompt showed. The device stays signed out.
