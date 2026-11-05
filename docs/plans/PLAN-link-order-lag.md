# Fix: LinkOrderScreen lag (full-app reset on close, animated background, two-call load)

> status: approved
> scope: confirmed 2026-11-05 — "1. OK. 2. I don't want the background to be animated. I want it to be static and the
> same as the background gradient that exists in the Figma design. 3. I will add the order thumbnail image to the get
> order details endpoint."; background "LinkOrder + its error state"; field "imageUrl, URL the same format as the
> current one in the get tickets response"; "Placeholder, drop tickets call"; reservation "Yes, same fix"

## Problem
Buttons on the vending `LinkOrderScreen` feel laggy, Confirm and closing most of all.

| Cause | Evidence |
| --- | --- |
| Closing resets the root navigator with key-less routes | `RESET_TO_HOME` (`src/screens/LinkOrder/LinkOrderScreen.tsx:20-31`). React Navigation gives key-less routes new keys (`node_modules/@react-navigation/routers/src/StackRouter.tsx:144`), so `MainNavigator`, every tab and `HomeScreen` remount on the tap. That re-runs remote config (`src/hooks/useRemoteConfig.ts:26-38`) and the favourites fetch (`src/screens/Home/HomeScreen.tsx:128-132`) |
| Same reset when leaving a reservation | `onLeaveReservation`, `src/screens/Reservation/ReservationEventDetails.tsx:68-92` |
| Full-screen Lottie in software render mode behind every button | `LinkOrderContent.tsx:35-41` and `ErrorScreen.tsx:24-30`: a 60 fps loop drawn on the CPU on the main thread (→ knowledge:concerns/software-lottie-gradient.md) |
| Screen waits for two calls before it shows | `useLinkOrder.ts:26-32` `Promise.all` on order details and tickets; tickets only supply the image |

Doing nothing: every close costs a full app-shell rebuild, and the user loses their place in every tab.

## Goal
- **Observables**
  - O1: jest over `__tests__/linking.test.js`, `__tests__/leaveToHomeState.test.ts` and
    `__tests__/mapOrderDetails.test.ts` reports `Tests: 21 passed, 21 total`. The regression test is
    `keeps the App route key so MainNavigator does not remount`.
  - O2: On the Samsung `RFGL517Q14Y`, closing the screen keeps other tabs' history. A Profile sub-screen opened before
    the link is still there after Home. Before the fix it is reset.
  - O3: Idle on the link-order error state for 10 s, `dumpsys gfxinfo` reports far fewer rendered frames than the
    recorded BEFORE run, because nothing animates. The screen matches Figma frame `7729:55682`.
  - O4: tsc total is at most 522. New files and zero-baseline files have no errors; `ReservationEventDetails.tsx` has at
    most 3 and `getOrderDetails.ts` at most 1. ESLint adds no errors or warnings.
- **Artifacts**
  - A1: `src/navigation/leaveToHomeState.ts` exports the pure `buildLeaveToHomeState`.
  - A2: `src/hooks/useLeaveToHomeTab.ts` exports `useLeaveToHomeTab`.
  - A3: `src/screens/LinkOrder/LinkOrderBackground.tsx` draws the Figma gradient with `react-native-svg`.
  - A4: `OrderDetails.imageUrl` is mapped from `imageUrl` / `ImageUrl` in `src/mappings/getOrderDetails.ts`.
- **Wiring**
  - W1: `rg -q "useLeaveToHomeTab\(" src/screens/LinkOrder/LinkOrderScreen.tsx`
  - W2: `rg -q "useLeaveToHomeTab\(" src/screens/Reservation/ReservationEventDetails.tsx`
  - W3: `rg -q "<LinkOrderBackground" src/screens/LinkOrder/LinkOrderContent.tsx`
  - W4: `rg -q "background=\{<LinkOrderBackground" src/screens/LinkOrder/LinkOrderScreen.tsx`
  - W5: `rg -q "imageUrl: order.imageUrl" src/screens/LinkOrder/useLinkOrder.ts`
- BEFORE: O1 has 10 tests at HEAD. W1-W5 exit 1. O2 and O3 BEFORE numbers are taken on the device in foundation step 1.

