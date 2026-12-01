# Feature: share recipients fill ticket holder details on a shared order

> status: approved 2026-12-01 — earlier review verdicts out of date; the fix-checks of 2026-11-30 and 2026-12-01 replaced a re-review
> scope: confirmed 2026-11-30 — "Recipients should be able to fill ticket holder details too after purchase."
> (answers 2026-11-30, in `docs/knowledge/patterns/design-source-precedence.md`: scope as described, replacing your
> 2026-11-25 ruling H9 that recipients keep the lock; whole-order reload; device data 3565554037 tickets 1, 3, 4)

## Problem
A share recipient cannot fill in a ticket's missing holder details in the app, so the ticket stays locked (no QR, no
wallet, no PDF) until the owner fills it. The web already lets recipients do it (Ticketing.Web `master`, `Ticket.jsx`
`sharedHolderEndpoint`), and production answers the recipient routes (`GET`/`POST
/_api/ticket-shares/{shareId}/tickets/{ticketId}/holder`; a GET probe today got 403 32000 JSON). Handoff
`Ticketing.Web/docs/plans/HANDOFF-share-tickets-app.md` rule 18 and gap 6.E. Evidence in
`docs/plans/NOTES-recipient-holder-details.md`.

| # | What is wrong, and the evidence | Cost of doing nothing |
| --- | --- | --- |
| P1 | `SharedOrderScreen` passes no `onHolderSaved` (`src/screens/SharedOrder/SharedOrderScreen.tsx:114`), so `TicketCarousel` mounts no `HolderSheetProvider` and no banner (`TicketCarousel.tsx:78-80`); `HolderLockedBox` hides "Fill in details" (`:35`). | Recipients wait on the owner for a usable ticket. |
| P2 | The holder calls are keyed by the owner's contentId (`src/api/ticketHolder.ts:21-22`); shared tickets carry `contentId: ''` (`src/mappings/getTicketShares.ts:104`), and the handoff's rule 17 forbids sending one. | No route the sheet could call. |
| P3 | The share client cannot take the save's answer: `send` throws on a 204 with no body (`src/api/ticketShares.ts:109`) and `ShareApiError` drops the 310xx body (`:106`) that field errors need. | Every save would read as failed. |
| P4 | A ticket no longer shared answers 403 32001 on the holder routes (`TicketShareRecipientService.vb` `NotHeld`), which the sheet maps to a generic error (`holderValidation.ts:143-151`). | A stuck sheet instead of a reload. |

## Goal
- **Observables:**
  - Block 1: the three contract test files pass 37 of 37 (before the change: 8 failed and the route suite cannot load);
    the jest suite without `App.test.tsx` passes with at least 149 tests (138 at HEAD).
  - Block 2: the 16 files ESLint-clean with no warning and Prettier-clean; no tsc line in them; repo tsc between 400
    and 509 lines under `src/` and `__tests__/` (509 at HEAD).
  - Device (Phase 2, Samsung `RFGL517Q14Y`, account B unless named): D1 B fills ticket 3 and sees it ready; D2 A sees
    B's details on ticket 3; D3 A fills ticket 4 first and B's save closes the sheet and reloads (31003); D4 A cancels
    ticket 1's share and B's save closes the sheet and reloads without ticket 1 (32001); D5 A's own sheet still loads.
  - BEFORE: Phase 1 step 3 records B's ticket 3 with the lock, no "Fill in details" and no banner; block 1 line 1 is
    red, and block 3 lines 1-9 and block 4 lines 1-3 exit non-zero at HEAD (Baseline).
- **Artifacts:** `src/mappings/getTicketHolder.ts`, `src/screens/OrderDetails/holder/holderRoute.ts`,
  `__tests__/holderRoute.test.ts`.
