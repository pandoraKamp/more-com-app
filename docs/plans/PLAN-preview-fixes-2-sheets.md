# Fix: preview-run batch 2, sheet behaviour (X1, S1, S2, S3, H2)

> status: implemented 2026-11-26 (H2 moved out; Phase 2 results in `docs/plans/NOTES-preview-fixes-2-sheets.md`)
> scope: confirmed 2026-11-25 — "Fix batch 2 of the preview-run issues (X1, S1, S2, S3, H2) on release/1.6.0"
> (owner's decisions in `docs/handoffs/2026-11-25-preview-run-fixes.md`, batch 2)

## Problem
Batch 2 of the preview device run (→ knowledge:concerns/preview-device-run-2026-11-25.md). Samsung `RFGL517Q14Y`:
384×832dp, navigation bar 48dp (y 2205-2340px), status bar 35.6dp. HEAD repros run in Phase 1 (more.com was down).

| # | What is wrong, and the evidence | Cost of doing nothing |
| --- | --- | --- |
| X1 | The last control of the holder sheet, every Send tickets step, the cancel confirm and the share-invite sheets sits under the navigation bar. The app draws edge to edge (`MainActivity.kt:28`; inset 48 in the app), but sheets end with a fixed Android padding of 32 (`BottomSheet.tsx:155`, each Manage-sheet child's spacer) or 16 (holder footer, `TicketHolderSheet.tsx:248`). | Buttons drawn under Back and Home on every 3-button Android phone. |
| S1 | A share link opened while Send tickets is open leaves the sheet over the share-invite screen; only a JS reload clears it. Gorhom draws sheets at the app root (`App.tsx:87`); nothing closes Order Details' sheets when the screen loses focus. | A stuck sheet over the screen the link opened. |
| S2 | Step 3: when the keyboard opens the sheet jumps to the top, its title under the status bar, and stays there after the keyboard closes. The Manage sheet that hosts Send tickets (`MoreInfoSection.tsx:195-210`) keeps gorhom's defaults: it rises by the keyboard height to position 0 with no top inset, and blur behaviour `none` never brings it back. | Title hidden; the sheet looks broken until closed. |
| S3 | Step 3: the first tap on Share with the keyboard open only closes the keyboard. The Manage sheet's scroll view has no `keyboardShouldPersistTaps`, so React Native's ScrollView takes the first touch (`ScrollView.js:1477-1508`). | Two taps to share. |
| H2 | The holder sheet is a fixed `screenHeight - 64` (`TicketHolderSheet.tsx:178`); the prototype's holder form fits its content (`prototype.html:1371`, app sheets capped at `calc(100% - 72px)`). | A mostly empty full-height sheet. |

Handoff seams corrected: S2 and S3 live in `MoreInfoSection.tsx`; the holder sheet closes in `TicketHolderSheet.tsx`.

## Goal
- **Observables:**
  - `__tests__/dismissOnBlur.test.tsx` passes 4 of 4 and fails at HEAD (no hook module); the jest suite without
    `__tests__/App.test.tsx` passes with at least 119 tests (blocks 1-2).
  - Lint, Prettier and tsc on the written files hold their HEAD counts (blocks 3-6).
  - Device (uiautomator bounds, screenshots), AFTER in Phase 2; BEFORE: at HEAD, Phase 1 step 1 shows each symptom:
    - X1: every checked sheet's last control ends 32dp above the bar (y ≤ 2115px), the holder's Save 16dp
      (y ≤ 2160px); the Reservation leave prompt and the Profile sign-out sheet clip nothing.
    - H2, if the trial keeps it: the holder sheet's top is below the 64dp gap (y > 180px) when its fields fit; its
      lowest field ends no lower against the keyboard than BEFORE.
    - S2, S3: keyboard up, the step 3 title is below the status bar (y ≥ 100px) and one tap on Share with "abc"
      shows "Enter a valid email address."; keyboard closed, the sheet's top is back where it was.
    - S1: a share link opened over step 3 shows the invite screen with no Send tickets sheet, and "Manage your order"
      opens again on the same Order Details; a cancelled sign-in from Send tickets leaves the sheet open on its step;
      a PDF download still closes the Manage sheet, and after one cut short by a backdrop tap the sheet opens again.
- **Artifacts:** `src/screens/OrderDetails/hooks/useDismissOnBlur.ts`; `useSheetBottomInset` exported from
  `src/components/BottomSheet.tsx`.
- **Wiring:** blocks 7-15 grep each consumer: the Manage sheet (hook, insets, keyboard props, open guard), the holder
  sheet, `BottomSheet` (both branches, scroll cap, flattened styles), the caps, the hook calls, the product sheet.

## What you are approving
- **X1:** new `useSheetBottomInset()` (`BottomSheet.tsx`) returns the Android bottom inset (48 here; 0 on iOS). The
  shared `BottomSheet` (about 40 screens), the Manage sheet, the holder footer and, beyond the handoff, Reservation's
  product sheet add it under their last control, so today's spacing (32; footer 16) now sits above the bar.
- **X1, caps:** Send tickets, Share ticket(s) PDF and Release seat cap their height at 90% of the screen and take the
  inset off that cap, or it would be clipped. `BottomSheet` scrolls once content passes its own cap, not the screen.
- **S1:** new `useDismissOnBlur(ref, isOpen)` dismisses an open sheet when its screen loses focus: the Manage sheet
  (every Order Details menu sheet, owner and recipient) and the holder sheet. Closed sheets are left alone (gorhom
  cannot reopen a sheet dismissed unopened); nothing reopens on return. The Manage sheet now tracks whether it is open,
  so a save or copy finishing after it closed cannot jam it; the `isSwitchingDrawer` flag goes (your answer 2).
- **S2:** the Manage sheet gets `topInset` (status bar height) and `keyboardBlurBehavior="restore"`: never under the
  status bar, and back down when the keyboard closes. Copy link stays under an open keyboard, as today.
- **S3:** its scroll view gets `keyboardShouldPersistTaps="handled"`: buttons work on the first tap with the keyboard
  up; a tap on empty space still closes it.
- **H2: moved out (trial, 2026-11-26).** Sized to its content, the holder sheet's focused Email field ended 649px
  lower, under the keyboard (−228 → +421 against the keyboard top), so per your answer 1 the sizing change moved to
  the deferred keyboard work and the sheet keeps its fixed height. The holder sheet still gets X1's footer inset and
  S1's dismiss on blur. Numbers: `## Amendments`.
- No new strings; iOS paddings unchanged; JavaScript only; Prettier formats `BottomSheet.tsx`, `MoreInfoSection.tsx`.
- Phase 1 buys 4 Kiosk Test tickets as account A (your CVV), saving no holder details. Afterwards knowledge marks X1,
  S1-S3 and the late-close trap fixed and adds the gorhom traps, the inset rule, two concerns; handoff: batch 2 done.

`Yours to decide:` none left. Answered 2026-11-26: 1 (a) H2 trial first; 2 guard the Manage sheet; 3 repairs accepted.
Settled: today's padding plus the inset (not `Math.max(32, inset + 16)`); the feedback sheet keeps its blur behaviour.

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Subagent 1 — sheets | `software-engineer` | `src/components/BottomSheet.tsx`, `src/screens/OrderDetails/MoreInfoSection.tsx`, `src/screens/OrderDetails/holder/TicketHolderSheet.tsx`, `src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx`, `src/screens/OrderDetails/ExportTickets.tsx`, `src/screens/OrderDetails/ReleaseSeat.tsx`, `src/screens/Reservation/ReservationProductSheet.tsx`, `src/screens/OrderDetails/hooks/useDismissOnBlur.ts` | `__tests__/dismissOnBlur.test.tsx`, `src/screens/OrderDetails/sendTickets/ShareStep.tsx`, `src/screens/OrderDetails/holder/HolderSheetProvider.tsx`, gorhom sources | `docs/plans/briefs/preview-fixes-2-sheets/phase-1/s1-sheets.md` |
| Main agent | — | `__tests__/dismissOnBlur.test.tsx`, `docs/knowledge/**`, `docs/plans/NOTES-preview-fixes-2-sheets.md`, `docs/handoffs/2026-11-25-preview-run-fixes.md`; the H2 trial's temporary edit of `TicketHolderSheet.tsx` in Phase 1 step 1, undone before step 2; review and device-check fixes in Subagent 1's eight files only, after it has reported | `docs/design/prototype.html` | — |

NO FILE OVERLAP between subagents confirmed. Siblings that wrote these files (share tickets, ticket holder) are
committed; batch 3 edits `TicketHolderSheet.tsx` and batch 4 `SendTicketsFlow.tsx` after this (handoff).

Order: BEFORE on the device; contract test red (main agent); Subagent 1 (small edits in six directories around one
hook); gates and review; Phase 2. Only the main agent commits: the plan files at approval, then after Phase 2
`fix [sheets]` (eight files, the test) and `docs [knowledge]` (with the notes). Never `.env`, handoff, `docs/design/`.

## Risks and stop conditions
- **S1 timing.** When a link switches tabs, the Orders tab freezes, which clears the sheet's ref. The dismiss works
  because the blur runs first: react-native-screens freezes one `setTimeout(0)` after the commit that blurs (notes).
  Stop if the S1 repro still leaves the sheet; closing sheets before a link navigates is a different design.
- **A closed sheet must stay openable.** Stop if "Manage your order" does not open after a return from another tab.
- **X1 touches about 40 sheets.** Content grows by 48dp on 3-button phones (less with gesture navigation). Stop if the
  Reservation leave prompt or the Profile sign-out sheet clips a control or reaches under the status bar.
- **H2 and the Android keyboard.** Dynamic sizing turns the keyboard wrapper's padding into sheet height, so the lowest
  field may end lower; the trial decides before the worker starts, and Phase 2 still stops if it does, or text misses.
- **iOS not checked** (no Mac): S1-S3 and H2 apply on iOS too; its paddings do not change. The report says so.
- **Data (Kiosk Test only).** 4 tickets, no holder saved; a second reservation, released at its leave prompt; one Copy
  link on order 5305818380; a sign-out and sign-in (you type A's password). A re-run after a device fix repeats both.
- Stop if more.com still times out, if the contract test is not red at HEAD, or if a positive control fails.

## Proof
Main agent: blocks 1-15 (Git Bash, repo root), a read-only `code-reviewer`, fixes, one confirming review, Phase 2.

### Acceptance
```sh
test "$(npx jest --ci --json __tests__/dismissOnBlur.test.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.numPassedTests+'/'+r.numTotalTests")" = 4/4
```
```sh
test "$(npx jest --ci --json --testPathIgnorePatterns /node_modules/ __tests__/App.test.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.success&&r.numTotalTests>=119")" = true
```
```sh
npx eslint --max-warnings 0 src/components/BottomSheet.tsx src/screens/OrderDetails/holder/TicketHolderSheet.tsx src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx src/screens/OrderDetails/ExportTickets.tsx src/screens/OrderDetails/hooks/useDismissOnBlur.ts __tests__/dismissOnBlur.test.tsx
```
```sh
test "$(npx eslint -f compact src/screens/OrderDetails/MoreInfoSection.tsx src/screens/OrderDetails/ReleaseSeat.tsx src/screens/Reservation/ReservationProductSheet.tsx | rg -c ', (Error|Warning) - ')" = 12
```
```sh
test "$(npx tsc --noEmit -p . | rg -c 'src/components/BottomSheet\.tsx|MoreInfoSection|TicketHolderSheet|SendTicketsFlow|ExportTickets|ReleaseSeat\.tsx|ReservationProductSheet|useDismissOnBlur|dismissOnBlur')" = 3
```
```sh
npx prettier --check --end-of-line auto src/components/BottomSheet.tsx src/screens/OrderDetails/MoreInfoSection.tsx src/screens/OrderDetails/holder/TicketHolderSheet.tsx src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx src/screens/OrderDetails/ExportTickets.tsx src/screens/OrderDetails/ReleaseSeat.tsx src/screens/Reservation/ReservationProductSheet.tsx src/screens/OrderDetails/hooks/useDismissOnBlur.ts __tests__/dismissOnBlur.test.tsx
```
```sh
test "$(rg -c 'useDismissOnBlur\(actionSheetRef, currentSelected !== null\)|topInset=\{top\}|keyboardBlurBehavior="restore"|keyboardShouldPersistTaps="handled"|\{ paddingBottom: bottomInset \}\]|if \(isPresentedRef\.current\) actionSheetRef\.current\?\.dismiss\(\);|isPresentedRef\.current = (true|false);|isSwitchingDrawer' src/screens/OrderDetails/MoreInfoSection.tsx)" = 8
```
```sh
test "$(rg -c 'useDismissOnBlur\(modalRef, true\)|maxDynamicContentSize=\{screenHeight - SHEET_TOP_GAP\}|paddingBottom: FOOTER_BOTTOM_PADDING \+ bottomInset' src/screens/OrderDetails/holder/TicketHolderSheet.tsx)" = 3
```
```sh
rc=0; rg -q 'snapPoints|enableDynamicSizing=\{false\}|contentContainerStyle=' src/screens/OrderDetails/holder/TicketHolderSheet.tsx || rc=$?; test "$rc" -eq 1
```
```sh
test "$(rg -c "return Platform\.OS === 'android' \? bottom : 0;|setScrollEnabled\(h > maxHeight\)|\bbottomPadding\b" src/components/BottomSheet.tsx)" = 5
```
```sh
rc=0; rg -q "h > screenHeight|paddingBottom: Platform\.OS === 'ios' \? 48 : 32" src/components/BottomSheet.tsx || rc=$?; test "$rc" -eq 1
```
```sh
test "$(rg -l 'screenHeight \* 0\.9 - 24 - bottomInset;' src/screens/OrderDetails | wc -l)" -eq 3
```
```sh
test "$(rg -l 'const bottomInset = useSheetBottomInset\(\);' src | wc -l)" -eq 7
```
```sh
rg -q '<BottomSheetView style=\{\{ paddingBottom: bottomInset \}\}>' src/screens/Reservation/ReservationProductSheet.tsx
```
```sh
test "$(rg -c 'StyleSheet\.flatten\(\[' src/components/BottomSheet.tsx)" = 2
```

## Left out, and references
- Unchanged: `AppFeedbackSheet.tsx`, `CancelTickets.tsx` (row off, `ManageOrder.tsx:130`), `OnboardingScreen.tsx`.
- The Manage sheet's `h > screenHeight` scroll threshold (tall uncapped content keeps its padding clipped, as today)
  and `MoreOptionsSection`'s size (107 lines, over the cap before this change): recorded in `concerns.md`.
- X2 (Back on a sheet), keyboard avoidance for low holder fields (deferred 2026-11-23), iOS footer spacing.
- Probes, device facts, baselines and dry runs: `docs/plans/NOTES-preview-fixes-2-sheets.md`.

<!-- approver-page-end -->

## Amendments

- **2026-11-26, H2 moved out (Phase 1 step 1 trial, owner's answer 1 (a)).** HEAD: Email field bottom 1104, keyboard
  top 1332 (IME frame; `visibleTopInsets=1232`), −228. Trial (`enableDynamicSizing`, `maxDynamicContentSize`): sheet
  top 1133 closed, 829 focused; Email field bottom 1753, +421: 649px lower, under the keyboard. `input text zz` landed.
  Notes: `## Phase 1 BEFORE`. Per step 1's rule: brief step 4 skips its sizing bullet; block 8 is
  `test "$(rg -c 'useDismissOnBlur\(modalRef, true\)|paddingBottom: FOOTER_BOTTOM_PADDING \+ bottomInset' src/screens/OrderDetails/holder/TicketHolderSheet.tsx)" = 2`;
  block 9 is
  `rc=0; rg -q 'contentContainerStyle=|maxDynamicContentSize' src/screens/OrderDetails/holder/TicketHolderSheet.tsx || rc=$?; test "$rc" -eq 1`;
  the Goal's H2 line, its Coverage row and Phase 2 step 3 no longer apply; the handoff keeps H2 open with the deferred
  keyboard work.
- **2026-11-26, block 4 baseline corrected: 11, not 12.** HEAD's own text linted in place
  (`git show HEAD:<f> | npx eslint --stdin --stdin-filename <f> -f compact`) gives `MoreInfoSection.tsx` 4,
  `ReleaseSeat.tsx` 1, `ReservationProductSheet.tsx` 6 (2 errors, 4 warnings; the baseline's 7 was a miscount). The
  tree after Subagent 1 gives the same 4 / 1 / 6, finding for finding. Block 4 is
  `test "$(npx eslint -f compact src/screens/OrderDetails/MoreInfoSection.tsx src/screens/OrderDetails/ReleaseSeat.tsx src/screens/Reservation/ReservationProductSheet.tsx | rg -c ', (Error|Warning) - ')" = 11`.

## Phase 1 — Implementation
### Baseline (observed at be19a84e)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest, contract | block 1 | Git Bash, Windows | no test file at HEAD, so block 1 exits 1 by construction |
| jest, suite | block 2 | Git Bash, Windows | success, 20 suites, 115 tests (`App.test.tsx` excluded: cannot load, → knowledge:concerns/jest-untransformed-esm-native-modules.md); needs the 4 new cases for `>=119` |
| eslint, clean files | block 3 | Git Bash, Windows | the four existing files clean; the two new files do not exist yet (their planned text: clean) |
| eslint, dirty files | block 4 | Git Bash, Windows | 12 (`MoreInfoSection.tsx` 4, `ReleaseSeat.tsx` 1, `ReservationProductSheet.tsx` 7) |
| tsc | block 5 | Git Bash, Windows | exit 2, 514 repo-wide; 3 in these files (`ExportTickets.tsx` 2, `ReleaseSeat.tsx` 1); the planned new files add none |
| prettier | block 6 | Git Bash, Windows | `BottomSheet.tsx` and `MoreInfoSection.tsx` unformatted (2 hunks each); the brief formats them |

Blocks 7-15 grade edits the work makes: each exits 1 at HEAD and 0 on formatted copies with the brief's edits; blocks
7, 9, 10 and 12 also exit 1 on plausible-wrong copies (notes, Dry runs). Block 15 exits 1 on a copy that keeps a
three-entry style array in either `BottomSheet` branch, which gorhom cuts to two entries (brief, What exists today),
dropping the padding; blocks 10 and 11 pass that copy. Blocks 7-15 read text: Phase 2 step 2 proves the padding.
Block 7 also counts every `isSwitchingDrawer` line, so a kept flag raises the count: it exits 1 on copies that keep the
flag, never set `isPresentedRef` to true, or lack the guard (notes, Dry runs).

1. **BEFORE on the device (main agent).** See Phase 2's setup. Then:
   - **Purchase.** In the app as account A: Kiosk Test → 4 tickets. On the Reservation screen, tap the header's back
     chevron (top left, `ReservationHeader.tsx` `onBackPress`). It shows "Do you want to leave your reservation?" only
     while the reservation expires within 24 hours (`isExpiringSoon`), as a checkout hold does; otherwise the tap
     deletes the reservation (`onSecondaryPress`): then start a new one and report that the leave-prompt capture did
     not run.
     Screenshot and bounds of "No" and "Yes"; tap "No". Continue to Viva and tell the owner to enter the CVV; wait.
     Stop if the new order's tickets do not show "Holder details needed". The order opens from checkout, so the
     after-checkout feedback sheet may present on a timer (`useInAppReview`, `in_app_review_delay_ms`, default 4000 in
     `src/hooks/useRemoteConfig.ts`) and minimize whatever sheet is open: before opening one, wait for it (or 10 s);
     if it shows, tap "Maybe later".
   - **Holder sheet** (new order, ticket 1, "Fill in details"): bounds of "Save and get ticket", the sheet's top and the
     form's last element. The fields fit (Phase 2 step 3) when Save's top is at least 102px below that element's bottom
     (the content's 24dp bottom padding plus the footer's 12dp top padding, `TicketHolderSheet.tsx` `styles.content`,
     `styles.footer`). Focus the lowest text field and record its bounds, the sheet's top and the keyboard top
     (`dumpsys input_method`, `visibleTopInsets`); close by tapping the backdrop. Never Save.
   - **Manage and Send tickets** (new order): bounds of the menu's last row. Send tickets: step 1's Share option;
     step 2, ticket 1, "Continue"; step 3 ("Share tickets"). Record the title's bounds (the pre-keyboard top). Tap the
     email field: screenshot and title bounds (S2); `input text abc`; tap Share once: screenshot (S3: at HEAD the tap
     only closes the keyboard; the same screenshot shows S2's sheet left at the top). Never press Back with a sheet
     open (X2: it also pops Order Details). Close by tapping the backdrop.
   - **Cancel confirm and S1** (order 5305818380): Manage → "Share tickets separately" (or "Share ticket"): bounds of
     the PDF sheet's last control (the row shows only while a ticket is ready, `ManageOrder.tsx` `useManageOrderRows`,
     so the all-pending new order has none). Late close (your answer 2): select one ticket, tap "Download" (Android
     saves straight to Downloads, no dialog: `src/utils/pdfHelpers.ts` `savePDFToDownloads`) and, within a
     second, tap the backdrop above the sheet; wait 10 s; tap "Manage your order" and record whether a sheet opens (at
     HEAD it should not, → knowledge:concerns/manage-sheet-late-close-trap.md). Recover with the header's back arrow to
     the Orders list and reopen the order. Send tickets step 2 → a shared row's "Cancel share" → bounds of the
     confirm's last button → "No". Only a row with a share label offers it (`SelectTicketRow.tsx`), and a Copy-link
     share makes no label (`docs/plans/DESIGN-share-tickets.md`, "Open links make no label"); with no such row, skip
     the confirm and report it as not captured. Select an available ticket → Copy link; read it with the `clipboard` probe. Reopen
     Send tickets to step 3 and open the link (`adb shell am start -a android.intent.action.VIEW -d "<link>" -p com.more.morecom`):
     screenshot (S1), and `adb exec-out uiautomator dump /dev/tty | rg -c 'text="Share tickets"'` prints 1 (the stuck
     title; the positive control for Phase 2 step 5). Clear with `curl -X POST localhost:8081/reload`.
   - **Shared `BottomSheet`:** open the link again (`am start` as above): the owner notice (bounds of its button);
     Profile → Sign out → bounds of the sheet's buttons; tap outside.
   - **H2 trial** (your answer 1 (a), 2026-11-26), after every capture above. In
     `src/screens/OrderDetails/holder/TicketHolderSheet.tsx`, replace only the modal's `snapPoints={snapPoints}` and
     `enableDynamicSizing={false}` with `enableDynamicSizing` and `maxDynamicContentSize={screenHeight - SHEET_TOP_GAP}`;
     reload. Repeat the holder bullet's focus capture (field bounds, sheet top, `visibleTopInsets`), then
     `input text zz`: it lands in the field (read back, then clear it). Undo the edit, check
     `git diff --quiet -- src/screens/OrderDetails/holder/TicketHolderSheet.tsx` exits 0, and reload. H2 stays when the
     field's bottom minus the keyboard top is no larger than at HEAD (±3px) and the text landed. Otherwise H2 leaves
     the batch (approved in that answer): add an `## Amendments` entry with the trial's numbers; brief step 4 skips its
     sizing bullet; block 8 becomes
     `test "$(rg -c 'useDismissOnBlur\(modalRef, true\)|paddingBottom: FOOTER_BOTTOM_PADDING \+ bottomInset' src/screens/OrderDetails/holder/TicketHolderSheet.tsx)" = 2`
     and block 9 `rc=0; rg -q 'contentContainerStyle=|maxDynamicContentSize' src/screens/OrderDetails/holder/TicketHolderSheet.tsx || rc=$?; test "$rc" -eq 1`
     (both dry-run, notes); the Goal's H2 line, its Coverage row and Phase 2 step 3 no longer apply; the page's H2
     bullet says H2 moved; the handoff keeps H2 open with the deferred keyboard work.
   Save screenshots under the git-ignored `build/preview-b2/` and the numbers in the notes file under a dated heading.
   A symptom that does not reproduce at HEAD is reported as such: its AFTER check then proves no change, only that
   nothing broke.
2. **Contract, red (main agent).** Write `__tests__/dismissOnBlur.test.tsx` exactly as `### Contract test (exact text)`
   below: a test tab navigator that keeps visited routes mounted (as `__tests__/ordersTabReset.test.tsx` builds one),
   an `OrderDetails` screen calling `useDismissOnBlur(sheetRef, open)` with a fake `{ current: { dismiss } }` ref cast
   to the hook's ref type, and four cases. Case 3 starts closed and opens while focused; case 4 starts open and closes
   while focused; both blur by navigating the container ref to the other tab. Run block 1: expect a failed suite
   ("Cannot find module"); record it in the notes file. Risk-checklist area: lifecycle (a stale open state at blur
   time, a dismiss of an unopened sheet).
3. **Implement (Subagent 1).** Spawn `software-engineer` with the Rule 5 preamble and its brief path. The brief names
   one check (its Done-when) plus the four mutations as Red proof; blocks 1-15 are the main agent's (step 4).
4. **Gates.** Blocks 1-15. Then a read-only `code-reviewer` over `git diff`; fix every finding, re-run the blocks, one
   confirming review.

### Contract test (exact text)

Dry run 2026-11-26 (notes, Dry runs): with the brief's hook, 4 of 4 pass; eslint, Prettier clean; tsc adds no error.
Each brief mutation turns its named case red (no `dismiss()`: case 1; no guard: case 2; deps `[ref]` closing over
`isOpen`: case 3; deps `[ref, isOpen]`: case 4).

```tsx
import React, { useRef, useState, type RefObject } from 'react';
import { create, act } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import {
  NavigationContainer,
  TabRouter,
  createNavigationContainerRef,
  createNavigatorFactory,
  useNavigationBuilder,
} from '@react-navigation/native';
import type { ParamListBase } from '@react-navigation/native';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

import { useDismissOnBlur } from '../src/screens/OrderDetails/hooks/useDismissOnBlur';

type NavigatorProps = { children: React.ReactNode; initialRouteName?: string };

// A tab that renders a route once it has been focused and keeps it mounted, as lazy bottom tabs do.
const TabNavigator = ({ children, initialRouteName }: NavigatorProps) => {
  const { state, descriptors, NavigationContent } = useNavigationBuilder(TabRouter, { children, initialRouteName });
  const visited = useRef(new Set<string>());
  visited.current.add(state.routes[state.index].key);
  return (
    <NavigationContent>
      {state.routes
        .filter((route) => visited.current.has(route.key))
        .map((route) => (
          <React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>
        ))}
    </NavigationContent>
  );
};

const Tabs = createNavigatorFactory(TabNavigator)();

const dismiss = jest.fn();
const sheetRef = { current: { dismiss } } as unknown as RefObject<BottomSheetModalMethods | null>;
let openAtMount = false;
let setOpen: (open: boolean) => void = () => undefined;

const OrderDetails = () => {
  const [open, setOpenState] = useState(openAtMount);
  setOpen = setOpenState;
  useDismissOnBlur(sheetRef, open);
  return null;
};
const Other = () => null;

const ref = createNavigationContainerRef<ParamListBase>();
let renderer: ReactTestRenderer | undefined;

const mount = (open: boolean) => {
  openAtMount = open;
  act(() => {
    renderer = create(
      <NavigationContainer ref={ref}>
        <Tabs.Navigator initialRouteName="OrderDetails">
          <Tabs.Screen name="OrderDetails" component={OrderDetails} />
          <Tabs.Screen name="Other" component={Other} />
        </Tabs.Navigator>
      </NavigationContainer>,
    );
  });
};

const blur = () => act(() => ref.navigate('Other'));

beforeEach(() => {
  dismiss.mockClear();
});

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
});

test('dismisses an open sheet when its screen loses focus', () => {
  mount(true);
  blur();
  expect(dismiss).toHaveBeenCalledTimes(1);
});

test('leaves a closed sheet alone when its screen loses focus', () => {
  mount(false);
  blur();
  expect(dismiss).not.toHaveBeenCalled();
});

test('reads whether the sheet is open when the screen loses focus', () => {
  mount(false);
  act(() => setOpen(true));
  blur();
  expect(dismiss).toHaveBeenCalledTimes(1);
});

test('does not dismiss a sheet that closes while its screen stays focused', () => {
  mount(true);
  act(() => setOpen(false));
  expect(dismiss).not.toHaveBeenCalled();
  blur();
  expect(dismiss).not.toHaveBeenCalled();
});
```

## Phase 2 — Verification
On the Samsung, main agent, app in English. Setup: Metro (`npx react-native start`), `adb -s RFGL517Q14Y reverse tcp:8081
tcp:8081`, `curl -s -m 15 -o /dev/null -w "%{http_code}" https://preview.more.com/` answers (else wait). If the app shows
a blank screen after a reload, force-stop and relaunch it. Silence LogBox with the `logbox` probe before tapping near the
bottom. Measure with `adb exec-out uiautomator dump /dev/tty` bounds (y in px; the bar starts at 2205, 1dp = 2.8125px;
every px limit below holds within ±3px, as in step 4).
A device step that forces a code change stops Phase 2. A stop condition the page names still wins (the S1 timing
stop means report, not patch). Otherwise the main agent makes the change in Subagent 1's eight files only, re-runs
blocks 1-15, runs one confirming `code-reviewer` over it, then repeats Phase 2 from step 1 (another reservation and
sign-in, as the page's Data line says). A change any other file would need is reported, not made. Only docs are edited
after that review.

0. **Wiring.** Re-run blocks 7-15 on the tree Metro serves; the steps below are the behavioural proof of the same wiring.
1. **Reload** JS (`curl -X POST localhost:8081/reload`; no native change).
2. **X1.** Repeat step 1's bounds for: holder sheet Save (y ≤ 2160), Manage menu, Send tickets steps 1-3, the tickets
   PDF sheet and, when step 1 captured it, the cancel confirm (order 5305818380), owner notice, Profile sign-out sheet,
   and a new Kiosk Test reservation's leave prompt (step 1's chevron rule; then "Yes" to release it). Each last control
   other than Save y ≤ 2115, and each of these that step 1 measured sits 135px (the 48dp inset) higher than its BEFORE: every edit
   adds the inset once under the last control of a bottom-anchored sheet, so 270px would mean a doubled inset. Also,
   signed out: open the link, "Sign in to accept" → the sign-in sheet's button y ≤ 2115; sign back in as A step by step,
   the owner entering A's password as with the CVV (handoff gotcha: "Welcome back!" may reuse the last email).
   Guard (your answer 2), on the PDF sheet of order 5305818380: select one ticket and tap "Download": the sheet closes
   and "Tickets saved successfully" shows (a normal close still works, `ExportTickets.tsx` calls `onClose` after the
   save). Then step 1's late close (Download, a backdrop tap within a second, wait 10 s): "Manage your order" opens.
3. **H2** (skip when the Phase 1 trial moved H2 out; the report says so). Holder sheet on the new order: top y > 180 when the fields fit (step 1's rule; otherwise report this check
   as not applicable); focus the lowest field: its bottom against the keyboard top no lower than BEFORE; `input text zz`
   lands in it (read back, then clear it). Record the sheet's top before and after the focus: on Android the sheet now
   grows when a field gains focus, because the keyboard wrapper adds the keyboard height to the content's bottom
   padding (`react-native-keyboard-aware-scroll-view/lib/KeyboardAwareHOC.js` `_updateKeyboardSpace`, `render`) and
   gorhom sizes the sheet to its content only with dynamic sizing on (`useBottomSheetContentSizeSetter.ts`). Close;
   never Save.
4. **S2, S3.** Step 3 ("Share tickets"), keyboard closed: record the title's bounds. Tap the email field: title
   y ≥ 100. Close the keyboard by tapping the "Send by email" heading (never Back, X2; with `handled` a tap no child
   takes still blurs the input, `ScrollView.js:1443-1448,1365-1375`): the title's top equals the recorded top
   (±3px). Tap the field again, `input text abc`, one tap on Share: "Enter a valid email address." shows and the
   keyboard is still up. (The restore check comes first: the error line grows the dynamically sized sheet, and
   `restore` returns to the recomputed detent, `bottomSheet/BottomSheet.tsx:807-817` in the gorhom package.)
5. **S1.** Step 3 open, open the step-1 link with `am start`: the share-invite screen (A's own link: the owner notice)
   shows no Send tickets sheet. Screenshot, then read ONE dump twice, so a failed dump cannot pass:
   `d=$(adb exec-out uiautomator dump /dev/tty)`; `printf '%s' "$d" | rg -c 'text="Share tickets"'` prints nothing
   (step 1 printed 1), and `printf '%s' "$d" | rg -c 'text="This link is for someone else"'` prints 1 (the owner
   notice's title, `ShareInviteScreen.tsx` `InviteNotice`). Positive control on the same Order Details: tap the
   notice's backdrop (it leaves to Home), then through the debugger `find('src/helpers/navigationTracking.ts').navigationRef
   .navigate('OrdersStack')`, which keeps the tab's stack (`@react-navigation/routers` `TabRouter.tsx` `NAVIGATE`
   keeps the route's `state`). A tab press or "Go to my orders" would replace Order Details (the tab press resets a
   stacked Orders tab, `MainNavigator.tsx` `tabPress`; `goToOrders` navigates to the list, `ShareInviteScreen.tsx`).
   The order shows no sheet and "Manage your order" opens. Closed-sheet check (the page's openable stop): close it with
   its backdrop; Order Details hides the tab bar (`OrderDetailsScreen.tsx` `tabBarStyle: { display: 'none' }`), so
   leave through the debugger with the same `navigationRef.navigate('FavouritesStack')`, return with
   `navigate('OrdersStack')`, and tap "Manage your order": it opens.
6. **Cancelled sign-in.** Send tickets step 1 open; through the debugger call
   `find('src/store/useAuthStore.ts').useAuthStore.getState().login()`; the sign-in page opens; press Back. The sheet
   is still open on step 1 (screenshot).
7. **Knowledge and handoff.** `knowledge-replace.py` on the preview-device-run page's sheets section (no bottom inset,
   sheet left over another tab, keyboard: fixed, with this plan's date). Add to the gorhom keyboard page: a modal with
   default keyboard props rises under the status bar and stays. Add a gorhom concern: dismissing an unopened modal
   blocks its next present, and a frozen tab clears a modal's ref (blur still runs first). `concerns.md`: the Manage
   sheet's scroll threshold and `MoreOptionsSection`'s size. `knowledge-replace.py` on the gorhom keyboard page's
   "Dynamic sizing turns the Android keyboard-aware padding into sheet height" section: the H2 trial's numbers (it says
   "not device-checked" today). `knowledge-replace.py` on
   `concerns/manage-sheet-late-close-trap.md`: fixed by the open guard, with step 2's device result. `patterns.md`:
   today's padding plus the Android inset, through `useSheetBottomInset`. One `log.md` entry. In the handoff's batch
   table, batch 2 becomes "done" (and, if the trial moved H2 out, H2 stays open with the deferred keyboard work).
   No README change: no command, flag or configuration changes.

Debugger probes: batch 1's `cdp.js` (`docs/plans/PLAN-preview-fixes-1-snackbars-links.md`, Phase 2), modules found by
`verboseName`. `logbox`: `find('Libraries/LogBox/LogBox.js').default.ignoreAllLogs(true)`. `clipboard`: as in batch 1.

Regression test: block 1's four cases (S1). X1, S2, S3 and H2 are props and constants: blocks 7-15 fail if an edit is
reverted, and steps 2-4 check the behaviour against step 1's BEFORE. The Manage sheet's open guard: block 7 and step
2's late close against step 1's (a jammed sheet at HEAD, an opening one after). Grep only, with no device step (the report says
so): the Release seat cap (step 2 reads its sheet too if order 5305818380 shows a "Release seat" row), the Reservation
product sheet, `BottomSheet`'s scroll threshold, the holder sheet's dismiss on blur, the signed-out Send tickets step
(`SendTicketsFlow.tsx` `GuestStep`), the share-invite "Almost there" sheet, and the cancel confirm when step 1 found
no "Cancel share" row.

## Coverage

| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| `__tests__/dismissOnBlur.test.tsx` passes 4 of 4 and fails at HEAD (no hook module); the jest suite without `__tests__/App.test.tsx` passes with at least 119 tests (blocks 1-2). | Phase 1 / main agent (step 2) and Subagent 1 | `__tests__/dismissOnBlur.test.tsx`, `useDismissOnBlur.ts` |
| Lint, Prettier and tsc on the written files hold their HEAD counts (blocks 3-6). | Phase 1 / Subagent 1 and main agent (the test file) | the eight owned files, `__tests__/dismissOnBlur.test.tsx` |
| Device (uiautomator bounds, screenshots), AFTER in Phase 2; BEFORE: at HEAD, Phase 1 step 1 shows each symptom: | Phase 1 / main agent (step 1); Phase 2 / main agent (steps 1-6) | the sub-rows below |
| X1: every checked sheet's last control ends 32dp above the bar (y ≤ 2115px), the holder's Save 16dp (y ≤ 2160px); the Reservation leave prompt and the Profile sign-out sheet clip nothing. | Phase 1 / Subagent 1; Phase 2 / main agent (step 2) | `BottomSheet.tsx`, `MoreInfoSection.tsx`, `TicketHolderSheet.tsx`, the three caps, `ReservationProductSheet.tsx` |
| H2, if the trial keeps it: the holder sheet's top is below the 64dp gap (y > 180px) when its fields fit; its lowest field ends no lower against the keyboard than BEFORE. | Phase 1 / main agent (step 1, H2 trial) and Subagent 1; Phase 2 / main agent (step 3) | `TicketHolderSheet.tsx` |
| S2, S3: keyboard up, the step 3 title is below the status bar (y ≥ 100px) and one tap on Share with "abc" shows "Enter a valid email address."; keyboard closed, the sheet's top is back where it was. | Phase 1 / Subagent 1; Phase 2 / main agent (step 4) | `MoreInfoSection.tsx` |
| S1: a share link opened over step 3 shows the invite screen with no Send tickets sheet, and "Manage your order" opens again on the same Order Details; a cancelled sign-in from Send tickets leaves the sheet open on its step; a PDF download still closes the Manage sheet, and after one cut short by a backdrop tap the sheet opens again. | Phase 1 / Subagent 1; Phase 2 / main agent (steps 2, 5-6) | `useDismissOnBlur.ts`, `MoreInfoSection.tsx`, `TicketHolderSheet.tsx` |
| `src/screens/OrderDetails/hooks/useDismissOnBlur.ts`; `useSheetBottomInset` exported from `src/components/BottomSheet.tsx`. | Phase 1 / Subagent 1 | `useDismissOnBlur.ts`, `BottomSheet.tsx` |
| blocks 7-15 grep each consumer: the Manage sheet (hook, insets, keyboard props, open guard), the holder sheet, `BottomSheet` (both branches, scroll cap, flattened styles), the caps, the hook calls, the product sheet. | Phase 1 / Subagent 1 | `MoreInfoSection.tsx`, `TicketHolderSheet.tsx`, `BottomSheet.tsx`, `SendTicketsFlow.tsx`, `ExportTickets.tsx`, `ReleaseSeat.tsx`, `ReservationProductSheet.tsx` |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- Closing the feedback sheet on blur; closing sheets before a link navigates (only if S1's timing fails).
- `CancelTickets.tsx`, `OnboardingScreen.tsx`, the Manage sheet's scroll threshold, splitting `MoreOptionsSection`.
- Android keyboard avoidance for low holder fields; X2; iOS spacing; gesture-navigation device checks.
- Batches 3-5 and the handoff's out-of-scope list.
