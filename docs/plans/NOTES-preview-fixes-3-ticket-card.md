# Notes: PLAN-preview-fixes-3-ticket-card

Evidence no executor needs. Planning at HEAD `18fde505`, 2026-11-26, Git Bash on Windows. No device attached while
planning (`adb devices` empty), so every device fact below comes from batches 1 and 2.

## Device facts (Samsung `RFGL517Q14Y`, from batch 2)

1080×2340 px, 384×832 dp, 1 dp = 2.8125 px; navigation bar y 2205-2340; status bar ends at y 100. A carousel card is
352 dp wide and sits 16 dp from the screen edge: x 45-1035 px (the same edges as every full-width sheet button).

## H10: why the carousel restarts, and the mechanism

- `refetchAll` (`OrderDetailsScreen.tsx`) runs `orderTicketsMutation`; while it is pending `isTicketsLoading` is true
  (`hooks/useOrderPolling.ts`, `isTicketsLoading`), `TicketCarousel` renders `CarouselSkeleton`, and `ItemCarousel`
  unmounts. The new one mounts at offset 0. `TicketCarousel` itself stays mounted, so its `currentTicket` survives.
- Batch 1 saw it once: "after the save the carousel showed ticket 1 under 'Εισιτήρια (4/4)'"
  (`NOTES-preview-fixes-1-snackbars-links.md`). So the rebuilt list did not report its first item either: the counter
  went stale. Cause not settled by reading; the plan reports the start index on mount, so the counter no longer
  depends on the list's first viewability callback.
- RN 0.81.6 `VirtualizedList`: `initialScrollIndex > 0` sets `pendingScrollUpdateCount: 1` and `_updateViewableItems`
  returns early until the first scroll event (`node_modules/@react-native/virtualized-lists/Lists/VirtualizedList.js`,
  constructor and `_updateViewableItems`); `_maybeScrollToInitialScrollIndex` calls `scrollToIndex` without a
  `viewOffset`, which scrolls to the cell's offset; `scrollToIndex` throws an invariant without `getItemLayout` when
  the index is past the highest measured cell.
- With `getItemLayout` set, cells report no layout, so its offsets are the ones the initial scroll uses
  (`VirtualizedList.js:804-805`, corrected by pressure round 1). With today's
  `ListHeaderComponent` (16) and separators, cell i sits at 16 + i·(W−16), but the list snaps at i·(W−16): the
  initial scroll would leave the card flush with the screen edge. Hence the geometry change: each cell is one page
  (W−16) with a 16 left padding, no header, no separator; positions on screen are unchanged (content length
  N·(W−16)+16 before and after; last snap offset (N−1)·(W−16) before and after).
- Rejected: `contentOffset` on the list (Fabric Android support unproven, and viewability still waits for a scroll
  event); `scrollToOffset` after layout (a frame of ticket 1, and viewability reports item 0 first).
- Where a rebuild reopens: planning first chose "remember the saved ticket" and set aside "the ticket on screen on
  every rebuild". The owner chose the latter on 2026-11-27 (answer 3 (c), Approval below): `TicketCarousel` passes
  `Math.min(currentTicket, tickets.length) - 1`, `HolderSheetProvider` stays as it is.
- Not settled by reading: that the initial `scrollToIndex` emits a scroll event on Android Fabric. If it does not,
  the counter is still right (mount report) but the dots and counter update only on the first swipe. Phase 2 checks.

## Translations (Transifex content endpoint, 2026-11-26)

`GET https://cds.svc.transifex.net/content/el` (`Accept-version: v2`, public `TX_TOKEN`, redirects followed): 911
keys, 61 empty. "Full Name" → "Ονοματεπώνυμο"; "Invalid email address" → "Μη έγκυρη διεύθυνση email."; no key for
"Full name", "Enter a valid email address.", "Holder details needed", "Shared, not accepted yet", "Fill in
details", "Your tickets are almost ready", "Details saved. Your ticket is ready.", "Ticket information". Recorded in
→ knowledge:concerns/transifex-push-credentials.md.

## Prototype values used (`docs/design/prototype.html`)

