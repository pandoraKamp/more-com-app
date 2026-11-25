# Fix: preview-run batch 1, snackbars and preview share links (H1, H11, S14, S15, X3, I1)

> status: implemented 2026-11-25 (Phase 2 results in `docs/plans/NOTES-preview-fixes-1-snackbars-links.md`)
> scope: confirmed 2026-11-25 — "Fix batch 1 of the preview-run issues (H1, H11, S14, S15, X3, I1) on release/1.6.0"
> (owner's decisions in `docs/handoffs/2026-11-25-preview-run-fixes.md`, batch 1)

## Problem
Batch 1 of the 2026-11-25 preview device run (→ knowledge:concerns/preview-device-run-2026-11-25.md). Each row was
checked on the Samsung `RFGL517Q14Y` (API 37, 384dp) while planning; probes and screenshots are in the notes file.

| # | What is wrong, and the evidence | Cost of doing nothing |
| --- | --- | --- |
| H1 | Reported: no "Details saved. Your ticket is ready." after a save. Not reproduced: a real save showed it. The inferred cause (a Profile screen's own `<Toast>` takes the toast) is disproved: a frozen tab drops its hosts, and with Account Settings open "Link copied." still showed. | None found. |
| H11 | The holder snackbar lasts 3000 ms (`OrderDetailsToastTypes`, `src/constants/toast.ts:62`); the share snackbars and the prototype use 3200 (`CancelShareConfirm.tsx:44`, `prototype.html:1037`). | One snackbar 0.2 s shorter than its siblings. |
| S14 | On Android 13+ the system shows "Copied." and the app adds "Link copied." (`sendTickets/ShareStep.tsx:106-107`); both seen on the device. | Two confirmations for one copy. |
| S15 | Order Details snackbars sit at iOS 78 (`toast.ts:61,68`; the handoff said 84, which is the Settings, Home and Search value). The prototype puts success and error at 52 (`prototype.html:617`). | iOS snackbars 26pt lower than the design. |
| X3 | The snackbar box is a fixed 32 high with no line limit (`toasts/toastConfig.tsx:18,56`). At 360dp the real Greek "Το εισιτήριο προστέθηκε με επιτυχία στο Πορτοφόλι." loses its second line; a 66-char English one is cut even at 384dp. | Cut-off text on common 360dp phones; the share and holder strings get longer when translated (prototype Greek: 57 chars). |
| I1 | `preview.more.com/…/share/…` links never open the app: the share filter lists only `more.com` and `www.more.com` (`android/app/src/main/AndroidManifest.xml:202-211`). `pm query-activities` for a real preview link: "No activities found". | Preview share tests need the host swapped by hand. |

## Goal
- **Observables:**
  - `__tests__/shareRules.test.ts` passes 11 of 11; its two new `systemConfirmsCopy` cases fail at HEAD (red proof
    recorded in Phase 1). The jest suite without `__tests__/App.test.tsx` passes with at least 115 tests (block 2).
  - Lint, Prettier and tsc on the written files hold their HEAD counts (Acceptance blocks 3-6).
  - On the Samsung (API 37): Copy link shows the system "Copied." and no app "Link copied."; `pm query-activities`
    for a real preview share link resolves `com.more.morecom/.MainActivity`, and `am start` with it opens the share
    screen in the app; the Greek wallet snackbar at 360dp shows both lines inside its box, and a one-line snackbar
    is still 32dp (90px) tall. BEFORE: both confirmations showed; "No activities found"; the second line was cut.
- **Artifacts:** `systemConfirmsCopy(os, version)` exported from `src/helpers/ticketShareRules.ts`; two
  `preview.more.com` share lines in the main manifest.
- **Wiring:** `ShareStep.tsx` shows "Link copied." only inside `if (!systemConfirmsCopy(Platform.OS, Platform.Version))`
  (block 7); the holder `Toast.show` passes `visibilityTime: 3200` (block 8); `OrderDetailsToastTypes` has iOS 52
  twice and no 78 (blocks 9-10); the snackbar box has `minHeight: 32`, no `height: 32` and centred text (blocks 11-13);
  the manifest has both preview share lines (block 14).

## What you are approving
- **H1: no code change.** The five Profile `<Toast>` hosts stay. Batch 3's real save re-checks the snackbar.
- **H11:** the holder snackbar gets `visibilityTime: 3200`, as `CancelShareConfirm.tsx` does; others keep 3000.
- **S14:** new `systemConfirmsCopy(os, version)` (true on Android API 33+); Copy link skips "Link copied." when it is
  true. iOS and Android 12L and older keep the app snackbar.
- **S15:** iOS `topOffset` 78 → 52 for both Order Details entries (success and error), so every snackbar using them
  moves (share, holder, billing, wallet, calendar, link order). Android stays 50. iOS only, no Mac here: not
  device-checked.
- **X3 (chosen 2026-11-25):** box `height: 32` → `minHeight: 32`; `textAlign: 'center'` centres a wrapped second
  line (the box already centres one line). One-line snackbars look as today; longer text wraps to two lines.
- **I1:** two `<data>` lines (`preview.more.com`, `/share/.*` and `/../share/.*`) in the share filter, as every other
  filter there lists it. Needs a native rebuild for the device check.
- No new user-facing strings; no Transifex push.
- After the device check: the knowledge pages mark I1 and X3 fixed, `concerns.md` records `toastConfig.tsx`'s untouched
  problems, and the handoff marks batch 1 done with H1 "not reproduced, no change".

`Yours to decide:` none left. Answered 2026-11-25, "1. (a), 2. (a)":
1. **X3:** grow to two lines, as above. Declined: the prototype's one line ending in "…" with 16dp side margins, which
   at 384dp would also cut the common Greek error "Κάτι πήγε λάθος. Παρακαλούμε προσπαθήστε ξανά.".
2. **H1:** no change. Declined: removing the five Profile hosts anyway and moving `ProfileToastTypes` offsets.

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Subagent 1 — snackbars and links | `software-engineer` | `src/constants/toast.ts`, `src/components/toasts/toastConfig.tsx`, `src/screens/OrderDetails/holder/useTicketHolderForm.ts`, `src/screens/OrderDetails/sendTickets/ShareStep.tsx`, `src/helpers/ticketShareRules.ts`, `android/app/src/main/AndroidManifest.xml` | `__tests__/shareRules.test.ts`, `src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx`, `docs/design/prototype.html` | `docs/plans/briefs/preview-fixes-1-snackbars-links/phase-1/s1-snackbars-links.md` |
| Main agent | — | `__tests__/shareRules.test.ts`, `docs/knowledge/**`, `docs/plans/NOTES-preview-fixes-1-snackbars-links.md`, `docs/handoffs/2026-11-25-preview-run-fixes.md`; review fixes in Subagent 1's files, only after it has reported | `docs/design/prototype.html` | — |

NO FILE OVERLAP between subagents confirmed. Sibling plans: `PLAN-share-tickets`, `PLAN-ticket-holder-after-purchase`
and `PLAN-vending-order-link` built some of these files; their work is committed and none is in progress.

Order: contract tests red (main agent); Subagent 1 implements; gates, review and Phase 2 (main agent). One subagent:
small edits in six directories. Phase 2 needs the gate-passed code in a rebuilt APK. Only the main agent commits: the
plan files at approval; after Phase 2 `fix` (snackbars), `fix` (manifest), `docs`; never `.env` or the handoff.

## Risks and stop conditions
- **X3 changes every snackbar box.** Stop if a one-line snackbar at the default display size (450 dpi) is not 90px
  (32dp) tall, or a two-line one overlaps the status bar.
- **S15 cannot be checked here.** The offset counts from the screen top, not the safe area, so on an iPhone whose top
  inset exceeds 52pt the box's top edge sits inside the status-bar area. Not measured; the report says so.
- **I1 and App Link verification.** On Android 11 and older one failing `autoVerify` host fails the whole app.
  Preview and bare `more.com` already fail in other filters, so this adds no new failure
  (→ knowledge:concerns/web-well-known-deeplink-files.md).
- **S14 relies on the system confirmation.** Android 13+ shows one for every copy; stop if Copy link on the Samsung
  shows no "Copied." at all after the change.
- Stop if the contract tests are not red at HEAD, or a Phase 2 positive control fails (S14: the sheet closes and the
  link reads back; I1: the link's `www.more.com` form resolves the app): the run then proved nothing.
- Phase 2 makes one more link share on Kiosk Test order 5305818380; nothing outside Kiosk Test is touched. It also
  switches the app to Greek and the display to 360dp for the X3 check, and restores both.

## Proof
Main agent: the Acceptance blocks and the manifest-merge gate (Phase 1), a read-only `code-reviewer` over the diff,
fixes, one confirming review, then the device checks in Phase 2. Blocks run from the repo root in Git Bash.

### Acceptance
```sh
test "$(npx jest --ci --json __tests__/shareRules.test.ts | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.numPassedTests+'/'+r.numTotalTests")" = 11/11
```
```sh
test "$(npx jest --ci --json --testPathIgnorePatterns /node_modules/ __tests__/App.test.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.success&&r.numTotalTests>=115")" = true
```
```sh
npx eslint --max-warnings 0 src/constants/toast.ts src/screens/OrderDetails/holder/useTicketHolderForm.ts src/screens/OrderDetails/sendTickets/ShareStep.tsx src/helpers/ticketShareRules.ts __tests__/shareRules.test.ts
```
```sh
test "$(npx eslint -f compact src/components/toasts/toastConfig.tsx | rg -c ', (Error|Warning) - ')" = 4
```
```sh
test "$(npx tsc --noEmit -p . | rg -c 'src/constants/toast\.ts|toastConfig|useTicketHolderForm|ShareStep|ticketShareRules|shareRules\.test')" = 1
```
```sh
npx prettier --check --end-of-line auto src/constants/toast.ts src/components/toasts/toastConfig.tsx src/screens/OrderDetails/holder/useTicketHolderForm.ts src/screens/OrderDetails/sendTickets/ShareStep.tsx src/helpers/ticketShareRules.ts __tests__/shareRules.test.ts
```
```sh
rg -U -q "if \(!systemConfirmsCopy\(Platform\.OS, Platform\.Version\)\) \{\s*Toast\.show\(\{ \.\.\.SUCCESS_TOAST, text1: t\('Link copied\.'\) \}\);" src/screens/OrderDetails/sendTickets/ShareStep.tsx
```
```sh
rg -U -q "Details saved\. Your ticket is ready\.'\),\s*visibilityTime: 3200" src/screens/OrderDetails/holder/useTicketHolderForm.ts
```
```sh
test "$(rg -c 'ios: 52, android: 50' src/constants/toast.ts)" = 2
```
```sh
rc=0; rg -q "ios: 78" src/constants/toast.ts || rc=$?; test "$rc" -eq 1
```
```sh
rg -q "minHeight: 32," src/components/toasts/toastConfig.tsx
```
```sh
rc=0; rg -q "^\s*height: 32," src/components/toasts/toastConfig.tsx || rc=$?; test "$rc" -eq 1
```
```sh
rg -q "textAlign: 'center'" src/components/toasts/toastConfig.tsx
```
```sh
test "$(rg -c 'android:host="preview\.more\.com" android:pathPattern="/(\.\./)?share/\.\*"' android/app/src/main/AndroidManifest.xml)" = 2
```

## Left out, and references
- The five Profile `<Toast>` hosts and `ProfileToastTypes` offsets (H1 hardening, declined 2026-11-25).
- `toastConfig.tsx`'s other problems: unused `MoreIcons`, `Spacer`, `IconButton`, an inline style on the unused `info`
  renderer, an untyped `t` (TS7006). Not caused or needed by X3 (Rule C); blocks 4-5 hold the counts; Phase 2 records
  them in `concerns.md` (type errors: app team, per concerns.md "All three repo gates"; lint: no recorded owner).
- iOS device check of S15; the H11 timing on a real save (no ticket missing holder details is left; batch 3 saves).
- `__tests__/App.test.tsx`: cannot load in jest (→ knowledge:concerns/jest-untransformed-esm-native-modules.md).
- Batches 2-5 and the out-of-scope list: the handoff.
- Probes and dry runs: `docs/plans/NOTES-preview-fixes-1-snackbars-links.md`.

<!-- approver-page-end -->

## Phase 1 — Implementation
### Baseline (observed at 8377fdde)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest, share rules | block 1 | Git Bash, Windows | 9/9, so block 1 exits 1 at HEAD by construction (needs the two new cases) |
| jest, suite | block 2 | Git Bash, Windows | 20 suites, 113 tests, all pass (`App.test.tsx` excluded: cannot load, → knowledge:concerns/jest-untransformed-esm-native-modules.md). Block 2's form printed `true` with `>=113` and `false` (exit 1) with `>=115` |
| eslint, clean files | block 3 | Git Bash, Windows | exit 0 |
| eslint, `toastConfig.tsx` | block 4 | Git Bash, Windows | 4 (unused `MoreIcons`, `Spacer`, `IconButton`; inline style at `:37`) |
| tsc | block 5 | Git Bash, Windows | `tsc` exit 2, 514 errors repo-wide; 1 in these files (`toastConfig.tsx(8,32)` TS7006) |
| prettier | block 6 | Git Bash, Windows | all clean |
| manifest merge | `.\gradlew.bat app:processDebugMainManifest -x lint` in `android/` | PowerShell, Windows | BUILD SUCCESSFUL, task UP-TO-DATE |

Blocks 7-14 grade edits the work makes, so they fail at HEAD by construction. Each was dry-run on a copy of today's
file (exit 1) and on a copy with the intended edit (exit 0); block 7 also failed on a wrong edit that puts the guard
before an unguarded toast, and block 9 on a copy with only one entry changed.

1. **Contracts, red (main agent).** Add to `__tests__/shareRules.test.ts`, importing `systemConfirmsCopy` from
   `../src/helpers/ticketShareRules`, a `describe('systemConfirmsCopy')` with exactly these two cases:
   - `it('is true on Android 13 (API 33) and later')`: `('android', 33)` and `('android', 37)` are `true`.
   - `it('is false before Android 13 and on iOS')`: `('android', 32)` and `('ios', '33.0')` are `false`.
   Run block 1: expect `9/11` (both new cases fail: `systemConfirmsCopy is not a function`). Record the failing lines
   in the notes file under a dated heading. Mutations they catch: `>= 32` (case 2), `> 33` (case 1), no OS check
   (case 2). Risk-checklist area: external data shape (`Platform.Version` is a number on Android, a string on iOS).
2. **Implement (Subagent 1).** Spawn `software-engineer` with the Rule 5 preamble and its brief path; it makes the six
   edits there and runs block 1.
3. **Gates.** Blocks 1-14 and the manifest-merge gate. Then a read-only `code-reviewer` over `git diff`; fix every
   finding, re-run the gates, one confirming review.

## Phase 2 — Verification
On the Samsung, main agent. App in English unless a step says otherwise; dismiss LogBox toasts before tapping near the
bottom (→ knowledge:mistakes/tab-press-resets-confound-probes.md).

0. **Wiring.** Re-run Acceptance blocks 7-14 on the tree being installed; for example the S14 consumer grep
   `rg -U -q "if \(!systemConfirmsCopy\(Platform\.OS, Platform\.Version\)\) \{\s*Toast\.show" src/screens/OrderDetails/sendTickets/ShareStep.tsx`
   and the I1 line count (block 14). The device steps below are the behavioural proof of the same wiring.
1. **Rebuild** (the manifest changed). PowerShell in `android/`:
   `$env:ANDROID_SERIAL='RFGL517Q14Y'; .\gradlew.bat app:installDebug -x lint -PreactNativeDevServerPort=8081`, then
   `adb -s RFGL517Q14Y reverse tcp:8081 tcp:8081` and launch `com.more.morecom`.
2. **S14.** Orders → Kiosk Test order 5305818380 → Manage your order → Send tickets → Share → ticket 1 → Continue →
   Copy link. Screenshot about 1 s after the tap: the system "Copied." shows, no green "Link copied." at the top.
   Positive control: the sheet closes, and step 3 reads back the copied link.
3. **I1.** Read the copied link through the debugger (`clipboard` probe below). Then, with `MSYS_NO_PATHCONV=1`:
   `adb shell pm query-activities -a android.intent.action.VIEW -d "<link>" -c android.intent.category.BROWSABLE --brief com.more.morecom`
   prints `com.more.morecom/.MainActivity`. Then `adb shell am start -a android.intent.action.VIEW -d "<link>" -p com.more.morecom`
   prints no "unable to resolve"; a screenshot shows the app's share screen; `dumpsys window` focus is `MainActivity`.
   Positive control: the same `pm query-activities` with the token on `https://www.more.com/en/share/` resolves the app.
4. **X3.** Profile → Language → Ελληνικά. `adb shell wm density 480` (360dp), wait for the debugger target, then the
   `toast` probe below with `'Ticket successfully added to Wallet.'` (success): both lines inside the green box, below
   the status bar. `adb shell wm density reset` (450 dpi), force-stop and relaunch, probe `'Link copied.'`: the box is
   90px tall (32dp, as today). Switch back to English.
5. **H11, S15.** No device check: no ticket is missing holder details (batch 3's save times H11), and S15 is iOS-only.
   Blocks 8-10 grade them; the report says so.
6. **Knowledge and handoff.** Mark I1 fixed in the preview-device-run concern page and X3 fixed in its snackbar
   section, with this plan's date (`knowledge-replace.py`, one section at a time). Record `toastConfig.tsx`'s untouched
   problems (`## Left out`) in `concerns.md`. One `log.md` entry. No README or other user doc changes: no command,
   flag or configuration changes. In the handoff's batch table, batch 1 becomes "done", and
   H1's row notes "not reproduced, no change".

Debugger probes (a debug build attached to Metro: `curl -s localhost:8081/json/list` is not `[]`; if it is, run
`curl -X POST localhost:8081/reload`). Save as `cdp.js` in the scratchpad and run `node cdp.js <expr-file>`:
```js
const WebSocket = require('C:/Users/GeorgeMatikas/Desktop/more-com-app/node_modules/ws');
const expr = require('fs').readFileSync(process.argv[2], 'utf8');
require('http').get('http://localhost:8081/json/list', (res) => { let b = ''; res.on('data', (c) => (b += c));
  res.on('end', () => { const ws = new WebSocket(JSON.parse(b)[0].webSocketDebuggerUrl);
    ws.on('open', () => ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, returnByValue: true } })));
    ws.on('message', (m) => { const d = JSON.parse(m); if (d.id === 1) { console.log(JSON.stringify(d.result)); process.exit(0); } }); }); });
```
Modules are found by path, never by id (ids change per bundle):
`var M = globalThis.__r.getModules(); var all = M instanceof Map ? Array.from(M.values()) : Object.values(M);`
`var find = function (p) { var m = all.find(function (x) { return x && x.verboseName && x.verboseName.endsWith(p); }); return m.publicModule.exports; };`
(prefix each probe with these two lines; the planning run looked modules up the same way, by `verboseName`).
- `toast`: `find('react-native-toast-message/lib/index.js').default.show(Object.assign({}, find('src/constants/toast.ts').OrderDetailsToastTypes.success, { text1: '<English key>', visibilityTime: 6000 }))`;
  the app's `t()` translates the key.
- `clipboard`: `find('@react-native-clipboard/clipboard/dist/index.js').default.getString().then(function (s) { globalThis.__clip = s; })`,
  then evaluate `globalThis.__clip` in a second call (the app's Promise polyfill is not awaited by `Runtime.evaluate`).

Regression tests: block 1's two cases (S14). The other rows are constants and manifest lines; blocks 8-14 fail if
an edit is reverted, and Phase 2 checks the behaviour.

Commits after Phase 2 (Rule 4): the plan, notes and brief at the first status flip (`docs(plans): track
PLAN-preview-fixes-1-snackbars-links`); then `fix [snackbars]:` (`toast.ts`, `toastConfig.tsx`,
`useTicketHolderForm.ts`, `ShareStep.tsx`, `ticketShareRules.ts`, `shareRules.test.ts`); `fix [deep links]:` (the
manifest); `docs [knowledge]:` (knowledge, notes). Never `.env`; never the handoff, the owner's untracked file.

## Coverage

| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| `__tests__/shareRules.test.ts` passes 11 of 11; its two new `systemConfirmsCopy` cases fail at HEAD (red proof recorded in Phase 1). The jest suite without `__tests__/App.test.tsx` passes with at least 115 tests (block 2). | Phase 1 / main agent (step 1) and Subagent 1 | `__tests__/shareRules.test.ts`, `src/helpers/ticketShareRules.ts` |
| Lint, Prettier and tsc on the written files hold their HEAD counts (Acceptance blocks 3-6). | Phase 1 / Subagent 1 | the six owned files |
| On the Samsung (API 37): Copy link shows the system "Copied." and no app "Link copied."; `pm query-activities` for a real preview share link resolves `com.more.morecom/.MainActivity`, and `am start` with it opens the share screen in the app; the Greek wallet snackbar at 360dp shows both lines inside its box, and a one-line snackbar is still 32dp (90px) tall. BEFORE: both confirmations showed; "No activities found"; the second line was cut. | Phase 2 / main agent (steps 1-4) | `ShareStep.tsx`, `AndroidManifest.xml`, `toastConfig.tsx` |
| `systemConfirmsCopy(os, version)` exported from `src/helpers/ticketShareRules.ts`; two `preview.more.com` share lines in the main manifest. | Phase 1 / Subagent 1 | `src/helpers/ticketShareRules.ts`, `android/app/src/main/AndroidManifest.xml` |
| `ShareStep.tsx` shows "Link copied." only inside `if (!systemConfirmsCopy(Platform.OS, Platform.Version))` (block 7); the holder `Toast.show` passes `visibilityTime: 3200` (block 8); `OrderDetailsToastTypes` has iOS 52 twice and no 78 (blocks 9-10); the snackbar box has `minHeight: 32`, no `height: 32` and centred text (blocks 11-13); the manifest has both preview share lines (block 14). | Phase 1 / Subagent 1 | `ShareStep.tsx`, `useTicketHolderForm.ts`, `toast.ts`, `toastConfig.tsx`, `AndroidManifest.xml` |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- H1 host removal and `ProfileToastTypes` offsets (declined 2026-11-25).
- The snackbar's edge-to-edge width for long text and the prototype's side margins and one-line rule (declined
  2026-11-25).
- Settings, Home and Search snackbar offsets (iOS 84), and the `info` toast type (unused).
- Translating the share and holder strings (Transifex).
- Batches 2-5; X1 (Save button under the navigation bar) and H10 (carousel restart, counter) seen while planning.
