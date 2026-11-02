# Fix: deep links dropped on a signed-in Android cold start

> status: approved 2026-11-02 — timeout left at the proposed 2 s
> scope: confirmed 2026-11-02 — "Longer wait (Recommended)": wait up to ~2 s for the launch URL and remove the re-send from `subscribe`

## Problem
A signed-in user who opens any deep link while the app is closed lands on Home. For vending, that means a customer who
scans the QR code with the app closed has to scan again. Measured on the Samsung SM-A165F (Android 16) on 2026-11-02 with
temporary timing logs, since reverted (→ knowledge:concerns/signed-in-cold-start-drops-deep-links.md).

| Cause | Evidence |
| --- | --- |
| React Navigation gives up on the launch URL after 150 ms | Its default `getInitialURL` races `Linking.getInitialURL()` against `setTimeout(resolve, 150)` (`node_modules/@react-navigation/native/src/useLinking.native.tsx:29-37`). `src/navigation/linking.js` does not supply its own. Measured: the launch URL resolved 284 ms after the container mounted, and `getStateFromPath` was never called. |
| The app's backup re-send drops the link silently | `linking.subscribe` re-sends `Linking.getInitialURL()` to the listener (`src/navigation/linking.js:733-738`). It runs while `NavigationContainer` still shows its fallback; measured `navigationRef.isReady()` was `false`, so the listener found no navigator and returned (`useLinking.native.tsx:172-173`). |
| Scope | Every deep link: reproduced with `morecom://link-order/{guid}` and `morecom://venues/gagarin-205`. A guest cold start and every warm open worked. |
| Cost of doing nothing | Signed-in users opening any link with the app closed (vending QR codes, shared event links, notification links) land on Home |

## Goal
- **Observables**
  - O1: `node_modules/.bin/jest __tests__/linking.test.js` reports `Tests: 10 passed, 10 total`.
  - O2: On the Samsung, signed in: after `am force-stop`, `am start -a VIEW -d "morecom://link-order/<guid>"` opens
    `LinkOrderScreen`, and `morecom://venues/gagarin-205` opens the venue page. Warm opens still work.
  - O3: tsc shows no errors in `src/navigation/linking.js` or the new module and no more than 522 in total; eslint
    `--max-warnings 0` passes on both files and the test file.
- **Artifacts**
  - A1: `src/navigation/initialUrl.ts` exports `INITIAL_URL_TIMEOUT_MS` (2000) and `getInitialURLWithTimeout`.
- **Wiring**
  - W1: `rg -q "getInitialURL: \(\) => getInitialURLWithTimeout\(\)" src/navigation/linking.js`
  - W2: `rg -q "getInitialURL\(\)\.then" src/navigation/linking.js` exits 1 (the re-send is gone; the only
    `Linking.getInitialURL()` call lives in `initialUrl.ts`).
- BEFORE: at HEAD, W1 exits 1 and W2's grep exits 0. After the contract step, O1 reports 3 failed and 7 passed.

## What you are approving
- **Wait for the launch link for up to 2 s** instead of 150 ms. Normal starts aren't slower: the measured URL arrived
  at 284 ms, and the container opens as soon as it does. Only if Android's `getInitialURL` hangs (the React Native bug
  facebook/react-native#25675 that the 150 ms guard exists for) does startup wait the full 2 s, once.
- **Remove the backup re-send** from `linking.subscribe`. With the longer wait, React Navigation applies the launch link
  itself. This also stops a duplicate navigation on fast starts, and stops the launch link being re-applied if the
  container ever remounts. Live `url` events (links opened while the app runs) keep working through the same
  `Linking.addEventListener`.
- **Both platforms:** the setting applies to iOS too, where `getInitialURL` is fast. No native change.
- No user-facing strings.

`Yours to decide:` the timeout. 2 s is the proposal. 1 s halves the worst-case hang but gives slow phones less
room (284 ms measured on a mid-range phone, debug build). It changes one constant in `initialUrl.ts`.

