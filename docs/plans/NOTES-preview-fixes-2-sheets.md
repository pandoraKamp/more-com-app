# Notes: PLAN-preview-fixes-2-sheets

Evidence gathered while planning batch 2 (X1, S1, S2, S3, H2) on `release/1.6.0` at `be19a84e`, 2026-11-25/26.
The plan does not need these to run; they back its claims.

## Device facts (Samsung `RFGL517Q14Y`, read-only, 2026-11-26 00:2x)

- `wm size` 1080×2340, `wm density` 450 (2.8125 px/dp); `settings get secure navigation_mode` → `0` (3-button).
- `dumpsys window`: `type=navigationBars frame=[0,2205][1080,2340]` (135px = 48dp), `type=statusBars frame=[0,0][1080,100]`
  (100px = 35.6dp).
- In the app, through the Metro debugger: `initialWindowMetrics.insets` = `{ top: 35.56, bottom: 48, left: 0, right: 0 }`,
  `Dimensions.get('window')` = 384×832 at scale 2.8125. The window includes both system bars (edge to edge), so
  `useWindowDimensions().height` is the whole screen: `BottomSheet` caps at 832 − 64 = 768dp, the Manage sheet at
  0.9 × 832 = 748.8dp.
- Px targets for Phase 2: 32dp above the bar → a bottom edge at y ≤ 2115; 16dp → y ≤ 2160; the status bar ends at y 100;
  a 64dp top gap is y 180.
- **Not reproduced at HEAD while planning:** www.more.com and preview.more.com timed out from the PC (`curl -m 15`, both
  `000`, while google.com and api.github.com answered 200) and from the phone (16 `NativeHttpClient error:
  java.net.SocketTimeoutException` LogBox entries; Order Details and Profile stayed on skeletons), 00:31-00:34. The
  BEFORE captures therefore move to Phase 1 step 1, after the ticket purchase.
- Getting there: after a `curl -X POST localhost:8081/reload` the app showed a blank `android:id/content` (no React
  surface) although the debugger target was up; `am force-stop` plus a relaunch fixed it. LogBox toasts covered the
  tab bar; `LogBox.ignoreAllLogs(true)` through the debugger cleared them for the session.

## X1: why the inset is missing

- `MainActivity.kt:28` sets `WindowCompat.setDecorFitsSystemWindows(window, false)` and a transparent navigation bar,
  so the app draws behind the bar. `MainNavigator.tsx:232` already sizes the tab bar `64 + insets.bottom` on Android.
- Sheet paddings ignore it: `BottomSheet.tsx:155` (`ios ? 48 : 32`), each Manage-sheet child's
  `Spacer spacing={Platform.OS === 'ios' ? 48 : 32}` (`DrawerContent.tsx:20`, `SendTicketsFlow.tsx:219`,
  `ExportTickets.tsx:190`, `Billing.tsx:131`, `Organiser.tsx:68`, `ReleaseSeat.tsx:151`, `ReleaseSeatConfirmStep.tsx:71`,
  `CancelTickets.tsx:170`, `ManageOrderSkeleton.tsx:37`), the holder footer (`TicketHolderSheet.tsx:248`, `ios ? 32 : 16`),
  `ReservationProductSheet.tsx:289` and `ReservationAgeVerificationSheet.tsx:33` (`android ? 32 : 48`).
- Already inset-aware: `OnboardingScreen.tsx:83` (`Math.max(32, bottomInset)`).
- No `BottomSheet` consumer pads its own content with `insets.bottom` (census of `useSafeAreaInsets` importers that also
  render `BottomSheet`: `ShareInviteScreen` pads the page, not its sheets; `MapsCarousel`, `HomeScreen`, `ExploreScreen`,
  `Profile/index.tsx` use other insets), so adding the inset in `BottomSheet.tsx` doubles nothing.
- Capped children: `SendTicketsFlow.tsx:204`, `ExportTickets.tsx:47`, `ReleaseSeat.tsx:31` cap at `screenHeight * 0.9 - 24`,
  which is the Manage sheet's `maxDynamicContentSize` (`MoreInfoSection.tsx:198`) minus its 24 top padding. Content of
  24 + cap + inset exceeds the 90% cap by the inset; the outer scroll stays off (`h > screenHeight`), so the inset is
  clipped and the control stays under the bar. Hence the cap change.
