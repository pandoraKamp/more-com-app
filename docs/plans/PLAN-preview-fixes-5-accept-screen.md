# Fix: preview-run batch 5, accept screen and Orders list (I2, I3, I4, I5, R3, R4)

> status: implemented 2026-11-30 — Phase 1 and Phase 2 done (results in `docs/plans/NOTES-preview-fixes-5-accept-screen.md`)
> scope: confirmed 2026-11-30 — "Fix batch 5 of the preview-run issues (I2, I3, I4, I5, R3, R4) on release/1.6.0"
> (owner's decisions in `docs/handoffs/2026-11-25-preview-run-fixes.md`, batch 5, and
> `docs/knowledge/patterns/design-source-precedence.md`)

## Problem
Batch 5 of the preview device run (→ knowledge:concerns/preview-device-run-2026-11-25.md). Values in brackets are the
prototype's (`docs/design/prototype.html`); its sheets are read 1:1 against the app theme (→
knowledge:concerns/prototype-reading.md). Files: `src/screens/ShareInvite/`, `OrderDetails.tsx`, `OrderHeader.tsx`.

| # | What is wrong, and the evidence | Cost of doing nothing |
| --- | --- | --- |
| I2 | The accept page (`InvitePage`) has no picture and centres its content (`styles.page`, `justifyContent: 'center'`) [`.a-accept`: content from 153 under the status bar, an 84×84 tickets picture, gap 8, then the title]. | The page floats mid-screen, bare. |
| I3 | Signed in as another account (`otherAccount`) the title is "Tickets waiting for you" [the prototype picks the title by share or transfer, never by viewer; the app has no transfers]. | A share titled as a transfer. |
| I4 | Guest sign-in sheet (`SignInSheet`): `profile_3d.png` at 84, regular 16 text, gap 24 [`.dev .signin`: `login3d` 96, gap 16, extrabold 18/22 heading, gap 16]. | Unlike the design and the Send tickets guest step. |
| I5 | Both notices (`ShareInviteNotice`) show the filled `warning-sign` glyph at 48; "Almost there" (`AlmostThereSheet`) has none [`notice()` draws `warnOutline` for all three: a 40×40 outline triangle, orange 500, stroke 2]. | Unlike the design. |
| R3 | Order Details header (`OrderTitle`, `src/screens/OrderDetails/OrderDetails.tsx`): the "Shared by" text has no line limit, so a long name wraps; the row centres the count (`styles.row`) [`.a-order`: one line with "…", count bottom right, gap 8]. | A two-line pill, the count adrift. |
| R4 | Orders list (`SharedByPill`, `src/screens/Orders/OrderHeader.tsx`): pill text 14 (`caption`), 4 above it [`.lbl.sm` 12/15, gap 6]. | Unlike the design. |

## Goal
- **Observables:**
  - Block 1: `__tests__/shareInviteLayout.test.tsx` passes 3 of 3 (3 of 3 red at HEAD); the jest suite without
    `App.test.tsx` passes with at least 138 tests.
  - Block 2: the four ShareInvite, icon and test files ESLint-clean with no warning; `OrderDetails.tsx` and
    `OrderHeader.tsx` keep 0 errors and their 6 and 1 warnings; Prettier-clean where HEAD is; repo tsc ≤ 509.
  - Device, AFTER in Phase 2 against Phase 1's BEFORE (Samsung, bounds, screenshots, pixels; 1dp = 2.8125px):
    - I2: as guest, B and C, an 84dp picture starts 153dp under the status bar, the title 8dp under it.
    - I3: as C the title reads "Tickets shared with you" (BEFORE "Tickets waiting for you").
    - I4: as guest, the sign-in sheet shows the 96dp picture, a centred extrabold heading 16dp under it, Sign in 16dp
      under that.
    - I5: the owner notice, the inactive notice and "Almost there" show a 40dp outline triangle above the title.
    - R3: B's Order Details of 5305818380: the pill on one line ending in "…", its bottom level with the count's; A's
      own 3565554037 header as BEFORE.
    - R4: B's Orders-list row of 5305818380: smaller pill text, 6dp under the order number (BEFORE 4dp).
  - BEFORE: Phase 1 step 1 records each symptom on the device; block 1 is red at HEAD and every line of blocks 3-4
    exits non-zero at HEAD (Baseline).