## What you are approving
- **Close without a rebuild.** Done, Not mine, the error Home button and "leave reservation" call `useLeaveToHomeTab`.
  It switches to the Home tab, then resets from the current state, keeping every existing route key. The closed screen
  is removed from whichever tab held it (that tab falls back to its root when nothing is left). The Home tab is set to
  `[Home]` for link orders, or to `[Home, a fresh EventDetails]` for reservations, as today. Nothing else remounts.
  The same key-preserving reset already exists in `MainNavigator.tsx` (OrdersStack on auth change).

  ```
  tap ─► useLeaveToHomeTab ─► navigate(HomeStack) ─► reset(buildLeaveToHomeState(getRootState()))
  ```
- **Static background.** The Figma frame `1` (node `7729:55683`) is two radial-gradient shapes with no blur, drawn
  inline with `react-native-svg` (`viewBox="12 0 390 844"`, `xMidYMin slice`, which is the Figma frame window). It
  replaces the Lottie on the confirm and success states. On LinkOrder's error state it comes in through a new optional
  `background` prop on the shared `ErrorScreen`; every other `ErrorScreen` caller keeps the animation.
- **One call to load.** `useLinkOrder` drops `getOrderTickets` and reads `imageUrl` from get order details. Until your
  backend field ships, the card shows the placeholder image.
- **No user-facing text changes.**
- **Needs from you:** the Samsung connected, a pending order GUID to link, and you driving one "leave reservation".

`Yours to decide:` none. All four choices were answered on 2026-11-05 (scope line).

## Ownership and order
One phase. The main agent writes the contract tests (they must fail before the fix) and takes the BEFORE device numbers.
Then S1 implements everything. Then the main agent runs the gate, the review and the AFTER device run.

| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Main agent — contracts, device, knowledge | — | `__tests__/leaveToHomeState.test.ts`, `__tests__/mapOrderDetails.test.ts`, `docs/knowledge/**` | all source | — |
| S1 — lag fixes | `software-engineer` | `src/navigation/leaveToHomeState.ts`, `src/hooks/useLeaveToHomeTab.ts`, `src/screens/LinkOrder/LinkOrderBackground.tsx`, `src/screens/LinkOrder/LinkOrderContent.tsx`, `src/screens/LinkOrder/LinkOrderScreen.tsx`, `src/screens/LinkOrder/useLinkOrder.ts`, `src/components/errorHandling/ErrorScreen.tsx`, `src/screens/Reservation/ReservationEventDetails.tsx`, `src/types/orderDetails.ts`, `src/mappings/getOrderDetails.ts` | the two test files, `src/helpers/navigationTracking.ts`, `src/navigation/MainNavigator.tsx` | `docs/plans/briefs/link-order-lag/phase-1/s1-lag-fixes.md` |

NO FILE OVERLAP between subagents confirmed. All the code fits one subagent: about 10 small edits in tightly linked
files.

## Risks and stop conditions
- **Stop** if the device shows the Home tab not focused after a close. That would mean the reset was built from stale
  state. The container reads state synchronously (`useSyncState`, `BaseNavigationContainer.tsx:98-101`), so this is
  not expected.
- **Stop** if the SVG renders visibly different from the Figma screenshot (for example, gradient banding or a wrong
  transform). Report it with both screenshots; do not switch to a raster image without asking.
- **Image:** until the backend adds `imageUrl`, the card shows the placeholder. A different field name or format means
  a one-line mapping change.
- **Measurements:** these are debug builds served by Metro. Compare BEFORE and AFTER on the same build type only.
  This plan changes no native code, so one build serves both runs.
- **Red repo gates** (tsc 522, eslint, `App.test.tsx`; see concerns.md): the gate is scoped per file, against the
  baselines below.

## Proof
Phase 2 runs the Acceptance blocks, a read-only `code-reviewer` pass, and the AFTER device run (O2, O3).