```mermaid
sequenceDiagram
    participant OS as Android
    participant NC as NavigationContainer
    participant L as linking.getInitialURL
    participant S as getStateFromPath
    OS->>NC: cold start with link intent
    NC->>L: getInitialURL()
    Note over L: today: gives up at 150 ms
    L-->>NC: URL at ~284 ms (fix: waits up to 2 s)
    NC->>S: path from URL
    S-->>NC: linked screen state
    NC->>OS: first screen is the linked screen
```

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| None — main agent owns every file | — | `src/navigation/initialUrl.ts`, `src/navigation/linking.js`, `__tests__/linking.test.js` | `node_modules/@react-navigation/native/src/useLinking.native.tsx` | — |

One phase. The change is two tightly coupled edits in one directory plus their tests, so it doesn't earn a subagent. The
contract tests are written and run red first, before any implementation.

## Risks and stop conditions
- **A hang on some Android versions.** If `Linking.getInitialURL()` never resolves, startup waits 2 s, then continues
  with no link. **Stop** if the device test shows a visible 2 s delay on a plain launch with no link.
- **Release builds are untested.** The bug and the fix are measured on a Metro debug build only. Phase 2 checks a plain
  launch and a linked cold start; a release build check is listed under Left out.
- **Push notification links on Android** arrive through `getInitialURL` too (`RootNavigation.tsx:49-50`). They benefit
  from the fix. **Stop** if a notification-tap cold start regresses.
- **First run before onboarding** still loses the link (onboarding is the first screen). Unchanged, out of scope.
- **Repo gates red at HEAD:** tsc 522 errors elsewhere, so the gate is scoped per file, as in PLAN-vending-order-link.
- **Not ours:** `android/settings.gradle` and `yarn.lock` are uncommitted edits already in the tree. Never stage them.

## Proof
Phase 2 runs the Acceptance blocks, a read-only `code-reviewer` pass, and the device test for O2.

### Acceptance
```sh
node_modules/.bin/jest __tests__/linking.test.js 2>&1 | rg -q "Tests:\s+10 passed, 10 total"
```
```sh
[ "$(node_modules/.bin/tsc --noEmit -p tsconfig.json | rg -c 'error TS')" -le 522 ]
rc=0; node_modules/.bin/tsc --noEmit -p tsconfig.json | rg -q '^src/navigation/(initialUrl\.ts|linking\.js)' || rc=$?; test "$rc" -eq 1
```
```sh
node_modules/.bin/eslint --max-warnings 0 src/navigation/initialUrl.ts src/navigation/linking.js __tests__/linking.test.js
```
```sh
rg -q "getInitialURL: \(\) => getInitialURLWithTimeout\(\)" src/navigation/linking.js
rc=0; rg -q "getInitialURL\(\)\.then" src/navigation/linking.js || rc=$?; test "$rc" -eq 1
rg -q "export const INITIAL_URL_TIMEOUT_MS = 2000" src/navigation/initialUrl.ts
```

## Left out, and references
- A release-build check, which needs a signed release build on the device.
- Keeping the link through onboarding on a first run.
- Upgrading React Navigation. v7 changes linking internals; that is a separate migration.
- Root-cause notes: → knowledge:concerns/signed-in-cold-start-drops-deep-links.md.

<!-- approver-page-end -->

## Phase 1 — Implementation

### Baseline (observed at 19a24e1f)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest, contract file | `node_modules/.bin/jest __tests__/linking.test.js` | main checkout, Windows Git Bash | `Tests: 6 passed, 6 total` |
| tsc, whole repo | `node_modules/.bin/tsc --noEmit -p tsconfig.json` | same | 522 `error TS` lines, none in `src/navigation/linking.js` |
| eslint, touched files | `node_modules/.bin/eslint --max-warnings 0 src/navigation/linking.js __tests__/linking.test.js` | same | exit 0 |
| jest, whole repo | `yarn test` | — | red at HEAD (`__tests__/App.test.tsx`, netinfo mock, see concerns.md). Excluded: the gate runs only `__tests__/linking.test.js` |