- **Artifacts:** `__tests__/shareInviteLayout.test.tsx`; `src/components/icons/WarningOutlineIcon.tsx`.
- **Wiring:** block 3 greps each consumer (page picture, top and title, sign-in sheet, both notices' icon, Order
  Details pill and row, Orders-list pill); block 4 proves the retired forms are gone and no lint or type check is
  silenced in `src/screens/ShareInvite`, the icon, `OrderDetails.tsx`, `OrderHeader.tsx` or the test.

## What you are approving
- **I2:** the page shows `assets/images/orders_3d.png` at 84, gap 8, above the title: the prototype's `IMG.tickets3d`
  is the same picture, re-encoded (27 of 63,504 pixels differ by more than 32), and the vending link-order page shows
  it at 84 already. Content starts 153 under the status bar instead of centring; the loader sits there too. No scroll.
- **I3:** the title is always "Tickets shared with you"; "Tickets waiting for you" is no longer used.
- **I4:** the sheet shows `assets/images/login_3d.png` (batch 4's) at 96, gap 16, today's text as a centred extrabold
  18 heading with line height 22, gap 16, Sign in.
- **I5:** a new `WarningOutlineIcon` (react-native-svg, the prototype's three paths, orange 500 `#fcb041`, 40), like
  `SendTicketsIcon`; both notices use it, and "Almost there" becomes a `ShareInviteNotice` (the same title, 8, text,
  24, button layout), whose `onClose` turns optional.
- **R3:** the pill text gets one line ending in "…". On a shared order only, the header row aligns to the bottom with
  a gap of 8 (a `rowShared` style on the row in all five order states): the ticket count and a "Cancelled" badge sit
  level with the pill, while the "Pending IRIS confirmation" and "Pending payment" badges keep their own top
  alignment, as today. Every other order's header is unchanged.
- **R4:** pill text 12 with line height 15, 6 above it.
- No new text, no Transifex push. JS only (Metro serves it: no rebuild). Data: I make one email share of 3565554037
  ticket 2 to account B from account A, and you send me its link from B's inbox. Then knowledge.

`Yours to decide:` none left. Answered 2026-11-30: 1 (b), R3's bottom alignment on shared orders only (rejected: (a),
every Order Details header, as the prototype's `.a-order` does).

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Subagent 1 — accept screen and Orders list | `software-engineer` | `src/screens/ShareInvite/ShareInviteScreen.tsx`, `src/screens/ShareInvite/ShareInviteNotice.tsx`, `src/components/icons/WarningOutlineIcon.tsx` (new), `src/screens/OrderDetails/OrderDetails.tsx`, `src/screens/Orders/OrderHeader.tsx` | `__tests__/shareInviteLayout.test.tsx`, `src/components/BottomSheet.tsx`, `src/components/icons/SendTicketsIcon.tsx`, `src/screens/OrderDetails/SharedOrderContext.tsx`, `src/theme/index.ts`, `docs/design/prototype.html` | `docs/plans/briefs/preview-fixes-5-accept-screen/phase-1/s1-accept-screen.md` |
| Main agent | — | `__tests__/shareInviteLayout.test.tsx`, `docs/knowledge/**`, `docs/plans/NOTES-preview-fixes-5-accept-screen.md`, `docs/handoffs/2026-11-25-preview-run-fixes.md`; review and device-check fixes in Subagent 1's files only, after it reports | `docs/design/prototype.html` | — |

NO FILE OVERLAP between subagents confirmed. One subagent: small edits in five files (grouped, not one per issue).
`PLAN-share-tickets` (committed) owns these files too (S2 `OrderDetails.tsx`, S3 `src/screens/ShareInvite/*`); its 11
acceptance lines over them, its tsc and ESLint caps (`OrderDetails.tsx` no tsc line, `OrderHeader.tsx` at most 7,
no ESLint error in either) and its no-suppression checks stay green on the edited copy (notes, Dry runs).
Order: the main agent runs BEFORE on the device, makes the ticket-2 email share there as account A and waits for your
links; then the contract test, red (main agent); Subagent 1; blocks 1-4 and review; Phase 2 on the device (main
agent). Only the main agent commits: plan, notes, brief and planning knowledge at approval; after Phase 2 `fix [share
invite]` (five files, the test) and `docs [knowledge]`. Never `.env`, the handoff, `docs/design/`.

## Risks and stop conditions
- **Account switches** through the custom tab: BEFORE goes A → signed out → C → signed out → B; Phase 2 goes back to
  A. A sign-in from the share sheet was lost once (→ knowledge:concerns/sign-in-lost-after-custom-tab.md): then sign in
  from Profile and open the link again. Stop and ask you if an account cannot sign in.
- **Your link:** Phase 1 pauses after the new share for B's link, and the link of the share cancelled in batch 4
  (`a3571160…`, for the inactive notice). Without the second, the inactive notice is grep-only (same component).
- **Data (Kiosk Test 3565554037):** one email share of ticket 2 to B (B gets one email); no accept, cancel, purchase,
  CVV or Teller change. If the share fails: record the message, change nothing else, report.
- **R3 may not wrap** in English at the default density: then BEFORE and AFTER also run at `wm density 600`, with a
  force-stop and relaunch after each density change (→ knowledge:concerns/preview-device-run-2026-11-25.md).
- **No scroll on the accept page:** stop if "Back to homepage" ends under the navigation bar on the Samsung.
- **Shared code:** `OrderDetails.tsx` serves every order: only a shared order gets `rowShared` (answer 1 (b)). It is not
  Prettier-clean at HEAD: never format the whole file. Its `OrderDetails` component is 106 lines at HEAD (over the
  50-line rule; not refactored here) and gains two. `OrderHeader`'s pill renders on shared rows only. `BottomSheet`,
  `ShareInviteCard` do not change. `ShareInviteScreen.tsx` ends at 394 lines (cap 400).
- Stop if block 1 passes at HEAD or fails after Subagent 1. A device check needing a code change pauses Phase 2: fix in
  Subagent 1's files only, then blocks 1-4, one confirming review, Phase 2 again. Not on the device: iOS (no Mac).

## Proof
Main agent: blocks 1-4 (Git Bash, repo root; `sh -ex` names a failing line), `code-reviewer`, one confirming review.

### Acceptance
```sh
test "$(MSYS_NO_PATHCONV=1 npx jest --ci --json __tests__/shareInviteLayout.test.tsx --testPathIgnorePatterns /build/ | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.numPassedTests+'/'+r.numTotalTests")" = 3/3
test "$(MSYS_NO_PATHCONV=1 npx jest --ci --json --testPathIgnorePatterns /node_modules/ /build/ __tests__/App.test.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.success&&r.numTotalTests>=138")" = true
```
```sh
npx eslint --max-warnings 0 src/screens/ShareInvite/ShareInviteScreen.tsx src/screens/ShareInvite/ShareInviteNotice.tsx src/components/icons/WarningOutlineIcon.tsx __tests__/shareInviteLayout.test.tsx
# superseded by PLAN-holder-banner-and-shared-header-skeleton: test "$(npx eslint -f json src/screens/OrderDetails/OrderDetails.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'))[0];r.errorCount+'/'+r.warningCount")" = 0/6
test "$(npx eslint -f json src/screens/OrderDetails/OrderDetails.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'))[0];r.errorCount+'/'+r.warningCount")" = 0/0
test "$(npx eslint -f json src/screens/Orders/OrderHeader.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'))[0];r.errorCount+'/'+r.warningCount")" = 0/1
rc=0; npx tsc --noEmit -p . | rg -q '^(src/screens/(ShareInvite/|OrderDetails/OrderDetails\.tsx)|src/components/icons/WarningOutlineIcon\.tsx|__tests__/shareInviteLayout\.test\.tsx)' || rc=$?; test "$rc" -eq 1
test "$(npx tsc --noEmit -p . | rg -c '^(src|__tests__)/')" -le 509
npx prettier --check --end-of-line auto src/screens/ShareInvite/ShareInviteScreen.tsx src/screens/ShareInvite/ShareInviteNotice.tsx src/components/icons/WarningOutlineIcon.tsx src/screens/Orders/OrderHeader.tsx __tests__/shareInviteLayout.test.tsx
```
```sh
rg -q "^const ticketsImage = require\('\.\./\.\./\.\./assets/images/orders_3d\.png'\);" src/screens/ShareInvite/ShareInviteScreen.tsx
rg -q '^const PAGE_TOP = 153;' src/screens/ShareInvite/ShareInviteScreen.tsx
rg -q 'paddingTop: top \+ PAGE_TOP, paddingBottom: bottom' src/screens/ShareInvite/ShareInviteScreen.tsx
rg -U -q "<Image source=\{ticketsImage\} resizeMode=\"contain\" style=\{styles\.ticketsImage\} />\s*<Spacer spacing=\{8\} />\s*<Text style=\{styles\.title\}>\{t\('Tickets shared with you'\)\}</Text>" src/screens/ShareInvite/ShareInviteScreen.tsx
rg -U -q "page: \{\s*flex: 1,\s*alignItems: 'center',\s*paddingHorizontal: 16,\s*\},\s*ticketsImage: \{ width: 84, height: 84 \}," src/screens/ShareInvite/ShareInviteScreen.tsx
rg -q "^const signInImage = require\('\.\./\.\./\.\./assets/images/login_3d\.png'\);" src/screens/ShareInvite/ShareInviteScreen.tsx
rg -U -q '<BottomSheet ref=\{ref\} titleAlign="center" enableDynamicSizing>\s*<Image source=\{signInImage\} resizeMode="contain" style=\{styles\.signInImage\} />\s*<Spacer spacing=\{16\} />\s*<Text style=\{styles\.signInTitle\}>' src/screens/ShareInvite/ShareInviteScreen.tsx
rg -U -q "signInImage: \{ width: 96, height: 96 \},\s*signInTitle: \{\s*fontFamily: Theme\.fonts\.fontFamily\.extrabold,\s*fontSize: Theme\.fonts\.fontSize\.body1,\s*lineHeight: 22," src/screens/ShareInvite/ShareInviteScreen.tsx
rg -U -q "<ShareInviteNotice\s+ref=\{ref\}\s+title=\{t\('Almost there'\)\}" src/screens/ShareInvite/ShareInviteScreen.tsx
rg -q 'icon=\{<WarningOutlineIcon />\}' src/screens/ShareInvite/ShareInviteNotice.tsx
rg -q 'onClose\?: \(\) => void;' src/screens/ShareInvite/ShareInviteNotice.tsx
rg -q '<Svg width=\{40\} height=\{40\} viewBox="0 0 40 40" fill="none">' src/components/icons/WarningOutlineIcon.tsx
rg -q 'stroke: Theme\.colors\.orange\[500\],' src/components/icons/WarningOutlineIcon.tsx
rg -U -q "<Text style=\{\[styles\.whiteText, styles\.sharedText\]\} numberOfLines=\{1\}>\s*\{t\('Shared by \{name\}', \{ name: shared\.sharedBy \}\)\}" src/screens/OrderDetails/OrderDetails.tsx
rg -q '^  const rowStyle = useSharedOrder\(\) \? \[styles\.row, styles\.rowShared\] : styles\.row;' src/screens/OrderDetails/OrderDetails.tsx
test "$(rg -c '<View style=\{rowStyle\}>' src/screens/OrderDetails/OrderDetails.tsx)" = 5
rg -U -q "row: \{\s*flexDirection: 'row',\s*justifyContent: 'space-between',\s*alignItems: 'center',\s*\},\s*rowShared: \{ alignItems: 'flex-end', gap: 8 \}," src/screens/OrderDetails/OrderDetails.tsx
rg -U -q '<Spacer spacing=\{6\} />\s*<View style=\{styles\.sharedPill\}>' src/screens/Orders/OrderHeader.tsx
rg -U -q 'fontSize: Theme\.fonts\.fontSize\.overline,\s*lineHeight: 15,\s*flexShrink: 1,' src/screens/Orders/OrderHeader.tsx
```
```sh
rc=0; rg -q "Tickets waiting for you|profile_3d|sheetText|justifyContent: 'center'" src/screens/ShareInvite/ShareInviteScreen.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'warning-sign|MoreIcons' src/screens/ShareInvite/ShareInviteNotice.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -U -q '<Spacer spacing=\{4\} />\s*<View style=\{styles\.sharedPill\}>|fontSize\.caption,\s*flexShrink: 1,' src/screens/Orders/OrderHeader.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q '<View style=\{styles\.row\}>' src/screens/OrderDetails/OrderDetails.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -U -q '@ts-ignore|@ts-expect-error|@ts-nocheck|eslint-disable|/\*\s*eslint\s' src/screens/ShareInvite src/components/icons/WarningOutlineIcon.tsx src/screens/OrderDetails/OrderDetails.tsx src/screens/Orders/OrderHeader.tsx __tests__/shareInviteLayout.test.tsx || rc=$?; test "$rc" -eq 1
```

## Left out, and references
- Unchanged prototype values (say if you want any): `BottomSheet`'s icon-to-title gap 4 [8] and title line height
  [22] (about 40 sheets use it); the accept page's title and subtitle line heights [18, 20]; `ShareInviteCard`'s
  divider margins [6/12]; batch 4's guest step heading line height [22]. The vending link-order page keeps centring.
- H2, H9 and the handoff's out-of-scope list. Notes (prototype values, image check, data, baselines, dry runs):
  `docs/plans/NOTES-preview-fixes-5-accept-screen.md`.

<!-- approver-page-end -->

## Phase 1 — Implementation
### Baseline (observed at e0eb895e)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest, contract | block 1, line 1 | Git Bash, Windows | the file does not exist at HEAD; its text on a HEAD worktree (`build/wt-b5`): 3 of 3 red, each for its issue (notes) |
| jest, suite | block 1, line 2 | Git Bash, Windows | success, 26 suites, 135 tests (`App.test.tsx` cannot load); the 3 new cases make 138 |
| eslint | block 2, lines 1-3 | Git Bash, Windows | ShareInvite files clean; `OrderDetails.tsx` 0/6, `OrderHeader.tsx` 0/1 (`no-inline-styles` warnings) |
| tsc | block 2, lines 4-5 | Git Bash, Windows | 544 lines, 509 `src/`; none in these files but `OrderHeader.tsx` (4: lines 46, 50, 58, 74) |
| prettier | block 2, line 6 | Git Bash, Windows | clean; `OrderDetails.tsx` is not (its PENDING branch indent and one missing comma), so it is left out |
| wiring greps | blocks 3-4, 24 lines | Git Bash, Windows | each exits non-zero at HEAD and 0 on the edited worktree (the brief's edits, Prettier-clean) |

1. **BEFORE on the device (main agent).** Setup as Phase 2. App in English, account A signed in. Never press Back with
   a sheet open (X2); close by tapping outside. Screenshots under `build/preview-b5/`, bounds and pixels in the notes
   file under a dated heading.
   - **Share and links:** order 3565554037 → Manage your order → Send tickets → Share → ticket 2 only → Continue → B's
     email → Share. Record the share row (the kiosk-test-data query, read-only). Ask the owner for its link from B's
     inbox and for the link of the cancelled `a3571160…` share (email of 30 Nov, about 09:14). Wait for the answer.
   - **A's own header (answer 1 (b): must not move):** 3565554037's Order Details: bounds of the order number text
     and of the count.
   - **Owner notice (I5):** `adb shell am start -a android.intent.action.VIEW -d "<B's link>" -p com.more.morecom`:
     screenshot; bounds of the icon and the title. The cancelled link: the inactive notice, the same readings.
   - **Guest (I2, I4):** sign A out (Profile); the link again: the page's title, subtitle, card and buttons bounds
     (centred), screenshot; the sign-in sheet's picture and text bounds, screenshot.
   - **C (I2, I3, I5):** Sign in from the sheet as C: the page title text and bounds; "Almost there": title bounds,
     screenshot (no icon). Tap "Sign out" (the page returns to guest).
   - **B (I2, R4, R3):** Sign in from the sheet as B: the page, screenshot. "Back to homepage" → Orders tab → the row
     of 5305818380: bounds of the order number, the pill and its text; screenshot. Open it: the pill text bounds (one
     or two lines) and the count's; screenshot. If the pill is one line, repeat at density 600 (Risks). B stays signed
     in for Phase 2.
   A symptom that does not show at HEAD is reported as such.
2. **Contract test, red (main agent).** Write `__tests__/shareInviteLayout.test.tsx` exactly as the brief's Tests
   section. Run `npx jest --ci` on it: 3 of 3 fail (I2 no `orders_3d.png`; I4 no image in the sheet; I5 no icon).
   Risk areas: external data shape (the invite's `state` drives the title); lifecycle and wiring (each sheet's icon).
3. **Implement (Subagent 1).** Spawn `software-engineer` with the Rule 5 preamble and its brief path. Its check is the
   brief's Done-when, with one Red proof per test.
4. **Gates.** Blocks 1-4. Then a read-only `code-reviewer` over `git diff` plus the two new files; fix every finding,
   re-run the blocks, one confirming review.

## Phase 2 — Verification
On the Samsung `RFGL517Q14Y`, main agent, app in English. Setup: Metro (`npx react-native start`), `adb -s RFGL517Q14Y
reverse tcp:8081 tcp:8081`; LogBox silenced as in `PLAN-preview-fixes-3-ticket-card.md` Phase 2. Bounds: `adb exec-out
uiautomator dump /dev/tty` (`PYTHONIOENCODING=utf-8`); pixels: `adb exec-out screencap -p > build/preview-b5/<n>.png`,
then PowerShell `[System.Drawing.Bitmap]::new('<abs path>').GetPixel(x, y)`. dp in px: 6 = 16.9, 8 = 22.5, 16 = 45,
40 = 112.5, 84 = 236.25, 96 = 270, 153 = 430.3; the status bar ends at y 100 (batch 2); each check ±3px. Passwords:
from the conversation, typed on the device, never into a file. Links open with the `am start` form of Phase 1.

0. **Wiring.** Re-run blocks 3-4 on the tree Metro serves; `curl -X POST localhost:8081/reload`.
1. **R4, R3** (as B, the density of BEFORE): the Orders-list pill text shorter than BEFORE's, its top 16.9 under the
   order number's bottom (BEFORE 11.25); Order Details: the pill text one line (height of one line, ends in "…"), the
   count's bottom level with the pill's bottom.
2. **I2** (as B): the link → the picture node 236×236, top 530, left 422 (centred); the title's top 22.5 under it;
   "Back to homepage" above the navigation bar. Back to homepage.
3. **I2, I4** (sign B out in Profile; the link): the page as in step 2; the sheet's picture 270×270, left 405; 45
   from its bottom to the heading's top and from the heading's bottom to Sign in's top; heading extrabold (screenshot).
4. **I3, I5** (Sign in from the sheet as C): the title "Tickets shared with you"; the picture as in step 2; "Almost
   there": a 112.5 icon box above the title, an outline pixel within ±16 of `#fcb041`, the triangle's inside white
   (±8). Tap "Sign out".
5. **I5, R3** (Sign in from the sheet as A): the owner notice and the inactive notice as in step 4; A's 3565554037
   header: the order number text and the count at their BEFORE bounds (±3; answer 1 (b)).
6. **Docs and knowledge.** Via `knowledge-add.py`: a "Batch 5 fixed and device-checked" section on the
   preview-device-run page. Via `knowledge-replace.py`: the prototype-reading page's tickets-picture section if what
   shipped differs. One `log.md` entry. Handoff: batch 5 "done" with results. No README change.

Regression test: block 1 (`__tests__/shareInviteLayout.test.tsx`), each case with its mutations (brief, Tests). The
look is grep-pinned (blocks 3-4) and device-checked against Phase 1's BEFORE. Grep only, no device step (the report
says so): iOS; the inactive notice if the cancelled link is not available.

## Coverage

| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| Block 1: `__tests__/shareInviteLayout.test.tsx` passes 3 of 3 (3 of 3 red at HEAD); the jest suite without `App.test.tsx` passes with at least 138 tests. | Phase 1 / main agent (step 2) and Subagent 1 | the test; `ShareInviteScreen.tsx`, `ShareInviteNotice.tsx`, `WarningOutlineIcon.tsx` |
| Block 2: the four ShareInvite, icon and test files ESLint-clean with no warning; `OrderDetails.tsx` and `OrderHeader.tsx` keep 0 errors and their 6 and 1 warnings; Prettier-clean where HEAD is; repo tsc ≤ 509. | Phase 1 / Subagent 1 and main agent (test) | the five owned files, the test |
| Device, AFTER in Phase 2 against Phase 1's BEFORE (Samsung, bounds, screenshots, pixels; 1dp = 2.8125px): | Phase 1 / main agent (step 1); Phase 2 / main agent | the sub-rows below |
| I2: as guest, B and C, an 84dp picture starts 153dp under the status bar, the title 8dp under it. | Phase 1 / Subagent 1; Phase 2 steps 2-4 | `ShareInviteScreen.tsx` |
| I3: as C the title reads "Tickets shared with you" (BEFORE "Tickets waiting for you"). | Phase 1 / Subagent 1; Phase 2 step 4 | `ShareInviteScreen.tsx` |
| I4: as guest, the sign-in sheet shows the 96dp picture, a centred extrabold heading 16dp under it, Sign in 16dp under that. | Phase 1 / Subagent 1; Phase 2 step 3 | `ShareInviteScreen.tsx` |
| I5: the owner notice, the inactive notice and "Almost there" show a 40dp outline triangle above the title. | Phase 1 / Subagent 1; Phase 2 steps 4-5 | `WarningOutlineIcon.tsx`, `ShareInviteNotice.tsx`, `ShareInviteScreen.tsx` |
| R3: B's Order Details of 5305818380: the pill on one line ending in "…", its bottom level with the count's; A's own 3565554037 header as BEFORE. | Phase 1 / Subagent 1; Phase 2 steps 1, 5 | `OrderDetails.tsx` |
| R4: B's Orders-list row of 5305818380: smaller pill text, 6dp under the order number (BEFORE 4dp). | Phase 1 / Subagent 1; Phase 2 step 1 | `OrderHeader.tsx` |
| BEFORE: Phase 1 step 1 records each symptom on the device; block 1 is red at HEAD and every line of blocks 3-4 exits non-zero at HEAD (Baseline). | Phase 1 / main agent (steps 1-2) | device run; Baseline table |
| `__tests__/shareInviteLayout.test.tsx`; `src/components/icons/WarningOutlineIcon.tsx`. | Phase 1 / main agent (step 2) and Subagent 1 | the test, the icon |
| block 3 greps each consumer (page picture, top and title, sign-in sheet, both notices' icon, Order Details pill and row, Orders-list pill); block 4 proves the retired forms are gone and no lint or type check is silenced in `src/screens/ShareInvite`, the icon, `OrderDetails.tsx`, `OrderHeader.tsx` or the test. | Phase 1 / Subagent 1 and main agent (test) | the five owned files, the test |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- H2, H9, H3, R1, R2, S12, S13, X2, O2 (the handoff's out-of-scope list).
- `BottomSheet` (icon-to-title gap, title line height): about 40 sheets use it.
- `ShareInviteCard`, the vending link-order page, batch 4's guest step: not in the handoff's list.
- Accepting a share as B: B's Orders list already holds 5305818380, accepted on 2026-11-25 (notes, Test data).
- iOS spacing and the iOS status bar (no Mac).