- **Wiring:** block 3 greps the consumers: `SharedOrderScreen` passes `load` while focused; `HolderSheetProvider`
  reads the share and builds the route; the sheet and form hook take the route and call `loadHolderForm`/`saveHolder`;
  the carousel always mounts the provider and banner; `ticketHolder.ts` uses the shared parser; the owner keeps
  `refetchAll`. Block 4 proves the retired forms are gone, no contentId in `src/screens/SharedOrder`, nothing silenced.

## What you are approving
- **Recipient view:** on a shared order, a ticket with missing holder details shows the owner's banner ("Your tickets
  are almost ready"), "Fill in details" and the same "Ticket information" sheet, fields, validation and "Details saved.
  Your ticket is ready." snackbar. No new text.
- **Routes:** a shared order reads and saves through `{shareId}/tickets/{ticketId}/holder` with the bearer, no cookie,
  no x-csrf, through the share client (never `httpClient`, which re-sends a failed POST on Android). The owner's
  contentId is never used on a shared order. The owner's own route and behaviour do not change.
- **Outcomes:** a save that answers 31003 (filled by the other side first) or 403 32001 (share ended), or a form load
  that does, closes the sheet with no snackbar and reloads the whole shared order while it is on screen (`load`, as
  pull-to-refresh): a 32001 there shows "This link is no longer active"; a network failure shows the error screen.
  Other refusals stay in the sheet as the owner's do. Failures log status and error code only, as today.
- **Code shape:** a leaf `holderRoute.ts` picks the route (`holderRouteFor(shareId, contentId)`); the form parser and
  log parameters move to `src/mappings/getTicketHolder.ts`; `ShareApiError` keeps the refused body as `data`; the
  carousel's `onHolderSaved` becomes required; the owner's two `@api` re-exports, now unused, go (your answer (a)).
- **Data (production, permanent):** holder details saved on 3565554037 tickets 3 (by B) and 4 (by A, first); B gets
  two share emails (tickets 4 and 1); ticket 1's share is cancelled and ticket 1 stays pending.
- **Sibling plans:** `PLAN-ticket-holder-after-purchase.md` 116 (33 → 35 tests), 140 and 326 (`saveTicketHolder(`) and
  `PLAN-share-tickets.md` 137 (60 tests; 65 at HEAD, 72 after) become `# superseded by PLAN-recipient-holder-details`
  with replacements, in the code's commit. Every other sibling check keeps its HEAD result (notes).

`Yours to decide:` none left. Answered 2026-11-30:
- **A's steps:** (b) I do them in your Chrome, signed in as A on www.more.com (rejected: (a), you by hand): A's shares
  of tickets 4 and 1, the fill of ticket 4, the cancel of ticket 1's share. The phone stays B from BEFORE until D2.
- **Data check:** (a) I run the two read-only production queries once you approve the prompt (rejected: (b), you).
- **Ticket 1:** (a) not spent on an owner save in the app; it stays pending (rejected: (b), spending it after D4).

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Subagent 1 — recipient holder details | `software-engineer` | `src/api/ticketShares.ts`, `src/api/ticketHolder.ts`, `src/api/index.ts` (two re-exports go), `src/mappings/getTicketHolder.ts` (new), `src/screens/OrderDetails/holder/holderRoute.ts` (new), `src/screens/OrderDetails/holder/HolderSheetProvider.tsx`, `src/screens/OrderDetails/holder/TicketHolderSheet.tsx`, `src/screens/OrderDetails/holder/useTicketHolderForm.ts`, `src/screens/OrderDetails/holder/holderValidation.ts`, `src/screens/OrderDetails/holder/HolderLockedBox.tsx`, `src/screens/OrderDetails/holder/HolderSheetContext.tsx`, `src/screens/OrderDetails/TicketCarousel.tsx`, `src/screens/SharedOrder/SharedOrderScreen.tsx` | the three test files, `src/screens/OrderDetails/SharedOrderContext.tsx`, `src/screens/SharedOrder/useSharedOrderLoad.ts`, `src/mappings/getReservation.ts` | `docs/plans/briefs/recipient-holder-details/phase-1/s1-recipient-holder.md` |
| Main agent | — | `__tests__/ticketSharesApi.test.ts`, `__tests__/holderValidation.test.ts`, `__tests__/holderRoute.test.ts` (new), `docs/plans/PLAN-ticket-holder-after-purchase.md` (lines 116, 140, 326) and `docs/plans/PLAN-share-tickets.md` (line 137), each superseded with its replacement, `docs/knowledge/**`, `docs/plans/NOTES-recipient-holder-details.md`; review and device-check fixes in Subagent 1's files only, after it reports; drives the phone (B, then A) and Chrome (A) in every device step | Ticketing.Web (read-only) | — |