- `BottomSheet.tsx:116` enables scrolling at `h > screenHeight` while capping at `screenHeight - 64`: content between the
  two is clipped and cannot scroll. Consumers using `scrollable`: `CountryCodeDropdown.tsx:99-103` (fixed height, long
  filtered list), `PicklistField.tsx:73`.

## S1: why a dismiss on blur works, and its trap

- Gorhom portals every sheet into `BottomSheetModalProvider` at `App.tsx:87`, so the sheet does not leave with its screen.
- A share link switches to the Home tab (`ShareInviteScreen` is in `HomeStack.tsx:80`); the Orders tab then freezes
  (`freezeOnBlur`, → knowledge:concerns/preview-device-run-2026-11-25.md, toast-host section: a frozen tab runs its
  layout-effect cleanups). `useImperativeHandle` is a layout effect, so a frozen `BottomSheetModal` clears the ref the
  screen holds; gorhom's provider registers that same ref (`BottomSheetModal.tsx:254-258`), so `dismissAll()` would
  no-op too.
- Ordering: `react-native-screens` 4.23 wraps the screen in `DelayedFreeze` (`src/components/Screen.tsx:200-205`), which
  freezes in a `setTimeout(0)` scheduled from a passive effect (`src/components/helpers/DelayedFreeze.tsx`).
  `@react-navigation/core` 6.4.17 emits `blur` from a passive effect of the same commit (`useFocusEvents.tsx:45-71`),
  and `useFocusEffect` runs its cleanup synchronously in that listener (`useFocusEffect.tsx:94-101`). So the dismiss
  starts before the freeze. Its completion (`unmount` → `unmountPortal(key)`, `BottomSheetModal.tsx:106-134`) runs in
  the provider, outside the frozen tree; the `setState` calls on the frozen components wait until the tab thaws.
  Verified by reading; Phase 2's S1 repro settles it on the device.
- Trap: `handleDismiss` on a modal that was never presented sets status `DISMISSING` and calls `forceClose` on a null
  sheet ref (`BottomSheetModal.tsx:263-296`); the next `present()` mounts the portal, but `handlePortalRender` skips
  rendering while `DISMISSING` (`:399-415`). The hook therefore dismisses only while `isOpen`.
- Unmount is safe: React runs layout cleanups (the imperative handle → `null`) before passive ones, so the
  `useFocusEffect` cleanup on unmount finds `ref.current === null`.