### Step 1 — contract tests (red first)
Add a second `describe('linking launch URL', …)` block to `__tests__/linking.test.js`. Use `jest.useFakeTimers()` and
override `Linking.getInitialURL` (the preset's `jest.fn`, `node_modules/react-native/jest/mocks/Linking.js`) with
`mockImplementation` per test. Restore real timers after each test. Four tests, binding names:
1. `waits past 150 ms for a slow launch URL`: `getInitialURL` resolves `morecom://link-order/<GUID>` after 300 ms; advance
   300 ms; `linking.getInitialURL()` resolves that URL. Red at HEAD (`linking.getInitialURL` is undefined). A 150 ms race
   fails it.
2. `gives up after INITIAL_URL_TIMEOUT_MS when the launch URL never arrives`: `getInitialURL` never resolves; advance
   2000 ms; the promise resolves `undefined`. Red at HEAD. An implementation with no timeout hangs and fails it.
3. `subscribe does not re-send the launch URL`: `getInitialURL` resolves a URL; call `linking.subscribe(listener)`;
   flush promises; `listener` is not called. Red at HEAD.
4. `subscribe forwards url events`: take the callback passed to `Linking.addEventListener('url', …)`, call it with
   `{ url }`, expect `listener` called with that URL, and the returned unsubscribe calls `remove`. Green at HEAD; it
   guards the removal from taking live links with it.

Run the file and record `3 failed, 7 passed` before Step 2.

### Step 2 — implementation
1. New `src/navigation/initialUrl.ts`:
   - `export const INITIAL_URL_TIMEOUT_MS = 2000;`
   - `export const getInitialURLWithTimeout = (timeoutMs = INITIAL_URL_TIMEOUT_MS): Promise<string | null | undefined>`
     races `Linking.getInitialURL()` against a timer resolving `undefined` after `timeoutMs`, and clears the timer once
     the URL arrives. A rejected `getInitialURL` resolves `undefined` (a failed lookup must not block startup).
   - One comment naming why: React Navigation's 150 ms default drops slow launch URLs, with a pointer to
     concerns.md.
2. `src/navigation/linking.js`:
   - Require the module next to the `linkOrderDeepLink` require.
   - Add `getInitialURL: () => getInitialURLWithTimeout(),` after `prefixes`.
   - Delete the `// Also check for initial URL on app launch` block (lines 733-738). Keep the `url` listener and the
     unsubscribe.
   - Net size change about −4 lines; the file stays over the 400-line cap, as already recorded in concerns.md.

## Phase 2 — Verification
1. Run every Acceptance block; all exit 0.
2. Spawn a read-only `code-reviewer` on the diff. Focus: timer cleanup, a rejected `getInitialURL`, live `url` events
   still delivered, iOS universal links on cold start (same code path), and notification cold starts. Fix every finding,
   re-run step 1, and run a final review round.
3. Device test (O2) on the Samsung `RFGL517Q14Y`, signed in, against Metro:
   - `am force-stop` then the `morecom://link-order/<guid>` link → `LinkOrderScreen` (screenshot).
   - `am force-stop` then `morecom://venues/gagarin-205` → the venue page.
   - `am force-stop` then a plain launcher start → Home with no visible delay.
   - With the app running, open a link-order link → the screen opens (live `url` path).
4. Knowledge: mark the concern resolved in place with `knowledge-replace.py` (status=superseded, naming the fix) and
   add one `log.md` entry.
5. Commits on `release/1.5`: the fix with its tests; then knowledge. Never stage `android/settings.gradle` or `yarn.lock`.

The regression tests are Step 1's tests 1–3: each fails at HEAD and passes after the fix.

## Out of scope
- Deferred deep links (app not installed) and links during first-run onboarding.
- The React Navigation v7 upgrade.
- Changing `CampaignAttribution.ts`'s own `Linking.getInitialURL()` use (`src/utils/CampaignAttribution.ts:217`), which
  only records attribution and does not navigate.