NO FILE OVERLAP between subagents confirmed. One subagent: one cohesive change across four directories.

```
B taps "Fill in details" ─► HolderSheetProvider (useSharedOrder → share route)
   ─► TicketHolderSheet ─► loadHolderForm / saveHolder ─► ticketShares GET/POST {shareId}/…/holder
        204 ─► snackbar ─┐
        31003 / 32001 ───┼─► sheet closes ─► onHolderSaved = load if focused ─► order + tickets reload
        other refusal ───┴─► message in the sheet (as the owner's)                   └─ 32001 ─► "no longer active"
```

Order: approval commit; Phase 1 data check and BEFORE on the device; contract tests red (main agent); Subagent 1;
sibling-plan lines; blocks 1-4, `code-reviewer`, fixes, a confirming review; Phase 2; knowledge; commits. Only the main
agent commits: at approval `docs [plans]` (plan, notes, brief) and `docs [knowledge]` (the decision); after Phase 2
`feat [share tickets]` (the 13 source files, three tests and four sibling-plan lines), `docs [knowledge]` and
`docs [plans]` (notes' results, status `implemented`). Never `.env`, `docs/design/`, or anything in Ticketing.Web.

## Risks and stop conditions
- **Data drift:** a pending ticket may have been filled outside the app (it happened to 7687682710). Stop before any
  device step if the read-only check shows fewer than tickets 1, 3, 4 pending, and ask.
- **Expiry:** ticket 3's share `195f7768…` expires 2026-12-02 07:37 UTC. If it has expired, A shares ticket 3 to B
  again and you forward the new link.
- **Permanent data:** two holder saves and two share emails, as approved; no purchase, accept of other orders, or
  Teller change. A 502 31005 (Teller unavailable) shows the generic error: retry once later, then stop and report.
- **Account switches** go through the custom tab; a lost sign-in (→ knowledge:concerns/sign-in-lost-after-custom-tab.md)
  means signing in from Profile and opening the link again. Stop if an account cannot sign in.
- **Chrome (A's steps):** a new tab, never yours; not signed in as A → I stop and ask you to sign in (I never type a
  password). Only order 3565554037; no browser alert or `confirm` dialog touched (the web's "Yes, cancel" is in-page);
  stop after two failed attempts at one step.
- **Shared code:** the owner path changes shape (route object, shared parser), not behaviour: same URL, headers,
  `skipAuth`, events (D5 loads its form; review reads the rest). `TicketCarousel` (83 lines, +1) is not refactored.
  A failed share holder call logs `ticket_holder_*_failed`, and `ticket_share_failed` too when the request failed.
- Stop if block 1 passes at HEAD or fails after Subagent 1. A device leg needing a code change pauses Phase 2: fix in
  Subagent 1's files only, then blocks 1-4 and step 6's lines, one confirming review, the legs again. No iOS (no Mac).

## Proof
Main agent: blocks 1-4 (Git Bash, repo root; `sh -ex` names a failing line), `code-reviewer`, one confirming review.
No unit test drives the path from the shared order to the share route: block 3 proves the wiring and D1 the behaviour.

### Acceptance
```sh
test "$(MSYS_NO_PATHCONV=1 npx jest --ci --json __tests__/ticketSharesApi.test.ts __tests__/holderValidation.test.ts __tests__/holderRoute.test.ts --testPathIgnorePatterns /build/ | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.numPassedTests+'/'+r.numTotalTests")" = 37/37
test "$(MSYS_NO_PATHCONV=1 npx jest --ci --json --testPathIgnorePatterns /node_modules/ /build/ __tests__/App.test.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.success&&r.numTotalTests>=149")" = true
```
```sh
npx eslint --max-warnings 0 src/api/ticketShares.ts src/api/ticketHolder.ts src/api/index.ts src/mappings/getTicketHolder.ts src/screens/OrderDetails/holder/holderRoute.ts src/screens/OrderDetails/holder/HolderSheetProvider.tsx src/screens/OrderDetails/holder/TicketHolderSheet.tsx src/screens/OrderDetails/holder/useTicketHolderForm.ts src/screens/OrderDetails/holder/holderValidation.ts src/screens/OrderDetails/holder/HolderLockedBox.tsx src/screens/OrderDetails/holder/HolderSheetContext.tsx src/screens/OrderDetails/TicketCarousel.tsx src/screens/SharedOrder/SharedOrderScreen.tsx __tests__/ticketSharesApi.test.ts __tests__/holderValidation.test.ts __tests__/holderRoute.test.ts
npx prettier --check --end-of-line auto src/api/ticketShares.ts src/api/ticketHolder.ts src/api/index.ts src/mappings/getTicketHolder.ts src/screens/OrderDetails/holder/holderRoute.ts src/screens/OrderDetails/holder/HolderSheetProvider.tsx src/screens/OrderDetails/holder/TicketHolderSheet.tsx src/screens/OrderDetails/holder/useTicketHolderForm.ts src/screens/OrderDetails/holder/holderValidation.ts src/screens/OrderDetails/holder/HolderLockedBox.tsx src/screens/OrderDetails/holder/HolderSheetContext.tsx src/screens/OrderDetails/TicketCarousel.tsx src/screens/SharedOrder/SharedOrderScreen.tsx __tests__/ticketSharesApi.test.ts __tests__/holderValidation.test.ts __tests__/holderRoute.test.ts
rc=0; npx tsc --noEmit -p . | rg -q '^(src/(api/(ticketShares|ticketHolder|index)\.ts|mappings/getTicketHolder\.ts|screens/OrderDetails/(holder/|TicketCarousel\.tsx)|screens/SharedOrder/)|__tests__/(ticketSharesApi|holderValidation|holderRoute)\.test\.ts)' || rc=$?; test "$rc" -eq 1
n=$(npx tsc --noEmit -p . | rg -c '^(src|__tests__)/'); test "$n" -le 509 && test "$n" -ge 400
```
```sh
rg -U -q 'const reloadIfFocused = useCallback\(\(\) => \{\s+if \(navigation\.isFocused\(\)\) load\(\);[\s\S]*onHolderSaved=\{reloadIfFocused\} />' src/screens/SharedOrder/SharedOrderScreen.tsx
rg -q 'const shareId = useSharedOrder\(\)\?\.shareId;' src/screens/OrderDetails/holder/HolderSheetProvider.tsx
rg -q 'setTarget\(\{ route: holderRouteFor\(shareId, contentId\), ticketId \}\);' src/screens/OrderDetails/holder/HolderSheetProvider.tsx
rg -q 'route=\{target\.route\}' src/screens/OrderDetails/holder/HolderSheetProvider.tsx
rg -q 'useTicketHolderForm\(\{ route, ticketId, onDone: handleDone \}\)' src/screens/OrderDetails/holder/TicketHolderSheet.tsx
rg -q '^    loadHolderForm\(route, ticketId\)' src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q 'await saveHolder\(route, ticketId, buildHolderAttributes\(' src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q 'const banner = hasHolderPending\(tickets\) \? <HolderBanner /> : null;' src/screens/OrderDetails/TicketCarousel.tsx
rg -q 'return parseTicketHolderForm\(response\.data, ticketId\);' src/api/ticketHolder.ts
rg -q 'onHolderSaved=\{refetchAll\}' src/screens/OrderDetails/OrderDetailsScreen.tsx
```
```sh
rc=0; rg -q 'onHolderSaved\?|: <>\{children\}</>' src/screens/OrderDetails/TicketCarousel.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'getTicketHolderForm|saveTicketHolder' src/screens/OrderDetails/holder/useTicketHolderForm.ts src/api/index.ts || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'D16|mounts no holder sheet|without "Fill in details"' src/screens/OrderDetails/holder src/screens/OrderDetails/TicketCarousel.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'contentId' src/screens/SharedOrder || rc=$?; test "$rc" -eq 1
rc=0; rg -U -q '@ts-ignore|@ts-expect-error|@ts-nocheck|eslint-disable|/\*\s*eslint\s' src/api/ticketShares.ts src/api/ticketHolder.ts src/api/index.ts src/mappings/getTicketHolder.ts src/screens/OrderDetails/holder src/screens/OrderDetails/TicketCarousel.tsx src/screens/SharedOrder/SharedOrderScreen.tsx __tests__/ticketSharesApi.test.ts __tests__/holderValidation.test.ts __tests__/holderRoute.test.ts || rc=$?; test "$rc" -eq 1
```

## Left out, and references
- Run by no test or leg: the owner's in-app save (ticket 1 is not spent, your answer; the route test mocks the owner's
  client), a form load refused with 31002/31003/32001, a save landing after B left the order, and the reload's own
  "no longer active" and error screens (today's `load`).
- A tickets-only refresh (your answer 2 of 2026-11-30); iOS; the handoff's out-of-scope list; any Ticketing.Web change.
- Notes (sources, probe, test data, baselines, dry run, the contract tests' text):
  `docs/plans/NOTES-recipient-holder-details.md`.

<!-- approver-page-end -->

## Phase 1 — Implementation
### Baseline (observed at c2c45309)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest, contract | block 1, line 1's three files, without `--testPathIgnorePatterns /build/` (inside `build/` that pattern selects no test) | Git Bash, HEAD worktree `build/wt-rh` with the tests added, the repo's jest by path | 7 failed, 27 passed, 34 total; `holderRoute.test.ts` cannot find its module. The 2026-12-01 fold adds one test that cannot pass at HEAD (its function is new): 8 failed, 35 total |
| jest, suite | block 1, line 2 | Git Bash, Windows | success, 27 suites, 138 of 138 (`App.test.tsx` cannot load); the 11 new tests make 149 |
| eslint | block 2, line 1 | Git Bash, Windows | the 13 existing files 0 errors, 0 warnings (`src/api/index.ts` measured 2026-12-01) |
| prettier | block 2, line 2 | Git Bash, Windows | the 13 existing files clean |
| tsc | block 2, lines 3-4 | Git Bash, Windows | 544 lines, 509 under `src/`/`__tests__/`; none in these files |
| greps | blocks 3-4 | Git Bash, HEAD and the worktree after the change | HEAD: block 3 lines 1-9 and block 4 lines 1-3 fail; block 3 line 10 and block 4 line 4 pass; block 4 line 5 exits 1 (`rg` 2: `src/mappings/getTicketHolder.ts` and `__tests__/holderRoute.test.ts` missing) and passes without those paths; after: all 15 pass |
| sibling plans | step 6's four replacements and the notes' "Sibling plan checks" | Git Bash, repo root, HEAD | the replacements fail (no `saveHolder(`; 33 and 65 tests, notes). Red at HEAD and after, outside this plan: `PLAN-preview-fixes-2-sheets.md:110` (33, not 3: its tsc pattern is not anchored and counts `build/headcopy`), `:119` (2, not 3) and `:122` (H2 moved out; that plan's `## Amendments` replaces both, and its two lines pass); `PLAN-share-tickets.md:230` and `PLAN-ticket-holder-after-purchase.md:121` (`error TS` 544 > 519; 514 without the `build/` copies); `PLAN-vending-order-link.md:126` (544 > 526, the same cause; it reads `src/api/index.ts`, found 2026-12-01) |

The dry run in the worktree applied the brief's steps: 36 of 36, suite 148 of 148 in 28 suites, ESLint, Prettier and
tsc as the table; four mutations each turned their own test red (notes, "Dry run"). The 2026-12-01 fold's probe (one
more test, the barrel's re-exports gone) ran the share client file 18 of 18, turned its two new mutations red, and
passed the suite: so 37 and 149 (notes, "Fold of 2026-12-01").

1. **Approval commit.** Flip the status line; commit plan, notes and brief (`docs [plans]`) and the decision's
   knowledge (`docs [knowledge]`).
2. **Data check.** Run the two read-only queries in the notes ("Test data") through the prod-incident helper, in
   PowerShell: `& "$HOME/.claude/skills/prod-incident/scripts/Invoke-ProdSql.ps1" -Node 04 -Database VivaTicketsV2
   -Query "<query>"` (`-Query` or `-File` is mandatory), once the owner approves the permission prompt (answer
   2026-11-30); if the prompt is refused again, stop and ask. Record the pending tickets and live shares of
   3565554037 in the notes; stop per `## Risks` if tickets 1, 3, 4 are not all pending. Id order is not ticket order
   (ticket 2 is 226299308, ticket 3 is 226299307): expect three `noHolder = 1` rows and 226299308 at 0.
3. **BEFORE on the device** (HEAD build through Metro; Samsung `RFGL517Q14Y`, `ANDROID_SERIAL` set): sign A out, sign
   B in, open the `195f7768…` link the owner forwards from B's inbox, accept. On B's shared order 3565554037, record
   (screenshot, `uiautomator dump`) ticket 3's lock box without "Fill in details" and no banner. Notes, "Phase 1".
4. **Contract tests, red** (main agent): add the three tests' text from the notes; run block 1 line 1 and expect 8
   failed plus the route suite unable to load. Stop if it passes. Then run block 3 lines 1-9 and block 4 lines 1-3,
   each one alone (each must exit non-zero at HEAD), and the three guards, block 3 line 10 and block 4 lines 4-5
   (exit 0); run line 5 here without `src/mappings/getTicketHolder.ts`, which Subagent 1 creates: a missing path makes
   `rg` exit 2, so the line as written exits 1 until then. Record the results in the notes ("Phase 1").
5. **Subagent 1** (`software-engineer`), brief `docs/plans/briefs/recipient-holder-details/phase-1/s1-recipient-holder.md`.
6. **Sibling plan lines** (main agent, after Subagent 1 reports). Line numbers are as at `c2c45309`; edit each file from
   its highest line down, so the lower numbers stay valid. Each old line becomes
   `# superseded by PLAN-recipient-holder-details: <old line>` (the form `PLAN-ticket-holder-after-purchase.md:324`
   already uses; indent kept on both lines: `:326` sits in a list item's sh block indented by 3 spaces), followed by
   its replacement:
   - `PLAN-ticket-holder-after-purchase.md:326` → `rg -U -q 'validateHolder\([\s\S]*saveHolder\(' src/screens/OrderDetails/holder/useTicketHolderForm.ts`
   - `:140` → `rg -q "saveHolder\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts`
   - `:116` → `rg -q "Tests:\s+35 passed, 35 total" "${TMPDIR:-/tmp}/holder-jest.txt"` (33 at HEAD, plus the 2 new
     `holderValidation` tests)
   - `PLAN-share-tickets.md:137` → `rg -q "Tests:\s+72 passed, 72 total" "${TMPDIR:-/tmp}/share-jest.txt"` (60 when
     written; 65 measured at HEAD, plus the 7 new `ticketSharesApi` tests)

   Run the four replacements (exit 0; each count line right after its jest line, `:115` and `:136`) and the checks
   the notes list under "Sibling plan checks". The notes number them as at `c2c45309`; after the inserts a line sits
   one lower per superseded line above it in its file (`PLAN-ticket-holder-after-purchase.md`: +1 below 116, +2 below
   140, +3 below 326; `PLAN-share-tickets.md`: +1 below 137). Run a tsc check after its block's `T=` and tsc lines,
   one line at a time, not under `sh -e` past a red line. Expect the reds the Baseline's "sibling plans" row lists,
   before and after; for `PLAN-preview-fixes-2-sheets.md:119` and `:122` run that plan's `## Amendments` lines.
7. **Gate:** blocks 1-4; a read-only `code-reviewer` over the diff; fix every finding (or have it deferred by the
   owner); blocks 1-4 and step 6's lines again; one confirming review; nothing edited after it.

## Phase 2 — Verification
Device legs on the Samsung through Metro (JS only, no rebuild), screenshots under `build/recipient-holder/`
(git-ignored), each result in the notes. Run D1, D3 and D4 with the phone on B, then sign B out and A in for D2 and
D5: one account switch. Test values (Kiosk Test asks for all four, → knowledge:concerns/kiosk-test-data.md): B enters
first name `RecipientB`, last name `Probe`, B's account email (on B's My profile screen,
`src/screens/Profile/MyProfile/index.tsx`; A's shares in D3 and D4 go to it too), the checkbox ticked; A enters
`OwnerA` `Probe`, A's account email, the checkbox ticked.
- **D1 (save):** B's 3565554037 shows the banner and ticket 3's "Fill in details"; the sheet loads the Kiosk Test
  fields; Save with them empty shows "This field is required"; Save with the values shows "Details saved. Your
  ticket is ready.", the order reloads and ticket 3 shows its QR and `RecipientB Probe`, with no lock or banner left
  for ticket 3. (No logcat check here: a 204 logs no event; and never grep the whole log for `RecipientB`, because a
  debug build's `OkHttp` tag logs request bodies, `Level.BODY` in `MainApplication.kt` `configureOkHttp`.)
- **D2 (first save wins, owner side):** as A, Order Details 3565554037 shows ticket 3 ready with B's name.
- **D3 (31003):** in Chrome, A shares ticket 4 to B by email (Order Details → Send tickets → Share); you forward the
  link; B accepts on the phone. B opens ticket 4's sheet and enters the values; in Chrome, A fills ticket 4 (the web
  holder drawer); B taps Save: the sheet closes with no success snackbar, the order reloads, ticket 4 is ready with
  `OwnerA Probe`. Run `adb logcat -c` right before B taps Save; after it, `adb logcat -d -s ReactNativeJS` shows
  `Event logged: ticket_holder_save_failed` with `31003` (a dev build prints every `logEvent`, `analyticsHelper.ts`)
  and holds no `RecipientB`: the code proves which refusal closed the sheet, and that no holder value is logged.
- **D4 (32001):** in Chrome, A shares ticket 1 to B; you forward the link; B accepts, opens ticket 1's sheet and enters
  the values; in Chrome, A cancels ticket 1's share (Send tickets → Cancel share → "Yes, cancel"); B taps Save: the
  sheet closes, the order reloads with tickets 3 and 4 and no ticket 1. Ticket 1 keeps no holder. D3's logcat check,
  with `32001` in place of `31003`.
- **D5 (owner regression):** as A, Order Details 3565554037 shows the banner and ticket 1's "Fill in details"; the
  sheet loads its fields; close it without saving.
- **Wiring:** blocks 3-4 and step 6's lines (re-run in step 7 and here after any device fix).
- **Knowledge:** correct in place with `knowledge-replace.py`: `patterns/ticket-holder-after-purchase.md` (the first
  section's "a carousel given no `onHolderSaved` … mounts no provider" sentence and its "Save outcomes" bullet, which
  gains 32001 and the shared order's focus-checked `load`, and the D16 section's "Recipients see the lock without
  'Fill in details'" bullet), `patterns/share-tickets-client.md` "Share API client bypasses httpClient"
  (`ShareApiError.data`, `noContent` 204, and its `ticketShares.ts` line refs, re-read after the change),
  `concerns/order-details-size.md` (`TicketCarousel` now 84 lines) and `concerns/stale-plan-acceptance-lines.md` (the
  `:137` section, which step 6 resolves); add to `concerns/kiosk-test-data.md` with `knowledge-add.py` that
  3565554037 keeps only ticket 1 pending (3 and 4 filled, ticket 1's share cancelled); add a `log.md` verification
  entry; fill the notes' results.
- No README or user doc change: the app has no user-facing docs for this flow, and no copy changes.
- **Commits** (after all of the above): `feat [share tickets]: let share recipients fill missing holder details
  through the share's holder routes, reload the shared order after a save or when the ticket is no longer fillable or
  shared, and keep the owner's route unchanged` (the 13 source files, three tests and step 6's four sibling-plan
  lines), then `docs [knowledge]`, then `docs [plans]`: the notes' Phase 1 and Phase 2 results and this plan's status
  line flipped to `implemented <date>`.

## Coverage

| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| Block 1: the three contract test files pass 37 of 37 (before the change: 8 failed and the route suite cannot load); the jest suite without `App.test.tsx` passes with at least 149 tests (138 at HEAD). | Phase 1 / main agent (tests), Subagent 1 (code) | the three test files; the 13 source files |
| Block 2: the 16 files ESLint-clean with no warning and Prettier-clean; no tsc line in them; repo tsc between 400 and 509 lines under `src/` and `__tests__/` (509 at HEAD). | Phase 1 / Subagent 1, main agent | the 16 files |
| Device (Phase 2, Samsung `RFGL517Q14Y`, account B unless named): D1 B fills ticket 3 and sees it ready; D2 A sees B's details on ticket 3; D3 A fills ticket 4 first and B's save closes the sheet and reloads (31003); D4 A cancels ticket 1's share and B's save closes the sheet and reloads without ticket 1 (32001); D5 A's own sheet still loads. | Phase 2 / main agent | device legs D1-D5 |
| BEFORE: Phase 1 step 3 records B's ticket 3 with the lock, no "Fill in details" and no banner; block 1 line 1 is red, and block 3 lines 1-9 and block 4 lines 1-3 exit non-zero at HEAD (Baseline). | Phase 1 steps 3-4 / main agent | device, HEAD build; contract tests before Subagent 1 |
| Artifacts: `src/mappings/getTicketHolder.ts`, `src/screens/OrderDetails/holder/holderRoute.ts`, `__tests__/holderRoute.test.ts`. | Phase 1 / Subagent 1 (two), main agent (test) | brief steps 1 and 4; notes "Contract tests" |
| Wiring: block 3 greps the consumers: `SharedOrderScreen` passes `load` while focused; `HolderSheetProvider` reads the share and builds the route; the sheet and form hook take the route and call `loadHolderForm`/`saveHolder`; the carousel always mounts the provider and banner; `ticketHolder.ts` uses the shared parser; the owner keeps `refetchAll`. Block 4 proves the retired forms are gone, no contentId in `src/screens/SharedOrder`, nothing silenced. | Phase 1 / Subagent 1 | brief steps 2, 6-12 |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- Any Ticketing.Web, order-service or Teller change; the handoff's out-of-scope list (Transfer, promo modal,
  Bulgarian, sender notification).
- A tickets-only refresh path (rejected in your answer 2); a refresh after a failed reload other than the error screen's
  Try again.
- Refactoring `TicketCarousel` or `useTicketHolderForm` beyond the route change; `HolderLockedBox`'s null guard stays.
- The reservation-store coupling of the shared fields (→ knowledge:concerns/holder-sheet-reservation-store.md).
- iOS device checks.