- Guest sign-in: `login()` opens the system browser (`react-native-app-auth` `authorize`, `src/api/auth.ts:51-56`); no
  navigation happens, and the AppState listeners (`useAppLifecycle.ts:85`, `useInitialize.ts:485,498`) navigate nowhere.
  On a real auth change `MainNavigator.tsx:133-185` resets the Orders tab on purpose ("clears stale OrderDetailsScreen
  from guest session after login"); an Order Details in that tab unmounts, with or without S1. S1 adds no new way to
  drop the guest flow.
- Sheet children that navigate: none (`rg "navigate|useNavigation"` over the sheet files); `Organiser.tsx:78-91` only
  opens URLs.

## S2 and S3: the Manage sheet's defaults

- `MoreInfoSection.tsx:195-210` sets no keyboard props, so gorhom 5.2.14 uses `keyboardBehavior` `interactive`,
  `keyboardBlurBehavior` `none`, `android_keyboardInputMode` `adjustPan`, `topInset` 0. On keyboard show:
  `Math.max(0, highestDetentPosition - keyboardHeightInContainer)` (`bottomSheet/BottomSheet.tsx:846-860`), and with
  `topInset` 0 position 0 is under the status bar. On hide with `none`, the reaction returns early (`:1730-1735`).
  `topInset` shrinks the modal's container (`hooks/useAnimatedLayout.ts:44-58`).
- `ShareStep.tsx:141` uses `BottomSheetTextInput`, so gorhom sees the keyboard target; the shared `BottomSheet.tsx` uses
  `adjustResize`, which makes gorhom ignore the keyboard on Android, but Send tickets is not in that component.
- S3: React Native 0.81 `ScrollView._handleStartShouldSetResponderCapture` captures the touch when
  `keyboardShouldPersistTaps` is unset or `never`, a text input is focused and the keyboard is up
  (`ScrollView.js:1477-1508`). The outer `BottomSheetScrollView` passes the prop through to a React Native `ScrollView`
  (`bottomSheetScrollable/BottomSheetScrollView.tsx:14-20`). `PrimaryButton` is a React Native `Pressable`.

## H2

- Fixed height came from the holder plan (`briefs/ticket-holder-after-purchase/phase-1/s1-holder-sheet.md:180-183`): dynamic
  sizing "would size the sheet to the spinner". With H2 it does, then grows when the fields arrive.
- Gorhom counts the footer in the dynamic content height when the scroll view has `enableFooterMarginAdjustment`
  (`hooks/useBottomSheetContentContainerStyle.ts:61-80`, `bottomSheetScrollable/createBottomSheetScrollableComponent.tsx:101-106`).
- Prototype: holder form `dlg('')` (`prototype.html:1371`), app-frame sheets `max-height: calc(100% - 72px)` with
  `padding: 24px 16px 32px` (`:601,603`).

## Gate baselines (HEAD `be19a84e`, Git Bash, Windows)

- jest without `App.test.tsx`: success, 20 suites, 115 of 115.
- eslint: `BottomSheet.tsx`, `TicketHolderSheet.tsx`, `SendTicketsFlow.tsx`, `ExportTickets.tsx` clean;
  `MoreInfoSection.tsx` 4 warnings (two `no-shadow`, two inline styles), `ReleaseSeat.tsx` 1, `ReservationProductSheet.tsx`
  7 (2 errors: unused `expandEnabled`, missing `ref` dependency).
- tsc: exit 2, 514 errors; 3 in the touched files (`ExportTickets.tsx(157,15)`, `(159,15)`, `ReleaseSeat.tsx(53,7)`).
- prettier: `BottomSheet.tsx` (2 hunks: parentheses around `title || stickyHeader`) and `MoreInfoSection.tsx` (2 hunks)
  unformatted; the others clean.

## Dry runs

- **Contract test, first draft (planning, 2026-11-26).** Four cases with the brief's hook text in a git-ignored
  `build/probe-b2/`: 4 of 4 pass; tsc total stays 514, eslint and Prettier clean. That draft's mutations each turned one
  case red. Superseded by the next bullet: pressure round 1 fixed the order of states in cases 3 and 4.
- **Contract test, the plan's exact text** (`### Contract test (exact text)`; pressure round 1, `build/probe-b2r1`,
  deleted): `npx jest --ci build/probe-b2r1/__tests__/dismissOnBlur.test.tsx` → `Tests: 4 passed, 4 total`. Mutations:
  M1 no `dismiss()` → cases 1 and 3 fail; M2 no guard → cases 2 and 4 fail; M3 `isOpen` closed over with deps `[ref]` →
  cases 3 and 4 fail; M4 deps `[ref, isOpen]` → case 4 fails. eslint rc 0, Prettier clean, tsc 514 with no probe hit.
  Round 2 re-ran the exact text (4 of 4) and M1 as `if (isOpenRef.current) void ref;` → cases 1 and 3 fail, 2 and 4 pass.
- **Blocks 7-14.** A script built "after" copies of the seven files with the brief's edits, formatted with the repo's
  Prettier config. HEAD: all eight exit 1. After: all exit 0. Plausible-wrong copies (no `keyboardShouldPersistTaps`;
  `enableDynamicSizing={false}` kept; `bottomPadding` missing from the scroll branch; `ReleaseSeat` cap unchanged):
  blocks 7, 9, 10 and 12 exit 1, the others 0.
- **Block 15** (pressure round 1), exits of blocks 10 / 11 / 15: HEAD `BottomSheet.tsx` 1 / 1 / 1; after-copy with
  `StyleSheet.flatten` in both branches (Prettier-clean, eslint rc 0) 0 / 0 / 0; the earlier three-entry-array copy
  0 / 0 / 1; a copy flattening only the view branch, or only the scroll branch: block 15 = 1.