### Acceptance
```sh
node_modules/.bin/jest __tests__/linking.test.js __tests__/leaveToHomeState.test.ts __tests__/mapOrderDetails.test.ts 2>&1 | rg -q "Tests:\s+21 passed, 21 total"
```
```sh
[ "$(node_modules/.bin/tsc --noEmit -p tsconfig.json | rg -c 'error TS')" -le 522 ]
rc=0; node_modules/.bin/tsc --noEmit -p tsconfig.json | rg -q '^src/(screens/LinkOrder/|navigation/leaveToHomeState|hooks/useLeaveToHomeTab|components/errorHandling/ErrorScreen|types/orderDetails)' || rc=$?; test "$rc" -eq 1
[ "$(node_modules/.bin/tsc --noEmit -p tsconfig.json | rg -c --include-zero -F 'src/screens/Reservation/ReservationEventDetails.tsx(')" -le 3 ]
[ "$(node_modules/.bin/tsc --noEmit -p tsconfig.json | rg -c --include-zero -F 'src/mappings/getOrderDetails.ts(')" -le 1 ]
```
```sh
node_modules/.bin/eslint --max-warnings 0 src/screens/LinkOrder src/navigation/leaveToHomeState.ts src/hooks/useLeaveToHomeTab.ts src/types/orderDetails.ts src/mappings/getOrderDetails.ts __tests__/leaveToHomeState.test.ts __tests__/mapOrderDetails.test.ts
node -e "const {ESLint}=require('eslint');new ESLint().lintFiles(['src/components/errorHandling/ErrorScreen.tsx']).then(r=>process.exit(r[0].errorCount===0&&r[0].warningCount<=1?0:1))"
node -e "const {ESLint}=require('eslint');new ESLint().lintFiles(['src/screens/Reservation/ReservationEventDetails.tsx']).then(r=>process.exit(r[0].errorCount===0&&r[0].warningCount<=4?0:1))"
```
```sh
rg -q "useLeaveToHomeTab\(" src/screens/LinkOrder/LinkOrderScreen.tsx
rg -q "useLeaveToHomeTab\(" src/screens/Reservation/ReservationEventDetails.tsx
rg -q "buildLeaveToHomeState\(navigationRef.getRootState\(\)" src/hooks/useLeaveToHomeTab.ts
rg -q "<LinkOrderBackground" src/screens/LinkOrder/LinkOrderContent.tsx
rg -q "background=\{<LinkOrderBackground" src/screens/LinkOrder/LinkOrderScreen.tsx
rg -q "imageUrl: order.imageUrl" src/screens/LinkOrder/useLinkOrder.ts
rg -q "LottieView" src/components/errorHandling/ErrorScreen.tsx
rc=0; rg -q "LottieView|in_app_gradient" src/screens/LinkOrder || rc=$?; test "$rc" -eq 1
rc=0; rg -q "getOrderTickets|mapOrderTickets" src/screens/LinkOrder || rc=$?; test "$rc" -eq 1
rc=0; rg -q "CommonActions.reset" src/screens/LinkOrder src/screens/Reservation/ReservationEventDetails.tsx || rc=$?; test "$rc" -eq 1
```

## Left out, and references
- Confirm's own waits (token refresh before the POST) and the Android POST double-send
  (→ knowledge:concerns/android-post-double-send.md) are separate fixes.
- The animated gradient on LoginPrompt, NoInternet, SignIn and every other `ErrorScreen` caller stays.
- Backend `imageUrl` work is yours. Evidence for the reset cause: → knowledge:concerns/root-reset-remounts-tabs.md.

<!-- approver-page-end -->

## Phase 1 — Implementation

### Baseline (observed at 2be5e008)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| tsc, whole repo | `node_modules/.bin/tsc --noEmit -p tsconfig.json` | main checkout, Git Bash | exit 2, 522 `error TS` lines |
| tsc, touched files | same, per file | same | `ReservationEventDetails.tsx` 3 (`:103`, `:130`, `:137`), `getOrderDetails.ts` 1 (`:28`, missing `hasPendingServiceFeePayment`); the LinkOrder files, `ErrorScreen.tsx` and `orderDetails.ts` 0 |
| eslint, touched files | ESLint API per file | same | `ErrorScreen.tsx` 0 errors and 1 warning; `ReservationEventDetails.tsx` 0 and 4; the rest 0 and 0 |
| jest | `jest __tests__/linking.test.js` | same | 10 passed |
| criteria dry runs | count criteria vs fixtures | same | Reservation `<=3`: HEAD 0, a fourth-error fixture 1. Mapping `<=1`: HEAD 0. ErrorScreen `<=1` warning 0, `<=0` 1. The jest count pattern was proven in PLAN-vending-order-link |
| whole-repo jest | `yarn test` | — | red at HEAD (`App.test.tsx`, see concerns.md). Excluded: the gate selects three test files and asserts the count |