- Labels `.lbl` (CSS line 355): padding 4/8, radius 4, 14/17, one line with ellipsis; colours at lines 257-262 and
  358-361; the app header uses `.lbl` (line 1119), the app card `data-lbl` border (lines 384-388, 1129).
- App lock box `.tk-lock` + `.a-tk .tk-lock` (lines 404, 685-686): border grey 500, radius 8, padding 24/16/16, gap 8,
  button margin-top 8, text ink 700 (`#696781` = `darkBlue[300]`, as today), `min-height: 0`.
- Banner `.banner` (line 363): orange 50 / orange 500, radius 8, padding 16, gap 8; title 600; text inherits body ink
  900 (`#0d0c1c`; no rule sets another colour; `--alert-ink` is used only by `.alert`, line 374).
- Button in the app frame: 40 high (`.dev .btn`, line 597), as `HolderLockedBox` has today.

## Consumers checked

- `ItemCard`: `TicketCard`, `ProductCard` (no label colour). `ItemCarousel`: `TicketCarousel`, `ProductCarousel`.
- `ShareLabel`: `TicketTitle`, `SelectTicketRow` (Send tickets step 2: its pending label becomes a pill too, as the
  prototype's step 2 rows show, line 1345). `TicketDetails`: `TicketCard`, `SelectTicketRow`, `ShareTicketCard`.
- `WarningBanner`: `TicketCarousel` and `ReservationForm.tsx` ("Pay now, add details later").
- `TicketFormField`: `ReservationTicketInformation.tsx`, `TicketHolderSheet.tsx`. `HolderSheetProvider`: only
  `TicketCarousel`. `useOwnerLabel`: only `TicketTitle`. No test imports any of the renamed or removed symbols.

## Gate baselines (HEAD `18fde505`)

- jest: `npx jest --ci --json --testPathIgnorePatterns /node_modules/ __tests__/App.test.tsx` → success, 21 suites,
  119 tests.
- ESLint over the 14 existing files (`npx eslint -f compact <files>`), 10 problems:
  - `ItemCarousel.tsx` 2: line 2 Error, `StyleSheet` unused; line 66 Warning, nested component (separator).
  - `TicketCard.tsx` 6: Warnings, inline styles at lines 99, 121, 146, 167, 180, 194.
  - `TicketCarousel.tsx` 1: Warning, inline style at line 68 (the banner wrapper).
  - `TicketFormField.tsx` 1: Warning, `no-shadow` on `value` at line 90.
  - the other ten files: none.
- tsc: `npx tsc --noEmit -p .` exits 2 with 544 errors: 514 in the repo and 30 in `build/headcopy/` (batch 2's
  leftovers; → knowledge:concerns/tsc-includes-build.md). In these files 4: `TicketCard.tsx` 1 (135),
  `TicketDetails.tsx` 3 (34, 74, 99).
- Prettier `--check --end-of-line auto`: `TicketCard.tsx`, `TicketTitle.tsx`, `TicketDetails.tsx`,
  `TicketFormField.tsx` unformatted; the brief formats them.

## Dry runs (git-ignored `build/probe-b3/`, deleted at the end of planning; Phase 1 step 2 deletes it again if found)

Block numbers below are the plan's current ones (seven fenced blocks, several lines each). The planning-time text of
`ItemCarousel` here predates the pressure folds (dots start at 0, start index read once); the rounds re-ran the
contract on the folded text (Run log, Evidence). The planning bullets also describe the superseded saved-ticket design
(a `holderSheetProvider` test, four suites, block 4's "saved id never stored" copy); the owner's answer 3 (c) dropped
it, and the current `itemCarousel` and block 4 dry runs are in the "Fold of 2026-11-27" bullet.

- **Contract tests, HEAD copies:** 4 suites failed; 5 failed, 1 passed of 6 run (`ticketLabel`: no module;
  `holderSheetProvider`: "called with 0 arguments"; `ticketFormField` case 2: "Invalid email address";
  `itemCarousel`: all three). The Reservation-default case passes at HEAD by design.
- **Contract tests, planned code** (the brief's text for `ticketLabel.ts`, `ItemCarousel.tsx`,
  `HolderSheetProvider.tsx`, `TicketFormField.tsx`): 4 suites, 11 of 11 pass. ESLint clean, Prettier clean, no tsc
  error in the tests or those files.
- **Mutations** (each turns its case red; restored, 11 of 11 again): holder label checked first (ticketLabel case 1);
  pending text `oceanBlue[700]` (case 4); border from the text colour (case 5); no `getItemLayout`; offsets counting a
  16 header; header spacer kept; no mount report (2 cases); dots never set to the start (planning text: `useState(0)`;
  after the folds: dropping `setCurrentIndex(startRef.current.index)`, or `useState(initialIndex)`); no `initialScrollIndex` (itemCarousel,
  one case each unless noted); `onSaved` with a wrong id (holderSheetProvider); default message changed, prop ignored
  (ticketFormField, one case each).
- **Narrowing:** `label?.kind === 'holder' ? … : label ? shareLabel({ ...label }) : null` compiles; without the holder
  check tsc reports TS2345 (positive control).
- **Acceptance blocks 3-7:** each line exits 1 at HEAD and 0 on Prettier-formatted "after" copies of the 15 files.
  Plausible-wrong copies each exit 1: saved id never stored (block 4), holder tag padding 2 and no `numberOfLines`
  (block 3), button gap 8 and banner text `darkBlue[500]` (block 5), sheet passes no message and the JSX space lost
  (block 6), border colour dropped (block 3). After copies: ESLint clean except `TicketCard.tsx` 6 and
  `TicketFormField.tsx` 1 (as at HEAD); Prettier clean.
- **Trap found while building the after copies:** an Edit whose replacement ended in a space dropped the JSX space in
  `TicketDetails`' "Full name" row (→ knowledge:concerns/ticket-details-jsx-space.md). Block 6 line 2 catches it.
- **Function sizes after:** `ItemCarousel` 49 lines after the folds (58 at HEAD) once `useVisibleIndex` and `pageLayout` move out;
  `TicketCarousel` 83 (88 at HEAD) with `HolderBanner` out (measured on the brief's text after the 2026-11-27 fold,
  Prettier-clean); `HolderLockedBox` 31 (34).
- **Fold of 2026-11-27** (`build/probe-b3fold/`, deleted): the four-case `itemCarousel` file on the brief's
  `ItemCarousel` text: `Tests: 4 passed, 4 total`; with `initialScrollIndex={initialIndex}`: `1 failed, 3 passed`; on
  HEAD's `ItemCarousel`: `4 failed, 4 total`. Brief's new `TicketCarousel` text: Prettier "All matched files use
  Prettier code style!", ESLint `--max-warnings 0` rc 0, function lines 33-115. New block 4: after copy rc 0, HEAD
  rc 1, start fixed at 0 rc 1, provider given `() => undefined` rc 1. Edited block 2 line 3 at HEAD: count 4, rc 0.
  The plan's test text and the brief's `TicketCarousel` text `diff` clean against the files that ran.

## Approval (owner, 2026-11-27)

Answers: "1: a, 2: a, 3: c, 4: a. Then fold the fixes." 1 (a) both banners; 2 (a) O1 and H4 now, English in Greek
until pushed and translated (decision 2 extended to H4 as pressure round 2 proposed); 3 (c) the carousel reopens on
the ticket on screen after every rebuild (the owner first asked which screens count: only screens opened from Order
Details and returned to; going back to Order History destroys it); 4 (a) no second holder save without asking.
Recorded in → knowledge:patterns/design-source-precedence.md. Not yet approval of the plan itself.

## Run log (plan-review, 2026-11-26)

- Lint: one advisory (no labelled `BEFORE:` line in the Goal) and page-density notes; folded (Goal BEFORE line, lines
  shortened), re-run clean; the page folds at line 149.
- Judgment, folded: three page bullets over four lines (split or shortened); the contract tests named no
  risk-checklist area (Phase 1 step 2 names one per file).
- Page-sufficiency test (plan over 400 lines): agent 1 wrote five questions from below the fold and these notes; agent
  2 answered from the page with no tools (the seven Acceptance blocks were given as a one-paragraph summary, not
  verbatim). Gaps found and folded: the test reservation's release, the surfaces with no device check (Reservation
  banner, iOS, products without a suitable order), and the stops for a failed share and for a device-check fix.

## Run log (pressure, 2026-11-26)

- **Codex leg:** skipped in both rounds (`command -v codex` rc=1; CLI not installed). External pass: off. Each round
  ran Claude-only reviewers; no dimension unowned (round 1: four reviewers; round 2: three `code-reviewer`s).
- **Round 1:** 16 folds: delete `build/probe-b3` before the contract run (its copies made block 1 read 11/11 at
  HEAD); `MSYS_NO_PATHCONV=1` on block 1 line 2 (Git Bash turned `/build/` into a Windows path); dots start at 0 and
  step to the start index (the dots library sizes from its mount index); the `getItemLayout` claim reworded; Phase 2
  step 3 geometry and tolerances rewritten; step 5 timing and the blank-card reading; sibling checks this plan retires
  marked (share and holder plans); knowledge target corrected; setup (cdp.js, LogBox, ask for accounts and Teller);
  Release seat sheets on decision 2; (b) answers revise the plan; recipient view named; block 3's card grep split and
  anchored; brief polish; pill and one-line tolerances; baseline rule name; Coverage row verbatim. Rejected: one
  location claim (block numbering). Probed 5. Also corrected two stale refs in
  `docs/knowledge/patterns/design-source-precedence.md`.
- **Round 2:** 15 folds: `ItemCarousel` reads its start once (`useRef`), since `VirtualizedList` re-reads
  `initialScrollIndex` until it has scrolled once to an index above 0 and a polling order never remounts; review covers
  the untracked files; the not-red-at-HEAD stop allows the Reservation-default case; step 2 names failing cases;
  block 2 `-le` (Goal says "or better"); repo-wide tsc line `-le 509`; first-dots assertion in contract case 2;
  block 4 checks the refetch still runs; Baseline row for blocks 3-7; pixel sample points and `mkdir -p
  build/preview-b3`; the H10 stop compares ticket 2's BEFORE x; brief comments fenced; `useHolderSheetHost` JSDoc;
  step 10 refreshes design-source-precedence. Rejected: "no browser tool for Teller" (Claude in Chrome is available).
  Probed 2. Added → knowledge:concerns/ticket-carousel-remount.md.
- **Fix-check** (one fresh `code-reviewer`): 31 of 31 folds pass. Its other points are in the report: no check for
  "read once" (a `initialScrollIndex={initialIndex}` worker passes every gate), step 10's "TicketCarousel 84 lines"
  (the brief's text gives 81: measure before recording), wording nits, and notes staleness (fixed by the main agent).
- **Page:** changed by both rounds; the fold marker is on line 151, one over the 150 budget, after round 2's new
  block 2 line (reported, not trimmed). The plan-review reading test predates these changes.
- **Lint after the last fold:** `VERDICT: PASS` (one NOTE: fold marker on line 151).
- **Evidence (round 1):** `npx jest --listTests` over the four contract paths at HEAD listed only
  `build\probe-b3\__tests__\…` (4); block 1 line 1 at HEAD printed `11/11`. `node -p 'process.argv.slice(1)…'
  /node_modules/ /build/` → `C:/Program Files/Git/node_modules/ | C:/Program Files/Git/build/`; with
  `MSYS_NO_PATHCONV=1` → `/node_modules/ | /build/`; `--listTests` with the ignore: 25 files (4 probe) before, 21 after.
  Dots: scratch jest, folded text 3 passed; without `setCurrentIndex(startRef.current.index)`: 1 failed
  (`currentIndex` 0 vs 2). Split block 3 greps on four fixtures: after 0/0, label line moved 1, `labelColor={undefined}`
  1, HEAD 1/1. ESLint on HEAD text: `TicketCard.tsx` 6 inline styles, `TicketFormField.tsx:90` no-shadow.
- **Evidence (round 2):** blocks 3-7, 16 lines: HEAD all rc 1, after copies all rc 0. Block 4 with
  `onHolderSaved?.();` dropped: count 4, rc 1. `npx tsc --noEmit -p .` at HEAD: `^(src|__tests__)/` = 509; 599 in all
  (85 under `build/`: headcopy 30, probe-b3 55); block 2 line 3 filter = 4. `-le` lines: HEAD rc 0, with an extra
  inline style or two injected tsc lines rc 1; `test "" -le 7` rc 2. Scratch jest: folded `ItemCarousel` with the
  first-dots assertion 3 passed, Prettier and ESLint clean, 49 lines; `useState(initialIndex)` with the new assertion:
  1 failed (with the old test: 3 passed). Reads: `VirtualizedList.js:1614,1620,1634-1659`; `useOrderPolling.ts:229`;
  `OrderDetailsScreen.tsx:284-289`; `useTicketHolderForm.ts:92,221,254`.

## Open review findings

Verdict: NOT READY (pressure, 2026-11-26, plan a2e6979a160f)
- [open] Device-only: does the initial `scrollToIndex` run and emit a scroll event on Android Fabric (else a blank
  card area under "Tickets (2/4)")? Probe in Phase 2 step 5 (uiautomator within 1 s of the skeleton ending) (pressure, 2026-11-26)
- [open] Device-only: blank frames between the skeleton and ticket 2? Probe: `screenrecord` during Phase 2 step 5 (pressure, 2026-11-26)
- [closed] Owner: saved-ticket scope, kept for every rebuild while Order Details is open (incl. focus returns) or used once (pressure, 2026-11-26)
  — answered 3 (c) and folded 2026-11-27; the fix-check failed one added claim ("since the sheet blocks swiping"),
  repaired once by qualifying it; the owner accepted the repair 2026-11-27 ("1: accept").
- [closed] Second fold 2026-11-27 (owner "2: a"): another order loaded into the same screen starts on ticket 1
  (`useCurrentTicket`, keyed on the first ticket's `id`). The fix-check failed it: a shared order clears its tickets
  before every load (`useSharedOrderLoad.ts` `load`), so the first version reset a shared order's refresh to ticket 1;
  and the page's "closed and swiped away from mid-save" read as a pan-down. Repaired once: the hook ignores an empty
  list (`firstTicketId !== undefined &&`), case 1 passes through `show(undefined)`, the page says "closed mid-save
  and swiped to another ticket". Dry run (`build/probe-b3fold3`, deleted): `Tests: 2 passed, 2 total`; no guard
  `1 failed, 1 passed`; no reset `1 failed, 1 passed`; Prettier rc 0, ESLint rc 0, no tsc hit (fold, 2026-11-27)
  — the owner accepted the repair 2026-11-27 ("1. accept").
- [closed] Owner: if Phase 2 repeats, no second holder save without your OK (pressure, 2026-11-26) — folded 2026-11-27
- [closed] Owner: extend page decision 2 to H4 (the holder message is English in Greek until pushed) (pressure, 2026-11-26) — folded 2026-11-27
- [closed] Fix-check: add an `itemCarousel` case pinning "start read once"; record TicketCarousel's measured size, not 84 (pressure, 2026-11-26) — folded 2026-11-27
Verdict: NEEDS REVISION (plan-review, 2026-11-26, plan 074149a347c7)
- [closed] Owner decision 1, banner scope: both banners (recommended) or Order Details only (plan-review, 2026-11-26) — folded 2026-11-27
- [closed] Owner decision 2, O1 now with Greek in English until translated (recommended) or later (plan-review, 2026-11-26) — folded 2026-11-27

## BEFORE on the device (Phase 1 step 1, HEAD `14c1f567`, 2026-11-27)

Samsung `RFGL517Q14Y`, debug build installed 2026-11-25 20:49 (no `android`/`package.json` change since `a4c7bbb1`),
Metro on the working tree at HEAD, account A, English, font scale 1.0. Screenshots in `build/preview-b3/`.

- **Test data changed since batch 2.** All four tickets of 7687682710 now come back with `holderDetailsMissing:
  false`: `VivaTicketsV2.dbo.TicketPerson` has a row for each (226186032-226186035), all created 2026-11-26
  14:27:39.980, first name set, no email; `log.TicketPersons_Update` has no row for TicketsRequest 58997385 (node 04,
  2026-11-27 14:33). Not done by this batch. Account A's only Kiosk Test order with a pending ticket is 5436580554
  (2 tickets; ticket 2, id 226171181, pending). The holder-look BEFORE below comes from that ticket; nothing saved.
- **Products:** none of the 34 orders in the app's orders store has two or more products (block 1's first
  `itemCarousel` case is the only proof).
- **7687682710 ticket 1 (ready):** "Full Name George Matikas" row [68,894][1013,959]; card edge `#ffffff` at x 45-47,
  y 926 (`10-o768-t1.png`).
- **H10:** on ticket 4, pull-to-refresh → skeleton → ticket 1 (barcode 6106805362) under "Tickets (1/4)" at 1 s and
  7 s (`12-`, `13-`): the reset reproduces, the stale counter of batch 1 does not. Ticket 2's "Full Name" row left x
  68 (`14-o768-t2.png`).
- **5305818380:** ticket 2 "Shared with George2 M." card edge `#01e6ff` at x 45-46 and 1033-1034 (x 47 `#31ebff`
  blend), y 939; its row sits at [70,907] (border and pill shift it); ticket 1 edge `#ffffff` (`20-`, `21-`).
- **5436580554 ticket 2 (pending, `32-o543-t2.png`):** "Tickets (2/2)" with "Holder details needed" [608,817][1012,874];
  "Full Name -" [68,1208][1013,1273]; lock text [190,1814][892,1934]; "Fill in details" button [79,1991][1001,2103]
  (no box: x 46, y 1700 `#ffffff`); card edge `#ffffff` (y 1240). Banner fill `#fff4e5`, border `#f5c26b`, outer edges
  x 45, y 498-766; title node top 534 (36px, 13dp inside), left 92 (47px, 17dp inside).
- **H8 at `wm density 600` (`33-o543-t2-d600.png`):** the tag stays on one line ([513,1130][1046,1206], 76px), but the
  pill runs to x 1075 while the card ends at 1019: 56px (15dp) past the margin. The preview run's wrap does not
  reproduce on this "(2/2)" header; Phase 2 grades one line, "…", and the pill inside x 1019. After `wm density reset`
  the layout kept the 600 sizes until a force-stop and relaunch.
- **H4:** holder sheet, Email `abc`, Save: "Invalid email address." (with a full stop: the English text Transifex
  serves); typing on: still shown (`42-`, `43-`). Closed by the backdrop, nothing saved.
- **Pending share:** 7687682710 ticket 3 (barcode 1879464341) shared by email to account B, 14:45. Header "Shared, not
  accepted yet" in plain teal (`#06a5b6` on the text), no pill (`#f3f6f9` around it); card edge `#ffffff`
  (`56-o768-t3-pending.png`).

## Phase 1 run (2026-11-27)

- Step 2: block 1 line 1 at HEAD `1/6` (rc 1); `ticketLabel` and `currentTicket` "Cannot find module"; `itemCarousel`
  4 of 4 failed; `ticketFormField` case 2 failed ("Invalid email address"), the Reservation default passed.
- Step 3: Subagent 1 followed all 16 steps; Done-when `Tests: 13 passed, 13 total`. It did not run the red proofs;
  instead the main agent checked that `ticketLabel.ts`, `ItemCarousel.tsx`, `useCurrentTicket.ts` and
  `TicketCarousel.tsx` equal the brief's text byte for byte (CRLF aside), the texts the planning dry runs mutated.
- Step 4: blocks 1-7 green under `sh -ex`: 13/13; suite `true 132 132`; ESLint clean set rc 0; dirty set 7 ≤ 7;
  tsc in these files 4 ≤ 4; repo tsc 509 ≤ 509; Prettier clean; every block 3-7 line rc 0. `code-reviewer`: no
  findings; two open items (the blank frame, below; a background tab seeing another order resets to ticket 1, same
  as HEAD, → knowledge:concerns/ticket-carousel-remount.md) and five suggestions, none taken (unused `flatListRef`
  kept from HEAD; `TicketLabel` could reuse `OwnerLabel`; the counter could clamp before the mount report; a JSDoc
  wrap; keying the reset on the route's order id). No code change after the review, so no confirming review.

## Phase 2 (AFTER, 2026-11-27)

Test data: the owner approved a new Kiosk Test order (4 × 1.00€, owner's CVV): **3565554037** (content id
`60451d02-0c00-43be-acee-b50f00dc40e8`), all four tickets pending. Its ticket 3 was shared by email to account B
(pending); its ticket 2 got the batch's only holder save. Screenshots `build/preview-b3/6*`-`10*`.

- **Step 0:** blocks 3-7 ran on the tree Metro serves; `curl -X POST localhost:8081/reload`.
- **Step 1:** 3565554037 ticket 1: holder pill `#fee7c4`, text `#6a4a1b`, pill x 586-1034, y 846-924 around text
  [608,857][1012,914] (padding 22/11 px = 8/4 dp); card edge `#fee7c4` at x 45-46. Ticket 3 (pending share over the
  holder label): pill `#e6fdff`, text `#00616b`, same 4/8 padding; edge `#e6fdff`. 7687682710 ticket 3 (pending,
  ready): pill and edge `#e6fdff`. 5305818380: ticket 2 edge `#01e6ff` (as BEFORE), ticket 1 `#ffffff`. Send tickets
  step 2 on 7687682710: ticket 3's row pill `#e6fdff` (`93-o768-step2.png`).
- **Step 2 (H8):** density 600: tag text [504,1183][990,1258] (one line), "Holder details nee…", pill ends at x 1019 =
  the card's right edge (BEFORE 1075, 56 px past it) (`74-new-t1-d600.png`).
- **Step 3 (H5, H6):** lock box border `#edf1f6` on all four sides, outer x 70-1009, y 1094-1601; "Fill in details"
  button [118,1442][962,1554]: 48 px inside each side. Order Details banner fill `#fff7ec`, border `#fcb041`, outer
  top 498 / left 45; title node at 545 / 92 (47 px, 17 dp; BEFORE 36 px top); title-to-text gap 23 px (8 dp). The
  Reservation banner "Pay now, add details later" (seen in the purchase): fill `#fff7ec`, border `#fcb041`
  (`65-reservation.png`).
- **Step 4 (H4):** `abc`, Save: "Enter a valid email address."; typing on: still shown; `abc@x.co`: cleared. Closed by
  the backdrop. Side finding: after hiding the keyboard with Back and tapping the same field, typed text came out
  reversed, at HEAD too (`CustomField` forces the Android selection to 0, → knowledge:concerns/custom-field-android-cursor.md).
- **Step 5 (H10):** ticket 2: TestB3 / Probe / account A's email → Save. The save took over 18 s (spinner in every
  frame of the 18 s loop), so the snackbar was not captured; the screen recording (`b3save.mp4`) could not be
  decoded here (no ffmpeg; Chrome froze on screenshots of it). After the rebuild: "Tickets (2/4)", "Full name TestB
  Probe" (the payload keeps letters only, `reservationPayloadUtils.ts:16`) at x 68 = BEFORE's ticket-2 x, barcode
  5965505475, second dot active, first and third the same size, fourth smaller. Pull-to-refresh: still ticket 2.
  From ticket 4, pull-to-refresh: "Tickets (4/4)" (a swipe back gave ticket 3's share label; BEFORE went to ticket
  1). Ticket 3 → event page → Back: "Tickets (3/4)". Swiping 2 → 1 → 2: the counter follows. Frame sampling: one
  frame between skeleton and card with the carousel area blank when reopening on ticket 2 (`101-refresh-t2-f5.png`);
  none from ticket 1 (`102-*`) (→ knowledge:concerns/ticket-carousel-remount.md).
- **Step 6 (products):** no order with two or more products (34 orders checked); `itemCarousel` case 1 only.
- **Step 7 (Reservation H4 default): not run.** Preview Teller's "Στοιχεία Εισιτηρίου" tab answers 500
  (`POST /web/play/loadcontrol?playId=131952&controlName=personcustomdetails`), so "after purchase" could not be
  switched off, and with it on the Kiosk Test reservation shows no holder fields. The default stays proven by
  `ticketFormField` case 1 only. Nothing was changed in Teller; no reservation left open.
- **Step 8 (O1):** "Full name George Matikas" with the space (`60-after-o768-t1.png`).
- **Step 9 (Transifex):** `npx txjs-cli push src/ --dry-run --verbose` (no credentials): 479 files, 780 phrases,
  including "Full name" and "Enter a valid email address."; nothing pushed.
- **Also:** the app lost its sign-in once after several force-stops (no tokens; share status "guest"); the owner
  signed in again. Cause not investigated.