- **Owner's answers folded (2026-11-26).** Block 7 with the open guard and `isSwitchingDrawer` in its count (expects
  8): HEAD exit 1; fixed copy 0; copies that keep the flag, never set `isPresentedRef` to true, or are the earlier
  fixed copy with no guard: 1 each. H2-out block 8 (`= 2`): HEAD 1; H2-out copy 0; H2-out copy without the footer inset
  1. H2-out block 9 (`contentContainerStyle=|maxDynamicContentSize` absent): HEAD 0 (an absence check); H2-out copy 0;
  a half-applied copy (snap points plus `maxDynamicContentSize`) 1; the H2-in copy 1. eslint on the fixed
  `MoreInfoSection.tsx`: the same 4 warnings as HEAD; on the H2-out `TicketHolderSheet.tsx`: 0. All copies formatted
  with the repo's Prettier config.
- **Lint on the after copies** (inside `build/`, repo config): the same 12 findings as HEAD in the three dirty files,
  none in the others; `{ paddingBottom: bottomInset }` is not flagged as an inline style.

## Approval

Approved by the owner 2026-11-26: "approved, earlier verdicts out of date. Commit as you wish. I will implement in a new
conversation." The plan-review and pressure verdicts below predate the folded answers; the owner accepted them as out of
date.

## Open review findings

- [closed] The page never mentions the second Kiosk Test reservation that Phase 2 step 2 opens and releases at its
  leave prompt; below-fold work the page does not name (approver-page rule 2) (plan-review, 2026-11-26) — folded 2026-11-26
- [closed] The page says the knowledge pages "mark the five fixed" but Phase 2 step 7 also adds gorhom concerns, a
  patterns entry and two concerns.md entries; the page under-describes the recorded knowledge (rule 2) (plan-review, 2026-11-26)
  — fix-check failed the first fold; repaired once; the owner accepted the repair 2026-11-26 ("3: accept").
- [closed] Phase 2 has no rule for a device step that forces a code change: the review round would be followed by an
  unreviewed edit (plan-guide.md#grounded-test-prescriptions, last bullet) (plan-review, 2026-11-26)
  — fix-check failed the first fold; repaired once; the owner accepted the repair 2026-11-26 ("3: accept").
- [closed] Goal's device Observables carry no labeled `BEFORE:` delta annotation (lint WARN
  observables-lack-delta-proof) (plan-review, 2026-11-26) — folded 2026-11-26; lint re-run: VERDICT PASS, no WARN

Fix-check notes (fold, 2026-11-26):
- "four directories" → six: folded by pressure round 1.
- The Reservation back chevron and its 24-hour rule (`src/screens/Reservation/ReservationHeader.tsx:44,50-61`): folded
  by pressure round 1.
- Fold 1's "released" holds: "Yes" calls `deleteReservation` (`ReservationHeader.tsx:50-54`).

Verdict: NEEDS REVISION (plan-review, 2026-11-26, plan 11f48f966ebd)

