# Fix: preview-run batch 3, ticket card, labels and holder card (S4, S5, H7, H8, H5, H6, H10, H4, O1)

> status: approved 2026-11-27 — earlier review verdicts out of date; the fix-checks of 2026-11-27 replaced a re-review
> scope: confirmed 2026-11-26 — "Fix batch 3 of the preview-run issues (S4, S5, H7, H8, H5, H6, H10, H4, O1)
> on release/1.6.0" (owner's decisions in `docs/handoffs/2026-11-25-preview-run-fixes.md`, batch 3, and
> `docs/knowledge/patterns/design-source-precedence.md`)

## Problem
Batch 3 of the preview device run (→ knowledge:concerns/preview-device-run-2026-11-25.md); the owner's rulings put the
prototype (`docs/design/prototype.html`) over Figma and D7. Order Details and Send tickets are in use on preview now.

| # | What is wrong, and the evidence | Cost of doing nothing |
| --- | --- | --- |
| S4 | "Shared, not accepted yet" is plain teal semibold text (`sendTickets/ShareLabel.tsx`, `pendingText`); the prototype draws every label as a pill. | Two share states that look unrelated. |
| S5, H7 | Only accepted shares get a card border: `ItemCard` takes a boolean `isHighlighted` that `TicketCarousel` sets for `accepted` only. | Pending-share and holder-missing cards look ready. |
| H8 | "Holder details needed" (`TicketTitle.tsx`, `HolderTag`): padding 2/8, no line limit, so it wraps in a narrow row. | A two-line tag that pushes the header down. |
| H5 | `holder/HolderLockedBox.tsx`: lock and text float in a 105-high area; "Fill in details" sits outside, under it. | Lock area unlike the design. |
| H6 | `WarningBanner.tsx` uses Figma's `#fff4e5` / `#f5c26b`, padding 12/16, gap 4, text `darkBlue[500]`. | Banner off the theme colours. |
| H10 | After a holder save the refetch shows the skeleton, `ItemCarousel` remounts at ticket 1 (accepted risk in `PLAN-ticket-holder-after-purchase.md`), and batch 1 saw "ticket 1 under (4/4)": the counter went stale too. | The user loses the ticket just saved; a wrong counter. |
| H4 | The holder sheet says "Invalid email address" (`useTicketHolderForm.ts` `holderMessages`, and `TicketFormField`'s own rule for the re-check while typing). | Holder and Send tickets word the same error differently. |
| O1 | `TicketDetails.tsx` labels the holder row "Full Name". | Capitalised unlike every other row. |

Handoff corrected (notes): "Enter a valid email address." was never pushed; `WarningBanner` also serves the Reservation.

## Goal
- **Observables:**
  - Block 1: the four contract test files pass 13 of 13 and fail at HEAD (5 of 6 cases red, two suites cannot load);
    the jest suite without `App.test.tsx` passes with at least 132 tests.
  - Block 2: HEAD counts or better: written files' ESLint, tsc, Prettier (clean set clean, 7, 4); repo tsc (509).
  - Device, AFTER in Phase 2 against Phase 1's BEFORE (Samsung, uiautomator bounds, screenshots, pixel colours):
    - S4, S5, H7: a pending-share card shows a `#e6fdff` pill and a `#e6fdff` border; a holder-missing card a
      `#fee7c4` border; the accepted card keeps cyan; a ready unshared card has no border.
    - H8: at `wm density 600` the holder tag is one line ending in "…" (wraps at HEAD).
    - H5, H6: the lock box has a `#edf1f6` border with "Fill in details" inside; the banner is `#fff7ec` / `#fcb041`.
    - H10: saving ticket 2 leaves the carousel on ticket 2, aligned like ticket 1, under "Tickets (2/4)", and
      "Details saved. Your ticket is ready." shows; after a swipe to ticket 4, a pull-to-refresh reopens on ticket 4.
    - H4: the holder sheet says "Enter a valid email address." on Save and while typing; a Kiosk Test reservation's
      holder form still says "Invalid email address". O1: the row reads "Full name".
  - BEFORE: at HEAD, Phase 1 step 1 records each symptom on the device, block 1 is red (step 2) and every line of
    blocks 3-7 exits 1 (Baseline table).
- **Artifacts:** `src/screens/OrderDetails/helpers/ticketLabel.ts` (`getTicketLabel`, `TICKET_LABEL_COLORS`,
  `labelBorderColor`); `src/screens/OrderDetails/hooks/useCurrentTicket.ts`; `ItemCarousel` `initialIndex`; `ItemCard`
  `labelColor`; `TicketFormField` `invalidEmailMessage`.
- **Wiring:** blocks 3-6 grep each consumer (carousel border and start, card, title, pill, lock box, banner, holder
  sheet, details row); block 7 proves the retired forms are gone.

## What you are approving
- **Labels and borders (S4, S5, H7, H8):** one helper, `getTicketLabel`, picks the label (share over holder, as today)
  for the header pill and the card border; one colour table drives both. The label border stays last, over the
  cancelled, pending and delayed borders, as the accepted border does today.
- **Pills:** pending `#e6fdff` / `#00616b`, also in Send tickets step 2 rows (same component, as in the prototype);
  the holder tag gets padding 4/8, one line, "…".
- **Lock box (H5):** `#edf1f6` border, radius 8, padding 24/16/16, lock, text and "Fill in details" inside (gap 16 above
  the button: the prototype's gap 8 plus its margin 8). The fixed 105 height and 249 text width go (prototype).
- **Banner (H6):** orange 50 / 500, padding 16, gap 8, title and text `#0d0c1c` (the prototype's banner text inherits
  that ink; your ruling names the title). `body2` stays.
- **Carousel start (H10):** `ItemCarousel` gets `initialIndex` (default 0: products unchanged) and reports it on mount,
  so the counter matches. Each item becomes one snap page wide (16 left padding, no header or separators; same
  positions on screen), so a start index lands on its page.
- **Where it reopens (your answer 3 c):** after any rebuild (holder save, pull-to-refresh, return to the screen, a
  shared order's refresh) the ticket carousel reopens on the ticket that was on screen: after a save, the saved one,
  unless it was closed mid-save and swiped to another ticket. Another order in the same screen starts on ticket 1.
- **Email message (H4):** `TicketFormField` gets `invalidEmailMessage`, default "Invalid email address" (Reservation
  unchanged); the holder sheet passes "Enter a valid email address." and uses it on Save. **O1:** "Full name".
- No new user-facing text besides "Full name"; JS only; Prettier formats `TicketCard`, `TicketTitle`, `TicketDetails`,
  `TicketFormField`. Then the main agent notes your ruling under D7, marks the checks this retires in the share and
  holder plans, updates knowledge and the handoff, lists what a Transifex push would send, asks you; never pushes.

`Yours to decide:` none left. Answered 2026-11-27: 1 (a) both banners change (the Reservation's "Pay now, add details
later" too); 2 (a) O1 and H4 change now, so Greek shows "Full name" (ticket cards, Send tickets step 2, PDF and Release
seat sheets) and the holder email message in English until pushed and translated; 3 (c) reopen on the ticket on
screen; 4 (a) no second holder save without asking you.

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Subagent 1 — ticket card | `software-engineer` | `src/screens/OrderDetails/helpers/ticketLabel.ts`, `src/components/ItemCard.tsx`, `src/components/ItemCarousel.tsx`, `src/components/WarningBanner.tsx`, `src/screens/OrderDetails/TicketCarousel.tsx`, `src/screens/OrderDetails/hooks/useCurrentTicket.ts`, `src/screens/OrderDetails/TicketCard.tsx`, `src/screens/OrderDetails/TicketTitle.tsx`, `src/screens/OrderDetails/TicketDetails.tsx`, `src/screens/OrderDetails/sendTickets/ShareLabel.tsx`, `src/screens/OrderDetails/sendTickets/useShareStatus.ts`, `src/screens/OrderDetails/holder/HolderLockedBox.tsx`, `src/screens/OrderDetails/holder/useTicketHolderForm.ts`, `src/screens/OrderDetails/holder/TicketHolderSheet.tsx`, `src/screens/Reservation/TicketFormField.tsx` | the four contract tests, `src/helpers/ticketShareRules.ts`, `holder/HolderSheetContext.tsx`, `holder/HolderSheetProvider.tsx` (unchanged), `src/theme/index.ts` | `docs/plans/briefs/preview-fixes-3-ticket-card/phase-1/s1-ticket-card.md` |
| Main agent | — | `__tests__/ticketLabel.test.ts`, `__tests__/itemCarousel.test.tsx`, `__tests__/ticketFormField.test.tsx`, `__tests__/currentTicket.test.tsx`, `docs/plans/DESIGN-share-tickets.md` (D7 note), `docs/plans/PLAN-share-tickets.md` and `docs/plans/PLAN-ticket-holder-after-purchase.md` (superseded notes, Phase 2 step 10), `docs/knowledge/**`, `docs/plans/NOTES-preview-fixes-3-ticket-card.md`, `docs/handoffs/2026-11-25-preview-run-fixes.md`; review and device-check fixes in Subagent 1's files only, after it reports | `docs/design/prototype.html` | — |

NO FILE OVERLAP between subagents confirmed. One subagent: small edits in 15 files around one helper (grouped, not one
per issue). Batch 4 edits `SelectTicketRow.tsx` and other Send tickets files after this; batch 2's files are committed.

Order: BEFORE on the device; contract tests red (main agent); Subagent 1; blocks 1-7 and review; Phase 2. Only the main
agent commits: plan, notes, brief and the planning knowledge at approval; after Phase 2 `fix [ticket card]` (15 files,
4 tests), `docs [knowledge]` (knowledge, notes, D7 and sibling-plan notes). Never `.env`, the handoff, `docs/design/`.

## Risks and stop conditions
- **H10 mechanism (not settled by reading).** RN 0.81 holds viewability back until a scroll event when it starts past
  item 0, and scrolls to the cell's own offset. Stop if, after the save or a refresh, the carousel is not on the ticket
  that was on screen, its "Full name" row sits over 3px off its BEFORE x, or the counter disagrees with the card.
- **Shared components.** `ItemCarousel` (products), `ItemCard` (products), `TicketFormField` (Reservation),
  `WarningBanner` (Reservation), `ShareLabel` (step 2). Stop if the products carousel does not open on item 1, or a
  Reservation field says the holder message. A recipient's locked ticket gets the box and border too, not on device.
- **Greek:** "Full name" and "Enter a valid email address." stay English until pushed and translated. **Not on the
  device** (the report says so): iOS (no Mac), the Reservation banner, products if no order has two or more.
- **Data (Kiosk Test only).** An email share of order 7687682710's ticket 3 to account B (pending, never accepted);
  one holder save, ticket 2 of that order (no other without asking you); one 1-ticket reservation, released at once.
- **Settings.** Teller: Kiosk Test "after purchase" off, then back on; phone density, then reset. No purchase, no CVV.
- Stop if the pending share fails, a contract case but the Reservation default (positive control) passes at HEAD or
  that default fails, or the Teller switch cannot be put back. A device check needing a code change pauses Phase 2:
  fix in Subagent 1's files only, then blocks 1-7, one confirming review, Phase 2 again; another file's fix is reported.

## Proof
Main agent: blocks 1-7 (Git Bash, repo root; `sh -ex` names a failing line), `code-reviewer`, one confirming review.

### Acceptance
```sh
test "$(npx jest --ci --json __tests__/ticketLabel.test.ts __tests__/itemCarousel.test.tsx __tests__/ticketFormField.test.tsx __tests__/currentTicket.test.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.numPassedTests+'/'+r.numTotalTests")" = 13/13
test "$(MSYS_NO_PATHCONV=1 npx jest --ci --json --testPathIgnorePatterns /node_modules/ /build/ __tests__/App.test.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.success&&r.numTotalTests>=132")" = true
```
```sh
npx eslint --max-warnings 0 src/screens/OrderDetails/helpers/ticketLabel.ts src/components/ItemCard.tsx src/components/ItemCarousel.tsx src/components/WarningBanner.tsx src/screens/OrderDetails/TicketCarousel.tsx src/screens/OrderDetails/TicketTitle.tsx src/screens/OrderDetails/TicketDetails.tsx src/screens/OrderDetails/sendTickets/ShareLabel.tsx src/screens/OrderDetails/sendTickets/useShareStatus.ts src/screens/OrderDetails/holder/HolderLockedBox.tsx src/screens/OrderDetails/holder/useTicketHolderForm.ts src/screens/OrderDetails/holder/TicketHolderSheet.tsx src/screens/OrderDetails/hooks/useCurrentTicket.ts __tests__/ticketLabel.test.ts __tests__/itemCarousel.test.tsx __tests__/ticketFormField.test.tsx __tests__/currentTicket.test.tsx
test "$(npx eslint -f compact src/screens/OrderDetails/TicketCard.tsx src/screens/Reservation/TicketFormField.tsx | rg -c ', (Error|Warning) - ')" -le 7
test "$(npx tsc --noEmit -p . | rg -c '^(src/components/(ItemCard|ItemCarousel|WarningBanner)\.tsx|src/screens/OrderDetails/(TicketCarousel|TicketCard|TicketTitle|TicketDetails)\.tsx|src/screens/OrderDetails/helpers/ticketLabel\.ts|src/screens/OrderDetails/sendTickets/(ShareLabel\.tsx|useShareStatus\.ts)|src/screens/OrderDetails/holder/(HolderLockedBox|TicketHolderSheet)\.tsx|src/screens/OrderDetails/holder/useTicketHolderForm\.ts|src/screens/OrderDetails/hooks/useCurrentTicket\.ts|src/screens/Reservation/TicketFormField\.tsx|__tests__/(ticketLabel|itemCarousel|ticketFormField|currentTicket)\.test\.tsx?)\(')" -le 4
test "$(npx tsc --noEmit -p . | rg -c '^(src|__tests__)/')" -le 509
npx prettier --check --end-of-line auto src/screens/OrderDetails/helpers/ticketLabel.ts src/components/ItemCard.tsx src/components/ItemCarousel.tsx src/components/WarningBanner.tsx src/screens/OrderDetails/TicketCarousel.tsx src/screens/OrderDetails/TicketCard.tsx src/screens/OrderDetails/TicketTitle.tsx src/screens/OrderDetails/TicketDetails.tsx src/screens/OrderDetails/sendTickets/ShareLabel.tsx src/screens/OrderDetails/sendTickets/useShareStatus.ts src/screens/OrderDetails/holder/HolderLockedBox.tsx src/screens/OrderDetails/holder/useTicketHolderForm.ts src/screens/OrderDetails/holder/TicketHolderSheet.tsx src/screens/OrderDetails/hooks/useCurrentTicket.ts src/screens/Reservation/TicketFormField.tsx __tests__/ticketLabel.test.ts __tests__/itemCarousel.test.tsx __tests__/ticketFormField.test.tsx __tests__/currentTicket.test.tsx
```
```sh
rg -q 'labelColor=\{labelBorderColor\(getTicketLabel\(ticket, shareStatus\)\)\}' src/screens/OrderDetails/TicketCarousel.tsx
rg -q 'labelColor=\{labelColor\}' src/screens/OrderDetails/TicketCard.tsx
rg -U -q 'styles\.delayedContainer,\s*labelColor \? \[styles\.labelledContainer, \{ borderColor: labelColor \}\] : undefined,\s*minHeight' src/components/ItemCard.tsx
test "$(rg -c "getTicketLabel\(tickets\[currentTicket - 1\], useShareStatusValue\(\)\)|label\?\.kind === 'holder' \? <HolderTag key=\"holder\" /> : label \? <ShareLabel key=\"share\" \{\.\.\.label\} /> : null|<Text style=\{styles\.holderTagText\} numberOfLines=\{1\}>" src/screens/OrderDetails/TicketTitle.tsx)" = 3
rg -U -q 'holderTag: \{\s*flexShrink: 1,\s*backgroundColor: TICKET_LABEL_COLORS\.holder\.background,\s*borderRadius: 4,\s*paddingHorizontal: 8,\s*paddingVertical: 4,\s*\},\s*holderTagText: \{\s*fontFamily: Theme\.fonts\.fontFamily\.normal,\s*fontSize: Theme\.fonts\.fontSize\.caption,\s*color: TICKET_LABEL_COLORS\.holder\.text,' src/screens/OrderDetails/TicketTitle.tsx
test "$(rg -c 'const colors = TICKET_LABEL_COLORS\[kind\];|<View style=\{\[styles\.pill, \{ backgroundColor: colors\.background \}\]\}>|<Text style=\{\[styles\.pillText, \{ color: colors\.text \}\]\} numberOfLines=\{1\}>' src/screens/OrderDetails/sendTickets/ShareLabel.tsx)" = 3
```
```sh
test "$(rg -c 'const startIndex = Math\.min\(currentTicket, tickets\.length\) - 1;|initialIndex=\{startIndex\}|<HolderSheetProvider onSaved=\{onHolderSaved\}>|useCurrentTicket\(tickets\[0\]\?\.id\)' src/screens/OrderDetails/TicketCarousel.tsx)" = 4
```
```sh
rg -U -q 'lockBox: \{\s*borderWidth: 1,\s*borderColor: Theme\.colors\.grey\[500\],\s*borderRadius: 8,\s*paddingTop: 24,\s*paddingHorizontal: 16,\s*paddingBottom: 16,\s*alignItems: .center.,' src/screens/OrderDetails/holder/HolderLockedBox.tsx
rg -U -q '<View style=\{styles\.lockBox\}>\s*<HolderLock width=\{32\} height=\{32\} />\s*<Spacer spacing=\{8\} />\s*<Text style=\{styles\.text\}>[^\n]*</Text>\s*\{holderSheet \? \(\s*<>\s*<Spacer spacing=\{16\} />\s*<PrimaryButton' src/screens/OrderDetails/holder/HolderLockedBox.tsx
rg -U -q 'container: \{\s*backgroundColor: Theme\.colors\.orange\[50\],\s*borderWidth: 1,\s*borderColor: Theme\.colors\.orange\[500\],\s*borderRadius: 8,\s*padding: 16,\s*gap: 8,' src/components/WarningBanner.tsx
test "$(rg -c 'color: Theme\.colors\.darkBlue\[900\],' src/components/WarningBanner.tsx)" = 2
```
```sh
test "$(rg -l "invalidEmailMessage=\{t\('Enter a valid email address\.'\)\}|invalidEmail: t\('Enter a valid email address\.'\)," src/screens/OrderDetails/holder | wc -l)" -eq 2
rg -q "\{t\('Full name'\)\}\{' '\}" src/screens/OrderDetails/TicketDetails.tsx
```
```sh
rc=0; rg -q "isHighlighted|useOwnerLabel|#fff4e5|#f5c26b|'Full Name'" src || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'lockedArea|buttonContainer|minHeight: 105|width: 249' src/screens/OrderDetails/holder/HolderLockedBox.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'Invalid email address' src/screens/OrderDetails/holder || rc=$?; test "$rc" -eq 1
```

## Left out, and references
- Unchanged: `ProductCard`, `ProductCarousel`, `SelectTicketRow` (batch 4), `ReservationForm`. No Transifex push.
- `TicketCard` (over the function cap) gets only the prop rename; its 6 inline-style warnings and 1 tsc error stay.
- H2, H9, the Back button (X2), iOS spacing; batches 4-5. Probes, baselines, dry runs: the notes file.

<!-- approver-page-end -->

## Phase 1 — Implementation
### Baseline (observed at 18fde505)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest, contracts | block 1, line 1 | Git Bash, Windows | the four files do not exist at HEAD; dry run on HEAD copies: 5 of 6 cases red, `ticketLabel` and `currentTicket` cannot load (the `itemCarousel` file of 2026-11-27: 4 of 4 red on HEAD's `ItemCarousel`). A planning probe under `build/probe-b3*` with its own `__tests__` makes the line read its copies, so step 2 deletes any first |
| jest, suite | block 1, line 2 | Git Bash, Windows | success, 21 suites, 119 tests (`App.test.tsx` cannot load, → knowledge:concerns/jest-untransformed-esm-native-modules.md); the 13 new cases make 132. `MSYS_NO_PATHCONV=1` is needed: Git Bash rewrites `/build/` to `C:/Program Files/Git/build/`, which ignores nothing (`--listTests`: 25 files without it, 4 of them `build/probe-b3`; 21 with it) |
| eslint, clean set | block 2, line 1 | Git Bash, Windows | 3 findings today in files that must end clean: `ItemCarousel.tsx` 2 (unused `StyleSheet`, nested separator component), `TicketCarousel.tsx` 1 (inline banner style); the brief's text removes all three; the rest clean |
| eslint, dirty set | block 2, line 2 | Git Bash, Windows | 7: `TicketCard.tsx` 6 inline styles, `TicketFormField.tsx` 1 `@typescript-eslint/no-shadow` (untouched lines); re-run on HEAD text with `--stdin-filename`, same 7 |
| tsc | block 2, line 3 | Git Bash, Windows | exit 2, 544 total (514 repo, 30 in `build/headcopy/`, hence the `^` anchor); 4 in these files (`TicketCard` 1, `TicketDetails` 3) |
| tsc, all of `src/` | block 2, line 4 | Git Bash, Windows | 509 lines start `src/`, none `__tests__/`; the repo's other 5 are `App.tsx`, `InitializationWrapper.tsx` and 3 in `react-native-animated-dots-carousel`'s source. It catches an error the change causes in a consumer the line 3 filter does not name (`ProductCarousel`, `ProductCard`, `SelectTicketRow`, `ReservationForm`, `ReservationTicketInformation`, `SharedOrderScreen`) |
| prettier | block 2, line 5 | Git Bash, Windows | `TicketCard`, `TicketTitle`, `TicketDetails`, `TicketFormField` unformatted; the brief formats them |
| wiring greps | blocks 3-7, 16 lines | Git Bash, Windows | each exits 1 at HEAD and 0 on Prettier-formatted copies of the brief's text (re-run 2026-11-26) |

Blocks 3-7 grade edits the work makes: each line exits 1 at HEAD and 0 on Prettier-formatted copies with the brief's
text; plausible-wrong copies each exit 1 (notes, Dry runs), block 4's included: a start fixed at 0, and a provider that
no longer gets `onHolderSaved` (no refetch after a save). They read text; Phase 2 proves the look.

1. **BEFORE on the device (main agent).** Setup as Phase 2. App in English, account A. Then:
   - **Order 7687682710, ticket 1** (holder missing): screenshot; bounds of "Holder details needed", the
     "Available once…" text, "Fill in details" and the "Full Name -" row; pixel colour (probe below) of the banner's
     fill and border and of the card's edge beside the row (white at HEAD).
   - **Pending share.** Manage your order → Send tickets → Share → select ticket 3 only → Continue → Send by email:
     account B's address → Share. Never press Back with a sheet open (X2: it also pops Order Details); close by
     tapping outside. Ticket 3 must show "Shared, not accepted yet": screenshot and the card edge's pixel colour.
     Stop and report if the share fails.
   - **Order 5305818380:** ticket 2 ("Shared with George2 M.") card edge colour (cyan at HEAD) and ticket 1 (no
     label) edge colour.
   - **H8.** `adb shell wm density 600`; reopen 7687682710 ticket 1: bounds of the tag's text (two lines at HEAD:
     height above 100px); screenshot; `adb shell wm density reset`.
   - **H10.** On 7687682710 swipe to ticket 4, pull to refresh: record which ticket shows and the "Tickets (x/4)"
     text after the skeleton. Then swipe to ticket 2 and record the "Full Name -" row's left x (the aligned value).
   - **H4.** Ticket 1 → "Fill in details": type `abc` in Email, tap Save: "Invalid email address"; type `d`: still
     there. Close by tapping the backdrop; never Save.
   - **Products.** Look through account A's orders (read only) for one with two or more products; note it, or note
     that none exists (then block 1's first `itemCarousel` case is the only proof).
   Screenshots under the git-ignored `build/preview-b3/`, numbers in the notes file under a dated heading. A symptom
   that does not show at HEAD is reported as such.
2. **Contracts, red (main agent).** First `rm -rf build/probe-b3*`: a planning probe there has its own `__tests__`,
   jest's positional paths match them too, and block 1's first line would then read the probe's copies (twice the
   tests once the work lands). Then write the four files exactly as `### Contract tests (exact text)`. Run block 1's
   first line: expect it to fail. Then run `npx jest --ci` on the same four paths (no `--json`: it names each failing case)
   and record per file which cases fail (dry run: `ticketLabel` and `currentTicket` cannot load; of the 6 cases that run, 5 fail and
   `ticketFormField`'s Reservation default passes, the positive control the Risks name).
   Risk-checklist areas: external data shape (`ticketLabel`: server flags, a null share status, a cancelled ticket);
   lifecycle (`itemCarousel`: the start read once on mount and reported, a later start ignored; `currentTicket`: the
   ticket on screen kept for the same order, reset for another); configuration
   propagation (`ticketFormField`: the caller's message, else the default).
3. **Implement (Subagent 1).** Spawn `software-engineer` with the Rule 5 preamble and its brief path. Its check is
   the brief's Done-when, with one Red proof per test.
4. **Gates.** Blocks 1-7. Then a read-only `code-reviewer` over `git diff` plus the six new files it does not show
   (untracked: `helpers/ticketLabel.ts`, `hooks/useCurrentTicket.ts` and the four tests); fix every finding, re-run the
   blocks, one confirming review.

### Contract tests (exact text)

Dry run 2026-11-26 (notes, Dry runs; the four files then included `holderSheetProvider`, since dropped): 11 of 11
pass on the brief's text; ESLint and Prettier clean; no tsc error.
After the dots change to the brief's `ItemCarousel` text (same day): `itemCarousel` 3 of 3 in a scratch copy, ESLint
and Prettier clean on that text; without its `setCurrentIndex(startRef.current.index)` line case 2 fails
(`currentIndex` 0, expected 2). Round 2 (same day, scratch copy): with the start read once
(`useRef(initialIndex).current`) and case 2's first-dots assertion, 3 of 3, ESLint and Prettier clean, `ItemCarousel`
49 lines; `useState(initialIndex)` in `useVisibleIndex` turns case 2 red, where it passed before that assertion.
Fold of 2026-11-27 (owner's answer 3 (c); `build/probe-b3fold`, deleted): `holderSheetProvider` dropped (no provider
change); `itemCarousel` gains case 4 (start read once): 4 of 4 on the brief's text, 4 of 4 red on HEAD's
`ItemCarousel`, and `initialScrollIndex={initialIndex}` (the live prop) turns case 4 red; ESLint and Prettier clean.
Second fold (owner, 2026-11-27, reset per order), repaired after its fix-check (an empty list keeps the position, since
a shared order clears before each load; `build/probe-b3fold3`, deleted): `currentTicket` 2 of 2 on the texts extracted
from this plan and the brief; without the `firstTicketId !== undefined &&` guard case 1 fails, without
`setCurrentTicket(1)` case 2 fails; at HEAD it cannot load; ESLint, Prettier and tsc clean.

**`__tests__/ticketLabel.test.ts`**
```ts
import { TICKET_LABEL_COLORS, getTicketLabel, labelBorderColor } from '../src/screens/OrderDetails/helpers/ticketLabel';
import type { OrderTicket, TicketStatus } from '../src/types/orderDetails';
import type { ShareStatus, ShareTicketState } from '../src/types/ticketShares';

const ticket = (holderDetailsMissing: boolean, status: TicketStatus = 'CO') =>
  ({ id: 1, status, holderDetailsMissing } as OrderTicket);

const shared = (state: ShareTicketState): ShareStatus => ({
  canShare: true,
  reason: null,
  isSignedIn: true,
  tickets: [{ id: '1', state, recipientName: state === 'accepted' ? 'Maria P.' : null }],
});

test('a share label wins over the holder label', () => {
  expect(getTicketLabel(ticket(true), shared('pending'))).toEqual({ kind: 'pending' });
  expect(getTicketLabel(ticket(true), shared('accepted'))).toEqual({ kind: 'accepted', name: 'Maria P.' });
});

test('a ticket missing holder details that is not shared gets the holder label', () => {
  expect(getTicketLabel(ticket(true), shared('available'))).toEqual({ kind: 'holder' });
  expect(getTicketLabel(ticket(true), null)).toEqual({ kind: 'holder' });
});

test('a ready ticket that is not shared, a cancelled ticket and no ticket get no label', () => {
  expect(getTicketLabel(ticket(false), shared('available'))).toBeNull();
  expect(getTicketLabel(ticket(false), null)).toBeNull();
  expect(getTicketLabel(ticket(false, 'CN'), shared('accepted'))).toBeNull();
  expect(getTicketLabel(undefined, null)).toBeNull();
});

test('each label has the prototype pill colours', () => {
  expect(TICKET_LABEL_COLORS).toEqual({
    accepted: { background: '#01e6ff', text: '#0d0c1c' },
    pending: { background: '#e6fdff', text: '#00616b' },
    holder: { background: '#fee7c4', text: '#6a4a1b' },
  });
});

test("a labelled card's border is its label's pill colour, and an unlabelled card has none", () => {
  expect(labelBorderColor({ kind: 'accepted', name: 'Maria P.' })).toBe('#01e6ff');
  expect(labelBorderColor({ kind: 'pending' })).toBe('#e6fdff');
  expect(labelBorderColor({ kind: 'holder' })).toBe('#fee7c4');
  expect(labelBorderColor(null)).toBeUndefined();
});
```

**`__tests__/itemCarousel.test.tsx`**
```tsx
import React from 'react';
import { Dimensions, FlatList, StyleSheet, Text } from 'react-native';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';

import ItemCarousel from '../src/components/ItemCarousel';

const mockDots = jest.fn();

jest.mock('@components/CarouselDots', () => ({
  __esModule: true,
  default: (props: { length: number; currentIndex: number }) => {
    mockDots(props);
    return null;
  },
}));

const DATA = ['a', 'b', 'c', 'd'];
// One page: a card (window width - 32) and the 16 gap before it
const PAGE = Dimensions.get('window').width - 16;

type Props = { initialIndex?: number; onIndexChange?: (index: number) => void };

const carousel = (props: Props) => (
  <ItemCarousel data={DATA} renderItem={(item) => <Text>{item}</Text>} keyExtractor={(item) => item} {...props} />
);

let renderer: ReactTestRenderer | undefined;

const mount = (props: Props) => {
  act(() => {
    renderer = create(carousel(props));
  });
  return renderer!.root.findByType(FlatList).props;
};

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
  mockDots.mockClear();
});

test('starts on the first item and reports it when no start is given', () => {
  const onIndexChange = jest.fn();
  const list = mount({ onIndexChange });
  expect(list.initialScrollIndex ?? 0).toBe(0);
  expect(onIndexChange).toHaveBeenLastCalledWith(0);
  expect(mockDots).toHaveBeenLastCalledWith({ length: 4, currentIndex: 0 });
});

test('starts on the given item, at its snap page, and reports it', () => {
  const onIndexChange = jest.fn();
  const list = mount({ initialIndex: 2, onIndexChange });
  expect(list.initialScrollIndex).toBe(2);
  expect(list.snapToInterval).toBe(PAGE);
  expect(list.getItemLayout(DATA, 2)).toEqual({ length: PAGE, offset: 2 * PAGE, index: 2 });
  expect(onIndexChange).toHaveBeenLastCalledWith(2);
  expect(mockDots.mock.calls[0][0]).toEqual({ length: 4, currentIndex: 0 });
  expect(mockDots).toHaveBeenLastCalledWith({ length: 4, currentIndex: 2 });
});

test('each item is one page wide with no header or separator, so laid-out items match getItemLayout', () => {
  const list = mount({});
  expect(typeof list.ListHeaderComponent).toBe('undefined');
  expect(typeof list.ItemSeparatorComponent).toBe('undefined');
  const cell = list.renderItem({ item: 'b', index: 1, separators: {} });
  expect(StyleSheet.flatten(cell.props.style)).toEqual({ width: PAGE, paddingLeft: 16 });
});

test('reads its start once: a new start on a mounted carousel moves nothing', () => {
  const onIndexChange = jest.fn();
  mount({ initialIndex: 1, onIndexChange });
  act(() => renderer!.update(carousel({ initialIndex: 3, onIndexChange })));
  expect(renderer!.root.findByType(FlatList).props.initialScrollIndex).toBe(1);
  expect(onIndexChange).toHaveBeenCalledTimes(1);
  expect(mockDots).toHaveBeenLastCalledWith({ length: 4, currentIndex: 1 });
});
```

**`__tests__/ticketFormField.test.tsx`**
```tsx
import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import { FormProvider, useForm } from 'react-hook-form';
import type { UseFormReturn } from 'react-hook-form';

import TicketFormField from '../src/screens/Reservation/TicketFormField';
import type { TicketPersonFormField } from '../src/types/reservation';

jest.mock('@transifex/react', () => ({ useT: () => (text: string) => text }));
jest.mock('@store', () => ({
  useReservationStore: (select: (state: object) => unknown) => select({ countryCodes: [], reservationData: null }),
  useUserStore: (select: (state: object) => unknown) => select({ cities: [] }),
}));
jest.mock('react-native-render-html', () => () => null);
jest.mock('@components/fields/CustomField', () => () => null);
jest.mock('@components/fields/PhoneField', () => () => null);
jest.mock('@components/fields/PicklistField', () => () => null);
jest.mock('@components/fields/DateField', () => () => null);
jest.mock('@components/fields/CheckboxField', () => () => null);

type Values = { values: Record<string, string> };

const EMAIL_FIELD = {
  dynamicAttributeId: 'email',
  dataTypeCode: 0,
  attributeName: 'Email',
  ticketPersonMap: 'Email',
  required: true,
  pickListOptions: [],
} as unknown as TicketPersonFormField;

let form: UseFormReturn<Values> | undefined;

const Harness = ({ message }: { message?: string }) => {
  const methods = useForm<Values>({ mode: 'onSubmit', defaultValues: { values: {} } });
  form = methods;
  return (
    <FormProvider {...methods}>
      <TicketFormField
        name="values.email"
        field={EMAIL_FIELD}
        value=""
        onChange={() => undefined}
        invalidEmailMessage={message}
      />
    </FormProvider>
  );
};

/** The message the field's own rule gives "abc", as the re-check while typing runs it. */
const invalidEmailMessage = async (message?: string) => {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(<Harness message={message} />);
  });
  await act(async () => {
    form!.setValue('values.email', 'abc');
    await form!.trigger('values.email');
  });
  const error = form!.getFieldState('values.email').error?.message;
  act(() => renderer?.unmount());
  return error;
};

test('keeps the Reservation message when the caller gives none', async () => {
  expect(await invalidEmailMessage()).toBe('Invalid email address');
});

test('shows the message the holder sheet gives', async () => {
  expect(await invalidEmailMessage('Enter a valid email address.')).toBe('Enter a valid email address.');
});
```

**`__tests__/currentTicket.test.tsx`**
```tsx
import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';

import { useCurrentTicket } from '../src/screens/OrderDetails/hooks/useCurrentTicket';

let current = 0;
let setCurrent: (ticket: number) => void = () => undefined;

const Probe = ({ firstTicketId }: { firstTicketId: number | undefined }) => {
  const [ticket, setTicket] = useCurrentTicket(firstTicketId);
  current = ticket;
  setCurrent = setTicket;
  return null;
};

let renderer: ReactTestRenderer | undefined;

const show = (firstTicketId: number | undefined) =>
  act(() => {
    if (renderer) renderer.update(<Probe firstTicketId={firstTicketId} />);
    else renderer = create(<Probe firstTicketId={firstTicketId} />);
  });

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
});

test("keeps the ticket on screen while the order stays the same, even through a reload's empty list", () => {
  show(10);
  expect(current).toBe(1);
  act(() => setCurrent(3));
  show(10);
  expect(current).toBe(3);
  show(undefined);
  show(10);
  expect(current).toBe(3);
});

test('starts a different order on its first ticket', () => {
  show(10);
  act(() => setCurrent(3));
  show(20);
  expect(current).toBe(1);
});
```

## Phase 2 — Verification
On the Samsung, main agent, app in English, account A. Setup: Metro (`npx react-native start`), `adb -s RFGL517Q14Y
reverse tcp:8081 tcp:8081`, `curl -s -m 15 -o /dev/null -w "%{http_code}" https://preview.more.com/` answers (else
wait); after a reload that shows a blank screen, force-stop and relaunch. Silence LogBox: save batch 1's `cdp.js`
(`docs/plans/PLAN-preview-fixes-1-snackbars-links.md`, Phase 2, "Debugger probes") to the scratchpad and run its two
module-lookup lines plus `find('Libraries/LogBox/LogBox.js').default.ignoreAllLogs(true)`. Accounts A (owner) and B
(recipient): the owner gives the addresses and passwords in the conversation, never in a file (handoff, Accounts);
ask for them, and for Teller access for step 7, before Phase 1 step 1.
Bounds: `adb exec-out uiautomator dump /dev/tty` (y in px; `PYTHONIOENCODING=utf-8` for Greek). Pixel colour (no
Pillow here): `mkdir -p build/preview-b3` once (git-ignored, absent at HEAD), `adb exec-out screencap -p >
build/preview-b3/<name>.png`, then in PowerShell
`Add-Type -AssemblyName System.Drawing; $b = [System.Drawing.Bitmap]::new('<abs path>'); $b.GetPixel(<x>, <y>)`.
Where to read: a card's edge at x 46 on the "Full name" row's centre y (the card spans x 45-1035 and its 1dp border
px 45-47.8, so px 47 may blend in card white); a box's border (lock box, banner) 1px inside the middle of each side.
A device step that forces a code change stops Phase 2; the main agent changes Subagent 1's files only, re-runs blocks
1-7, runs one confirming `code-reviewer`, and repeats Phase 2. A change any other file needs is reported, not made.

0. **Wiring.** Re-run blocks 3-7 on the tree Metro serves; reload JS (`curl -X POST localhost:8081/reload`).
1. **Labels and borders.** 7687682710: ticket 1 header pill padding 4/8 (bounds: 11/22px ±3), card edge `#fee7c4`
   (±8 per channel); ticket 3 pill `#e6fdff` with `#00616b` text and card edge `#e6fdff` (the pending share wins over its
   holder label); ticket 4 like ticket 1. 5305818380: ticket 2 edge cyan as BEFORE; ticket 1 edge white. Send tickets
   step 2 on 7687682710: ticket 3's row shows the pending pill (screenshot).
2. **H8.** `wm density 600`: the tag's text bounds are one line (height at most 0.7 × Phase 1 step 1's two-line
   height, so the font scale does not matter) and the screenshot ends in "…"; `wm density reset`.
3. **H5, H6.** Ticket 1: the lock box border `#edf1f6` (±8 per channel) on its four sides. "Fill in details": take the bounds of the
   clickable button node, not its text node (`PrimaryButton` centres a narrower label); its left and right sit 17dp
   (48px ±3) inside the box's outer edges (1dp border plus 16 padding). Banner fill `#fff7ec` and border `#fcb041`
   (±2 per channel: HEAD's fill `#fff4e5` is within ±8 of the new one); its title's top and left sit 17dp (48px ±3)
   inside the banner's outer edges (HEAD: top 13dp, from padding 12; the left is 17dp at HEAD too).
4. **H4.** Ticket 1 → "Fill in details": `abc`, Save: "Enter a valid email address."; type `d`: still shown; replace
   with a valid address: it clears. Close by tapping the backdrop; never Save here.
5. **H10.** Swipe to ticket 2 → "Fill in details" → first name `TestB3`, last name `Probe`, email account A's address,
   any other required field with a test value → Save. When the save answers (about 4 s on preview,
   → knowledge:concerns/preview-device-run-2026-11-25.md), "Details saved. Your ticket is ready." shows for 3.2 s
   (`visibilityTime: 3200`, `useTicketHolderForm.ts`): screenshot it. After
   the skeleton the card shows "Full name TestB3 Probe", its row's left x equals Phase 1 step 1's ticket-2 value
   (±3px), the header says "Tickets (2/4)", the second dot is active and the first dot is as large as the third (the
   fourth smaller). A blank card area instead means the initial scroll was lost (until it scrolls, the list renders
   only the start ticket onward: `_initialRenderRegion`, `VirtualizedList.js`): stop (Risks, H10 mechanism). Then
   (the owner's answer 3 (c), reopen on the ticket on screen): pull to refresh: still ticket 2. Swipe to ticket 4,
   pull to refresh: ticket 4 under "Tickets (4/4)" (Phase 1 step 1 recorded what HEAD shows). Swipe to ticket 3, tap
   its title (event page), press Back: ticket 3 under "Tickets (3/4)". Swipe to ticket 1 and back: the counter
   follows. This is the batch's only holder save (answer 4): if Phase 2 repeats after a fix, re-check H10 by these
   refresh and return steps and save nothing more without asking the owner.
6. **Products.** On the order Phase 1 found: the products carousel opens on product 1, "(1/N)", its card at x 45.
7. **Reservation (H4 default).** Preview Teller (`preview-teller.more.com`, Chrome) → Εκδηλώσεις → Kiosk Test → tab
   "Στοιχεία Εισιτηρίου": switch "after purchase" off, save. In the app start a 1-ticket Kiosk Test reservation, type
   `abc` in the holder Email, continue: "Invalid email address". Back chevron → "Yes" releases it. Teller: switch
   "after purchase" back on, save, reload the tab and screenshot it on. Stop if it will not go back on.
8. **O1.** The row reads "Full name" with a space before the value (screenshot).
9. **Transifex question.** `txjs-cli push src/ --dry-run --verbose` (no credentials): list the phrases it would send
   (at least "Full name" and "Enter a valid email address.") and ask the owner whether and when to push. Push nothing
   unasked.
10. **Docs and knowledge.** Under D7 in `docs/plans/DESIGN-share-tickets.md`, one note: the owner's 2026-11-25 ruling
    replaces the pending label and the accepted-only border, and `isHighlighted` became `labelColor`
    (→ knowledge:patterns/design-source-precedence.md). `patterns.md`: one ticket label for pill and border
    (`getTicketLabel`, `TICKET_LABEL_COLORS`), and the carousel start (one page per item, `initialScrollIndex` from the
    start read once at mount, report on mount, dots stepped to the start; `TicketCarousel` reopens a rebuilt carousel
    on the ticket that was on screen and `useCurrentTicket` resets it for another order, owner 2026-11-27). `knowledge-replace.py` on the order-details-size page with
    `TicketCarousel`'s length measured on the shipped file (83 lines in the brief's text; HEAD 88), and on the
    design-source-precedence page's section "Ticket labels are all pills and every labelled card gets a border in the
    label colour (prototype over D7)": its two "today" clauses (teal text, `isHighlighted`) become what shipped; and,
    on the same page, the H10 scope line: the carousel reopens on the ticket on screen after any rebuild (answer 3 (c)).
    One `log.md` entry. Handoff: batch 3 "done", with results. No README change.
    **Sibling plans (this plan retires their checks).** Prefix each retired acceptance line with
    `# superseded by PLAN-preview-fixes-3-ticket-card: `: in `docs/plans/PLAN-share-tickets.md` the
    `isHighlighted=\{` (TicketCarousel), `isHighlighted=\{isHighlighted\}` (TicketCard) and `useOwnerLabel\(`
    (TicketTitle) lines; in `docs/plans/PLAN-ticket-holder-after-purchase.md` the `isHolderPending\(` line for
    `TicketTitle.tsx`. Under that plan's "Carousel resets after a save" risk add "superseded: a rebuilt carousel
    reopens on the ticket that was on screen (PLAN-preview-fixes-3-ticket-card)". Its
    `<HolderSheetProvider onSaved=\{onHolderSaved\}` line and pinned `HolderSheetProvider` signature stay true: the
    provider does not change. Change nothing else there.

Regression tests: block 1 (all four files), each with its mutation (brief, Tests). The reset for another order in the
same screen is test-only (`currentTicket`), with no device step: no path to it is confirmed. The look is grep-pinned (blocks
3-7) and device-checked against Phase 1's BEFORE. Grep only, no device step (the report says so): the Reservation's
"Pay now, add details later" banner (the same component as step 3's), a recipient's locked ticket on a shared order
(no button, holder border: `SharedOrderScreen` passes no `onHolderSaved`), iOS.

## Coverage

| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| Block 1: the four contract test files pass 13 of 13 and fail at HEAD (5 of 6 cases red, two suites cannot load); the jest suite without `App.test.tsx` passes with at least 132 tests. | Phase 1 / main agent (step 2) and Subagent 1 | the four tests; `ticketLabel.ts`, `ItemCarousel.tsx`, `TicketFormField.tsx`, `useCurrentTicket.ts` |
| Block 2: HEAD counts or better: written files' ESLint, tsc, Prettier (clean set clean, 7, 4); repo tsc (509). | Phase 1 / Subagent 1 and main agent (tests) | the 15 owned files, the four tests; their consumers unchanged (`ProductCarousel`, `ProductCard`, `SelectTicketRow`, `ReservationForm`, `ReservationTicketInformation`, `OrderDetailsScreen`, `SharedOrderScreen`) |
| Device, AFTER in Phase 2 against Phase 1's BEFORE (Samsung, uiautomator bounds, screenshots, pixel colours): | Phase 1 / main agent (step 1); Phase 2 / main agent | the sub-rows below |
| S4, S5, H7: a pending-share card shows a `#e6fdff` pill and a `#e6fdff` border; a holder-missing card a `#fee7c4` border; the accepted card keeps cyan; a ready unshared card has no border. | Phase 1 / Subagent 1; Phase 2 step 1 | `ticketLabel.ts`, `ShareLabel.tsx`, `TicketTitle.tsx`, `ItemCard.tsx`, `TicketCard.tsx`, `TicketCarousel.tsx` |
| H8: at `wm density 600` the holder tag is one line ending in "…" (wraps at HEAD). | Phase 1 / Subagent 1; Phase 2 step 2 | `TicketTitle.tsx` |
| H5, H6: the lock box has a `#edf1f6` border with "Fill in details" inside; the banner is `#fff7ec` / `#fcb041`. | Phase 1 / Subagent 1; Phase 2 step 3 | `HolderLockedBox.tsx`, `WarningBanner.tsx` |
| H10: saving ticket 2 leaves the carousel on ticket 2, aligned like ticket 1, under "Tickets (2/4)", and "Details saved. Your ticket is ready." shows; after a swipe to ticket 4, a pull-to-refresh reopens on ticket 4. | Phase 1 / Subagent 1; Phase 2 step 5 | `ItemCarousel.tsx`, `TicketCarousel.tsx`, `useCurrentTicket.ts` |
| H4: the holder sheet says "Enter a valid email address." on Save and while typing; a Kiosk Test reservation's holder form still says "Invalid email address". O1: the row reads "Full name". | Phase 1 / Subagent 1; Phase 2 steps 4, 7, 8 | `TicketFormField.tsx`, `useTicketHolderForm.ts`, `TicketHolderSheet.tsx`, `TicketDetails.tsx` |
| `src/screens/OrderDetails/helpers/ticketLabel.ts` (`getTicketLabel`, `TICKET_LABEL_COLORS`, `labelBorderColor`); `src/screens/OrderDetails/hooks/useCurrentTicket.ts`; `ItemCarousel` `initialIndex`; `ItemCard` `labelColor`; `TicketFormField` `invalidEmailMessage`. | Phase 1 / Subagent 1 | the five files named |
| blocks 3-6 grep each consumer (carousel border and start, card, title, pill, lock box, banner, holder sheet, details row); block 7 proves the retired forms are gone. | Phase 1 / Subagent 1 | `TicketCarousel.tsx`, `TicketCard.tsx`, `ItemCard.tsx`, `TicketTitle.tsx`, `ShareLabel.tsx`, `HolderLockedBox.tsx`, `WarningBanner.tsx`, `TicketHolderSheet.tsx`, `useTicketHolderForm.ts`, `TicketDetails.tsx`, `useShareStatus.ts` |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- `SelectTicketRow` holder pill and step 2 layout (batch 4); accept screen and Orders list (batch 5).
- H2 (holder sheet height), H9 (recipients' holder details), H3, R1, R2, S12, S13, X2, O2 (handoff's out-of-scope list).
- Splitting `TicketCard`, `OrderDetailsScreen` or `TicketCarousel` further; fixing their pre-existing lint and tsc debt.
- Translating strings and pushing them to Transifex (the owner decides after Phase 2).