### Foundation (main agent, before spawning)
1. BEFORE device run. Connect the Samsung and build the debug app. `yarn android` fails on this machine; from
   PowerShell run `$env:ANDROID_SERIAL='RFGL517Q14Y'; Set-Location android; .\gradlew.bat app:installDebug -x lint -PreactNativeDevServerPort=8081`.
   Then start Metro (`yarn start`) and run `adb -s RFGL517Q14Y reverse tcp:8081 tcp:8081`. Then:
   - (a) Open `morecom://link-order/00000000-0000-0000-0000-000000000000` with
     `adb -s RFGL517Q14Y shell am start -W -a android.intent.action.VIEW -d <url> com.more.morecom`. The error state
     shows.
   - (b) Run `adb -s RFGL517Q14Y shell "dumpsys gfxinfo com.more.morecom reset >/dev/null; sleep 10; dumpsys gfxinfo com.more.morecom"`
     and keep the `Total frames rendered`, `Janky frames` and `Slow UI thread` lines.
   - (c) Open Profile → My profile, re-open the link, tap Home (find its bounds with `uiautomator dump`), then open the
     Profile tab. Record whether My profile is still shown; before the fix it is not.
   - (d) Run `logcat -c` before the Home tap and `logcat -d | rg "Choreographer.*Skipped"` after it, and keep the counts.

   Write all numbers into `docs/plans/NOTES-link-order-lag.md`.
2. Write `__tests__/leaveToHomeState.test.ts` (8 tests) and `__tests__/mapOrderDetails.test.ts` (3 tests), with the
   names and fixtures in S1's brief, `## Tests`. Run both at HEAD and record the result. The `leaveToHomeState` suite
   fails to load because the module does not exist yet, and the 3 mapping tests fail because `imageUrl` is not mapped.

### Worker
S1 makes every production change: `docs/plans/briefs/link-order-lag/phase-1/s1-lag-fixes.md`.

## Phase 2 — Verification
1. Run every Acceptance block, including the Wiring legs W1-W5 and the four retired-form checks. All must exit 0. The
   regression test `keeps the App route key so MainNavigator does not remount` (`__tests__/leaveToHomeState.test.ts`)
   fails before the fix and passes after it. Prove this by mutation once: drop the App key in the builder, watch the
   test go red, and restore it.
2. Spawn a read-only `code-reviewer`. Focus: key preservation, which tab ends up focused, ErrorScreen's other callers,
   SVG fidelity, the 50-line function cap. Fix every finding, re-run step 1, and run one confirming review.
3. AFTER device run: Metro reload, no rebuild. Repeat foundation steps 1a-d. O2: My profile survives. O3: frames
   rendered drop far below BEFORE. Screenshot the error state and, with your GUID, the confirm, Confirm → success and
   Done states. Compare against the Figma frames `7729:55682` (confirm) and `7729:56461` (success).
4. You drive one "leave reservation" (event → buy → tap the event name → leave). It must land on the event page in the
   Home tab, with the Search tab's history kept.
5. Knowledge:
   - Move the fix into a `patterns.md` decision ("leave a screen for Home with `useLeaveToHomeTab`") and remove the
     `root-reset-remounts-tabs` concern.
   - Add the BEFORE/AFTER numbers to `software-lottie-gradient` and lower the list there to the screens still animated.
   - Add one `log.md` line.
6. Commits on the current branch, grouped at the end: navigation helper + reservation; LinkOrder background, image and
   ErrorScreen prop; tests; knowledge + notes.

## Out of scope
- Replacing the animated gradient on the other screens, Confirm's token-refresh wait, and the Android POST double-send.
- Mapping `imageUrl` anywhere except the LinkOrder card (OrderDetailsScreen keeps using ticket images).