- [closed] H2 on Android may leave the focused lowest holder field under the keyboard where at HEAD it sat above it
  (pressure, 2026-11-26) — the owner chose 1 (a) 2026-11-26: the H2 trial in Phase 1 step 1 decides it on the device;
  folded 2026-11-26 (its fold's wording repair is the fold line below).
- [closed] A closed Manage sheet can be left unopenable by a child's late `onClose` or a stale `isSwitchingDrawer`
  (pressure, 2026-11-26) — the owner chose the fix 2026-11-26: the `isPresentedRef` guard in brief Step 3, block 7,
  Phase 1 and Phase 2 device checks; folded 2026-11-26 (its fold's wording repair is the fold line below).
- [closed] Repairs R1.1, R1.5 and R2.2 after a failed fix-check (pressure, 2026-11-26) — the owner accepted them
  2026-11-26 ("3: accept").
- [closed] The approver's page folds at line 153 (pressure, 2026-11-26) — trimmed to 150 while folding the answers,
  2026-11-26.

Verdict: NOT READY (pressure, 2026-11-26, plan c9fd7eaf61e7)

- [closed] Folding the owner's answers (fold, 2026-11-26): the fix-check passed F4 (Save excluded from the 2115 check)
  and failed F1-F3, each repaired once. F1: the ownership row now allows the H2 trial's temporary edit of
  `TicketHolderSheet.tsx`, undone before step 2; the page's H2 rule adds "or typed text misses it"; Phase 2 step 7
  writes the trial's numbers into the gorhom keyboard page. F2: the brief now says Step 3 leaves `MoreOptionsSection`
  about two lines longer (about 109, not shorter) and cites `BottomSheetModal.tsx:243-247` and
  `BottomSheetModalProvider.tsx:54-56` for the `present()` claim. F3: this list now closes the items the answers
  settled. The owner accepted the repairs 2026-11-26 ("accept the repairs").

## Run log (pressure, 2026-11-26)

- **Codex leg:** skipped both rounds (`command -v codex` rc 1). External pass: off. Dimensions: none unowned (three
  `code-reviewer`s per round). Lint after each round: VERDICT PASS; page NOTE (folds at 152, then 153).
- **Round 1, folded (13):** `StyleSheet.flatten` for `BottomSheet.tsx`'s style arrays plus block 15 (gorhom's
  `useBottomSheetContentContainerStyle.ts:21-28` composes only two styles, `composeStyles.js:16-27`); the S2 restore
  checked before typing; how the keyboard is closed; the S1 control returns to the same Order Details through
  `navigationRef`; the contract test's exact text and four mutations; the worker's one check; the Reservation chevron's
  24-hour rule; the owner notice, not the accept screen; the PDF sheet measured on 5305818380; a rule for "the fields
  fit"; the owner types A's password; six directories; polish. **Rejected:** Git Bash path conversion of `/dev/tty`
  (probe: the bare dump printed XML); `visibleTopInsets` missing (the 2026-11-23 record has it). **Probed:** 1.
- **Round 2, folded (8):** the S1 AFTER dump read twice (title absent, notice present); a closed-sheet round trip; the
  cancel confirm needs a labelled share (skip-and-report fallback); wait out the after-checkout feedback sheet; record
  the holder sheet's top with the keyboard up; ±3px and a two-sided X1 check (135px move, 270px = doubled inset); two
  grep-only X1 sheets named; the sibling note. **Rejected:** bare dump needs `MSYS_NO_PATHCONV` (probe); the installed
  APK lacks batch 1's preview filter (probe: `pm query-activities` resolves `MainActivity`, 1.5.1, 2026-11-25 20:49); a
  picker left over another tab (read: it unmounts with the holder's portal). **Probed:** 4.
- **Round evidence:** `printf 'ERROR: could not get idle state.\n' | rg -c 'text="Share tickets"'` → no output, rc 1 (a
  failed dump looks like a pass, hence the second read). Fixtures for the S1 AFTER check: notice only → PASS; failed
  dump → FAIL; stuck sheet → FAIL.
- **Knowledge written by the rounds:** `concerns/gorhom-sheet-keyboard-and-footer.md` ("Gorhom keeps only the first two
  entries of a style array"; "Dynamic sizing turns the Android keyboard-aware padding into sheet height");
  `concerns/manage-sheet-late-close-trap.md` with its `concerns.md` entry.
- **Fix-check:** 26 folds; 23 pass. Failed and repaired once: R1.1 and R1.5 (notes did not record block 15's dry run
  or the four mutations), R2.2 (Order Details hides the tab bar, so "tap Favourites" could not be done). Other points,
  not folded: Phase 2 step 2's "each last control y ≤ 2115" also reads on the holder Save (its own limit is 2160);
  the "minimizes whatever sheet is open" claim lacks its citation (→ knowledge:concerns/gorhom-nested-modal-switch.md);
  the "at least 102px" fit rule is 101.25px, on the rounding edge.
- **Page changed:** yes (S1 wording, Wiring, Proof block 15, six directories, Data line password, sibling note); any
  earlier page-sufficiency reading is out of date.

## Phase 1 BEFORE (HEAD `bae7636b`, Samsung `RFGL517Q14Y`, 2026-11-26 08:27-08:58)

Screenshots in the git-ignored `build/preview-b2/`. y in px; the navigation bar starts at 2205.

- **Purchase.** Account A, Kiosk Test, 4 tickets, order **7687682710** (Viva, owner's CVV); each ticket shows
  "Holder details needed". No after-checkout feedback sheet appeared within ~20 s.
- **Reservation leave prompt** (back chevron, timer 09:08): uiautomator could not dump (animated timer); measured from
  `before-leave-prompt.png` by pixel colour at x 800: "No" spans y 2115-2249. "No" tapped.
- **Holder sheet** (7687682710, ticket 1): sheet top 180; form's last element, the Email field, [82,973][1000,1104];
  "Save and get ticket" [45,2160][1035,2295]. The fields fit (2160 − 1104 = 1056 ≥ 102). Email focused: field
  unchanged at y 973-1104, sheet top 180, `visibleTopInsets=1232`, IME inset frame `[0,1332][1080,2340]` (the
  keyboard's top on screen is 1332). Field bottom − keyboard top = 1104 − 1332 = −228.
- **Manage sheet** (7687682710): top 1941; last row "Send tickets" [45,2127][1035,2239]. On 5305818380: top 1817, last
  row "Send tickets" [45,2127][1035,2240].
- **Send tickets** (7687682710): step 1 top 1289, last card "Transfer" [45,1944][1035,2250]; step 2 top 234,
  "Continue" [45,2116][1035,2251]; step 3 top 818, title "Share tickets" [45,886][1035,959], "Copy link"
  [45,2116][1035,2250].
- **S2.** Email field focused: sheet top 0, title [45,68][1035,141] (under the status bar, which ends at 100).
- **S3.** `input text abc`, one tap on Share: the keyboard closed (`mInputShown=false`), no error line; the title stayed
  at y 68 (S2's sheet left at the top).
- **PDF sheet** (5305818380, "Share tickets separately"): top 234, "Download" [45,2115][1035,2250].
- **Late close.** Ticket 1 selected, Download, backdrop tap 0.4 s later: the PDF saved
  (`/sdcard/Download/ticket_fde93a72-….pdf`, 08:46); 10 s later "Manage your order" opened nothing (trap reproduced).
  Recovered through the Orders list.
- **Cancel confirm** (5305818380, ticket 2 "Shared with George2 M." → "Cancel share"): top 1686, "No"
  [45,2116][518,2251], "Yes, cancel" [563,2116][1035,2251]. "No" tapped.
- **Copy link** on 5305818380 ticket 1 (08:48): `https://preview.more.com/en/share/dee74fcc…a05a8`.
- **S1.** Step 3 open, the link opened with `am start`: the Send tickets sheet stays over the share-invite screen
  (`before-s1.png`); one dump: `text="Share tickets"` count 1, `text="This link is for someone else"` count 1. Cleared
  by `/reload`.
- **Owner notice** (link again): top 1617, "Go to my orders" [45,2115][1035,2250].
- **Profile sign-out sheet:** top 1774, "Cancel" [45,2115][518,2250], "Yes" [563,2115][1035,2250].
- **H2 trial** (`snapPoints`/`enableDynamicSizing={false}` → `enableDynamicSizing` +
  `maxDynamicContentSize={screenHeight - SHEET_TOP_GAP}`, reloaded): sheet top 1133 with the keyboard closed (fits its
  content); Email field [82,1926][1000,2057]. Email focused: sheet top 829, Email field [82,1622][1000,1753], IME
  frame top 1332 (`visibleTopInsets=1232`). Field bottom − keyboard top = 1753 − 1332 = +421, against −228 at HEAD:
  the field ends 649px lower, under the keyboard (`h2trial-holder-focus.png`). `input text zz` landed in the field
  (read back "zz", then cleared). Verdict: H2 leaves the batch (owner's answer 1 (a)). Undone;
  `git diff --quiet -- src/screens/OrderDetails/holder/TicketHolderSheet.tsx` rc 0; reloaded.
- **Contract test red** (`npx jest --ci __tests__/dismissOnBlur.test.tsx`): `Cannot find module
  '../src/screens/OrderDetails/hooks/useDismissOnBlur'`, `Test Suites: 1 failed, 1 total`, `Tests: 0 total`.

## Phase 1 gates (2026-11-26)

- Subagent 1's Done-when: `Tests: 4 passed, 4 total`; Red proof: no `dismiss()` → cases 1, 3 red; no guard → 2, 4;
  deps `[ref]` → 3, 4; deps `[ref, isOpen]` → 4.
- Blocks: 1 `4/4`; 2 `true`, 119/119 tests, 21 suites; 3 rc 0; 4 = 11 (amended: HEAD's own text linted in place gives
  4 / 1 / 6, the baseline's "7" for `ReservationProductSheet.tsx` was a miscount; same findings after); 5 = 3; 6 rc 0;
  7-15 (H2-out 8 and 9) all pass.
- `code-reviewer`: no findings; five suggestions (clipping wording for the Manage sheet threshold, other functions over
  the cap, keyboard-up spacing to eyeball, a late `onClose` closing a reopened sheet, hook location). Recorded in
  knowledge where the plan asks; the spacing check: `after-s2-keyboard.png` shows no gap (Copy link sits under the
  keyboard).

## Phase 2 AFTER (Samsung `RFGL517Q14Y`, 2026-11-26 09:15-09:33)

Blocks 7-15 ran on the tree Metro served; JS reloaded. Each AFTER is the BEFORE minus 135 (one 48dp inset):

| Sheet | BEFORE last control bottom | AFTER |
| --- | --- | --- |
| Holder sheet Save (limit 2160) | 2295 | 2160 |
| Manage menu, 7687682710 / 5305818380 | 2239 / 2240 | 2104 / 2105 |
| Send tickets step 1 (Transfer card) | 2250 | 2115 |
| Send tickets step 2 (Continue) | 2251 | 2116 |
| Send tickets step 3 (Copy link) | 2250 | 2115 |
| PDF sheet (Download) | 2250 | 2115 |
| Cancel confirm (No / Yes, cancel) | 2251 | 2116 |
| Owner notice (Go to my orders, pixels) | 2249 | 2114 |
| Profile sign-out (Cancel / Yes) | 2250 | 2115 |
| Reservation leave prompt (No, pixels) | 2249 | 2114 |
| Signed-out "Sign in to accept" sheet (Sign in) | not captured | 2115 |

- Leave prompt (new 1-ticket Kiosk Test reservation, timer 09:30): top 1528, nothing clipped; "Yes" released it
  (`reservationId` null afterwards).
- **S2.** Step 3 title before the keyboard [45,751][1035,824]; Email focused: sheet top 100, title [45,168][1035,241]
  (≥ 100); keyboard closed by tapping "Send by email": title back at y 751 (0px off).
- **S3.** `abc`, one tap on Share: "Enter a valid email address." [45,960][755,1009], `mInputShown=true`.
- **S1.** Step 3 open, link opened: one dump, `text="Share tickets"` count empty, `text="This link is for someone
  else"` 1 (`after-s1.png`). Notice backdrop → Home; `navigationRef.navigate('OrdersStack')`: Order Details of
  7687682710 (store `orderDetails.id`), no sheet, "Manage your order" opened. Closed-sheet round trip
  (`navigate('FavouritesStack')`, current route "Favourites", back to `OrdersStack`): "Manage your order" opened.
- **Cancelled sign-in.** Step 1 open, `useAuthStore.getState().login()`: Chrome custom tab; Back: the sheet still on
  "Step 1 of 3", `isAuthenticated` true.
- **Guard.** Normal Download (5305818380, ticket 1): the sheet closed and "Tickets saved successfully" showed
  (`after-download-normal.png`). Late close (Download, backdrop tap 0.4 s later, file saved 09:25, wait 10 s):
  "Manage your order" opened (`after-late-close-reopen.png`).
- **H2:** skipped (moved out, `## Amendments`).
- **Sign-in after the signed-out check.** First attempt ("Sign in to accept" → custom tab → email, password): the app
  came back as a new task (`t210`) with `isAuthenticated` false and LogBox toasts of a fresh start. Second attempt
  (`login()` from the debugger), app pid 18442 before and after: signed in as A. Not investigated (no auth code
  changed in this batch); recorded in `concerns.md`.
- Data: 4 tickets (order 7687682710), no holder saved; one released reservation; one Copy link on 5305818380 ticket 1
  (08:48); three PDF downloads of 5305818380 ticket 1; one sign-out and sign-in of A.
