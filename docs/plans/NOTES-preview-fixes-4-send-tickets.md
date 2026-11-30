# Notes: PLAN-preview-fixes-4-send-tickets

Evidence for `docs/plans/PLAN-preview-fixes-4-send-tickets.md`, gathered 2026-11-27 at `af575b65` on `release/1.6.0`.

## Prototype values (app frame)

The prototype renders a sheet (`overlay()`) inside `.dev` but outside `.mc.a` (`docs/design/prototype.html:1437`), so
sheet text inherits the body's 16px/20px (`:270`), not the app frame's 14px (`:663`). That is the app's `body2` (16);
18 is `body1`, 14 `caption`, 12 `overline` (`src/theme/index.ts:149-152`).

| Issue | Prototype | App at HEAD |
| --- | --- | --- |
| S6 | step 2 row label = `ticketLabel(k, 'sender')`: share label, else "Holder details needed" (`:1084-1091`, `:1343-1345`) | label only when `row.state !== 'available'` (`SelectTicketRow.tsx:49-56`) |
| S7 | `<hr class="sep">` only between rows (`:1346`); `.sep` margin 16, `--line-100` = grey-600 `#d8dbe0` (`:21`, `:328`); `.dev .sel-foot` border-top grey-500 `#edf1f6` (`:606`); `.row .cb` 24 (`:459`) | divider after every row, `Divider` default `grey[500]`; footer `paddingTop: 16` only; checkbox 20 |
| S7 (E1) | `.sel` gap 16 between "Select all" and the list (`:454`, `.dev .sel` `:605`) | `Spacer 24` |
| S8 | `.opt .tx` gap 8, `.opt .h` 600 at 16, description inherits ink-900; disabled: `.h` 60% ink, description and `.ic` opacity .6, tag full (`:443-450`); both cards have `ic('chevright')` (`:1338-1339`) | title `body1` (18), Spacer 4, description `darkBlue[300]`, no arrow on Transfer |
| S9 | `.m-body` gap 16 (`:1351`); `.blk` gap 16, `.hd` gap 4, `.t` 600 at 16, `p` ink-900 (`:484-487`); `.mail-row` gap 24 (`:488`); `.or` padding 0 inside the gap 16, colour grey-700 `#a8abaf`, lines grey-500 (`:490-491`, `:1353`); `.fmsg` 12px, margin-top 8 (`:480`) | intro Spacer 24; block title `body1`; description `darkBlue[300]`; `emailRow.paddingTop` 8; field-to-Share 8; "or" margin 24, `darkBlue[300]`; error margin 4 |
| S10 | `.dev.app .m-btns{flex-direction:column-reverse;gap:8px}` (`:607`): primary on top; `.m-pad` gap 16 (`:431`) | `ButtonPair horizontal`; text-to-buttons Spacer 24 |
| S11 | `.dev .signin` column, centred, gap 16, img 96 (`:505-508`, `:611-613`), `h2` 18/22 800; image `IMG.login3d` (`:1334`) | text `body2` regular, Spacer 24, button; no image |

`#app>.scrim` rules (`:749-758`) style the desktop modal only; in the device frame the scrim is not a direct child of
`#app`.

## Figma (read only, file `NygfMfTust1UWs30vX3qgU`, 2026-11-27)

- "Select tickets" (`9127:17032`): a divider under every row, the last too; a footer border; "Select all" to the first
  row about 24. The prototype drops the last divider and uses 16; the prototype wins (owner's rule).
- "Prompt login" (`9127:19712`, the recipient's sign-in sheet): the person-with-bell image, the app's `profile_3d.png`.
  The prototype's `login3d` is a different picture (a person with tickets). Hence decision 1 (answered 1 (a)).

## Images

- Prototype `login3d`: PNG 248×248, RGBA, corner pixel (0,0,0,0), 34,350 bytes, sha256
  `fdf1c8a146382895eaf07ff80dbed917ea2bebb5d2fe34f94d56dea407b6f58f`; the plan's `node -e` cut and a separate Python
  decode gave the same bytes.
- `assets/images/profile_3d.png`: 252×250, RGBA, corner (0,0,0,0). Used by `ShareInviteScreen.tsx:29`,
  `ProfileLoginPromptScreen.tsx:50`, `LinkOrderLoginPrompt.tsx:23`, `Search/LoginPrompt.tsx:26`,
  `ReservationLoginPrompt.tsx:40`.
- At 96dp on the Samsung (2.8125 px/dp) 270px: the 248px source scales up 9%, as `profile_3d` does at 84dp elsewhere.

## Test data (node 04, read only, 2026-11-27 18:20)

The query of → knowledge:concerns/kiosk-test-data.md, limited to orders with a ticket missing holder details or the
three known orders: 5436580554 (2 tickets, 1 without a holder row), 3565554037 (4, 3: tickets 1, 3, 4), 7687682710
(4, 0). 3565554037 ticket 3 is the batch 3 pending email share to account B, so its card and row show the share label.
Guest link content id of 3565554037: `60451d02-0c00-43be-acee-b50f00dc40e8`
(`docs/plans/NOTES-preview-fixes-3-ticket-card.md`, Phase 2).

## Guest path

`linking.js:202-235` sends `/{locale}/order-details/{id}` to `SearchStack` `EventDetails` (category `order-details`),
whose WebView interception navigates to `ORDER_DETAILS` with the content id (`EventDetailsScreen.tsx:552`, `:809`).
`DESIGN-share-tickets.md` (Visibility, Guest) offers Send tickets for reason `guest` and keeps the flow when Order
Details is in `HomeStack` or `SearchStack`. Not run on a device before; batch 2 left `GuestStep` grep-only
(`PLAN-preview-fixes-2-sheets.md`, Phase 2). The plan's Phase 1 step 1 is its first device run.

## Baselines (af575b65, Git Bash)

- `npx eslint -f compact` on the seven source files: no output, rc 0. `npx prettier --check --end-of-line auto`: clean.
- `npx tsc --noEmit -p .`: rc 2, 544 `error TS` lines, 509 start `src/`, none in the seven files.
- `MSYS_NO_PATHCONV=1 npx jest --ci --json --testPathIgnorePatterns /node_modules/ /build/ __tests__/App.test.tsx`:
  `success true`, 25 suites, 132 of 132.
- Block 1 line 1's form: with `--testPathIgnorePatterns /build/` a positional `__tests__/ticketLabel.test.ts` ran 1
  suite; without it 2 (a copy under `build/probe-b4/__tests__/`), so a leftover planning copy cannot double the count.
- Sibling plans: no acceptance line of `PLAN-share-tickets`, `PLAN-preview-fixes-1/2/3` reads a form this batch
  retires (batch 3's `HolderTag` lines and style regex stay true: only `export` is added).
- Sibling ownership (fold, 2026-11-27; repaired after its fix-check): `PLAN-share-tickets.md:94` owns
  `src/screens/OrderDetails/sendTickets/*` and `TicketTitle.tsx`, so all seven files; `TicketTitle.tsx` is also in
  batch 3's and `PLAN-ticket-holder-after-purchase`'s tables; `ShareStep.tsx` and `CancelShareConfirm.tsx` in batch
  1's (written and read-only); `ShareStep.tsx` and `SendTicketsFlow.tsx` in batch 2's (read-only and written). A
  file-name grep missed the `sendTickets/*` glob. Their 12 acceptance `rg`/`test`/`rc=` lines that name these files, the
  `sendTickets` directory or `TicketTitle.tsx`, run on `src/` and on `build/probe-b4/src`: `0` on both for 11; the
  12th, `PLAN-share-tickets.md:232`, exits 1 on both because it reads `$T`, a tsc output file that plan's run creates
  (the edited copy has no tsc line in these files, Dry runs).

## Dry runs (build/probe-b4 = copy of `src/` with the brief's edits; build/probe-b4h = HEAD copy; both deleted in Phase 1 step 2)

- Edits applied by `probe_b4_edits.py` (each old snippet exactly once). Function sizes after: `SelectTicketRow` 49,
  `MethodStep` 42, `CancelShareConfirm` 43, `GuestStep` 17, `SelectStep` 31; files: `SendTicketsFlow` 260,
  `ShareStep` 372, `TicketTitle` 160.
- The test, Prettier-formatted: ESLint and Prettier clean; edited copy `Tests: 3 passed, 3 total`; HEAD copy
  `Tests: 3 failed, 3 total` (S6 `Received array: []`; S7 `Expected: 2, Received: 3`; S10 order `['No', 'Yes, cancel']`).
- First draft imported `Divider` and mocked the buttons by relative path: in a copy those resolve to the copy while the
  components' `@components` imports resolve to the repo, so S7 counted 0. The final text uses the alias paths, as the
  components do.
- Mutations on the edited copy, each `1 failed, 2 passed`, restored copy `3 passed`: holder pill over the share label;
  divider after every row; checkbox left at 20; "Yes, cancel" wired to `onNo`.
- tsc with both copies present: no line for the seven files or the test in the edited copy; the HEAD copy's test has
  one (TS2322, `isLast` not in the props), as expected. Both copies show 517 `src/` lines against the repo's 509; the
  8 extra are in `RootNavigation`, `NoInternetScreen`, `Onboarding`, `SplashScreen` (copy paths), not in these files.
- ESLint (`--no-ignore`) and Prettier on the seven edited files: clean.
- Blocks 3-6 (24 lines) via `b4_dryrun.sh`, paths rewritten to each copy: edited `0` on all 24; HEAD `1` on all 24.

## Owner's answers (2026-11-27)

"1 (a), 2 (a), 3565554037 is fine, fold": the prototype's sign-in image as `assets/images/login_3d.png`; E1-E5 change
too; the test order is 3565554037. Recorded in → knowledge:patterns/design-source-precedence.md.

Planning knowledge for the approval commit: `docs/knowledge/concerns.md`, `docs/knowledge/concerns/prototype-reading.md`,
`docs/knowledge/concerns/probe-copy-alias-resolution.md`, `docs/knowledge/patterns.md`,
`docs/knowledge/patterns/design-source-precedence.md`, `docs/knowledge/log.md`.

## Open review findings

Verdict: NEEDS REVISION (plan-review, 2026-11-27, plan 06ca80c9d081)
- [closed] Owner decision 1, the S11 image: (a) the prototype's `login_3d.png` (recommended) or (b) the app's `profile_3d.png` (plan-review, 2026-11-27) — answered 1 (a), folded 2026-11-27
- [closed] Owner decision 2, the five extra prototype values E1-E5: (a) fix them (recommended) or (b) the handoff's list only (plan-review, 2026-11-27) — answered 2 (a), folded 2026-11-27
- [closed] Goal and Coverage name none of decision 2 (a)'s five values, though the page and blocks 3-6 build and grep them (plan-review, 2026-11-27) — folded 2026-11-27
- [closed] The page does not say `TicketTitle.tsx` is also in `PLAN-preview-fixes-3-ticket-card`'s ownership table, nor that its and `PLAN-share-tickets`' acceptance lines over it stay green (page-sufficiency test, question 2) (plan-review, 2026-11-27) — fold failed its fix-check (the page missed `PLAN-share-tickets`' `sendTickets/*`); repaired: the page now names it for all seven files (fold, 2026-11-27); repair accepted by the owner 2026-11-27
- [closed] The two knowledge pages written while planning (`concerns/prototype-reading.md`, `concerns/probe-copy-alias-resolution.md`, and the `concerns.md` index) are in no commit, and nothing updates the image section once decision 1 is answered (plan-review, 2026-11-27) — folded 2026-11-27
- [closed] No instruction if sharing 3565554037 ticket 3 to B again fails after "Yes, cancel" (plan-review, 2026-11-27) — folded 2026-11-27
- [closed] The Goal's "the ticket header's holder pill is unchanged" had no BEFORE reading, so a padding or wrap change would pass Phase 2 step 6 (fix-check, 2026-11-27) — repaired: Phase 1 step 1 records the pill's text and pill bounds; step 6 compares them (±3) (fold, 2026-11-27); repair accepted by the owner 2026-11-27

## Phase 1 BEFORE on the device (2026-11-30, Samsung RFGL517Q14Y, debug build attached to Metro, HEAD b764ff67)

Screenshots in `build/preview-b4/` (git-ignored). Bounds in px (1dp = 2.8125px).

### Step 1 (02-step1-before.png)
- Share title 93,1456,876,1529 (h73); description 93,1540,876,1716: gap 11 (4dp). Description darkest #696781 (191,1559); title darkest #0d0c1c.
- Transfer card 45,1809,1035,2115; title 93,1860,288,1933; tag 311,1857,600,1937; description 93,1947,989,2067; no arrow node.
### Step 2 (03-step2-before.png top, 04-step2-end-before.png end)
- Ticket 3's 27 Nov email share to B (50c4dc9b…, status P) expired 2026-11-29 15:22 UTC: no row shows a label at all; tickets 1, 3, 4 "Full name -" have no holder pill (S6 symptom).
- "Select all" 45,488,238,533; first row top 601: gap 68 (24dp). Checkbox text nodes 57 wide (20dp): 45,601,102,…
- Row 1 ends 1026; divider 45,1071,1035,1074 (3px), next row 1118 (45 above and below).
- End of list: last row (ticket 4) 1417-1842; divider 1887-1890 #edf1f6 under it; x 5 and x 540 white 1891-1980; Continue 1981-2116 (no footer border).
### Step 3 (05-step3-before.png, 06-step3-error-before.png), ticket 2
- Intro 45,937,1035,1057; "Send by email" 1124-1197 (h73): intro gap 67 (24dp). Description 1208-1328; field row 1397-1532: gap 69 (24dp incl. paddingTop 8).
- Field 45-755, Share 777-1035: gap 22 (8dp). "or" 518,1599,561,1664: 67 above (from 1532) and 67 below (to "Copy link" 1731). "Copy link" title h73, description 1815-1935.
- Darkest pixel: "or" #696781; both descriptions #696781.
- Share with the field empty (keyboard up, sheet moved 61 up): field row bottom 1471, error "Enter an email address." 45,1482,755,1531: 11 under (4dp).
### Data change
- Re-shared ticket 3 (226299307) by email to B from step 3 at 09:14 local: new share a3571160-0282-456c-bb0b-8518b5c3d5c5, P, expires 2026-12-02 07:14:23 UTC; the expired 50c4dc9b… became X. Step 2 then showed ticket 3 "Shared, not accepted yet" 372,1647,835,1704 and "Cancel share" (09-step2-ticket3-pending-before.png).
### Cancel confirm (10-cancel-confirm-before.png)
- Title 45,1619,1035,1692; text 45,1737,1035,1913; buttons top 1981: gap 68 (24dp). "No" 45,1981,518,2116 left, "Yes, cancel" 563,1981,1035,2116 right (side by side).
### Header pill (01-header-pill-before.png), ticket 1
- Text "Holder details needed" 608,857,1012,914; pill ViewGroup 586,846,1035,925.
### Guest (11-guest-before.png)
- Signed A out (Profile → Sign out → Yes; `isAuthenticated` false). `am start -d https://preview.more.com/gr-el/order-details/60451d02-… -p com.more.morecom` opened Order Details 3565554037 (the preview form worked; the www form was not needed). Manage your order → Send tickets offered the guest step: text 45,1848,1035,1913 (h65, one line), no image, Sign in 45,1981,1035,2116: gap 68 (24dp). Left signed out for Phase 2 step 1.

### Phase 1 steps 2-3
- `__tests__/sendTicketsLayout.test.tsx` written as the brief has it: at HEAD `Tests: 3 failed, 3 total` (S6 `Received array: []`; S7 `Expected: 2, Received: 3`; S10 order). ESLint rc 0, Prettier clean.
- `assets/images/login_3d.png` cut from the prototype: 34,350 bytes, 248x248, sha256 fdf1c8a1…f58f (block 5 last line).

## Phase 1 steps 4-5: implementation and gates (2026-11-30)

- Subagent 1 (`software-engineer`) applied the brief's 11 steps to the seven files: `Tests: 3 passed, 3 total`. Red
  proof (each `Tests: 1 failed, 2 passed, 3 total`, green after the revert): S7 `{false ? null`, S7 `size={20}`, S10
  "Yes, cancel" on `onNo` (Subagent 1); S6 `isHolderPending` before the share state (main agent).
- `code-reviewer`: one finding, fixed. S7 counted every `Divider` (`toBe(2)`), so `isLast={index === 0}` passed while
  the divider under the last row came back. The test now reads each row's own dividers, `[1, 1, 0]`; that mutation is
  red (`× S7`, 1 failed, 2 passed), and the source was reverted. Suggestions not taken (shared label-pill component,
  moving `HolderTag` beside `ShareLabel`, busy wiring in S10's mocks). Confirming review: no findings.
- Blocks 1-6 on the final tree: all rc 0; contract `Tests: 3 passed, 3 total`; suite `Tests: 135 passed, 135 total`;
  ESLint and Prettier clean; no tsc line in the eight files; repo tsc 509.

## Phase 2 AFTER on the device (2026-11-30, Samsung RFGL517Q14Y, same build, Metro reload after the gates)

Step 0: blocks 3-6 rc 0 on the tree Metro serves; `curl -X POST localhost:8081/reload`; LogBox silenced.

### S11 guest (21-guest-after.png), signed out, preview order link
- Image 405,1483,675,1753 (270x270, left 405: centred); heading 45,1798,1035,1935 (two lines, centred, extrabold in
  the screenshot); Sign in 45,1980,1035,2115. Image to heading 45, heading to Sign in 45. Not visibly soft at 96dp.
- Sign in → custom tab (preview-login) → A's email and password: same process (pid 24206), `isAuthenticated` true; the
  app showed the Orders tab list ("Viewed screen: Orders"), with no Order Details and no sheet. No continuation, unlike
  `DESIGN-share-tickets.md` D6 ("If the screen survives sign-in (Order Details in HomeStack or SearchStack), it …
  restarts"). This batch does not touch the sign-in path; reported, not fixed.

### Step 6 header pill (25-header-pill-after.png)
- Text 608,857,1012,914, pill 586,846,1035,925: identical to BEFORE.

### S8 step 1 (26-step1-after.png)
- Share title 93,1385,876,1450 (h65, BEFORE 73); description from 1472: gap 22 (BEFORE 11). Description darkest
  #0d0c1c (BEFORE #696781).
- Transfer: arrow node 919,1893,987,1962, darkest pixel #6e6d77 (muted; the Share arrow #0d0c1c).

### S6, S7, E1, E2 step 2 (27-step2-after.png top, 28-step2-end-after.png end)
- Labels: ticket 1 "Holder details needed" (pill 361,578,810,657, pixel #fee7c4); ticket 2 none; ticket 3 "Shared, not
  accepted yet" and "Cancel share" (its share label wins over its missing holder details); ticket 4 "Holder details
  needed" (#fee7c4).
- Checkbox nodes 68 wide (24dp; BEFORE 57). "Select all" bottom 533 to the first row 578: 45 (BEFORE 68).
- Row dividers #d8dbe0 (y 1151-1152, 1669); BEFORE #edf1f6.
- End of list: the last row ends 1887; x 540 white 1887-1931, then the footer border 1932-1935 #edf1f6 (footer node
  0,1933,1080,2116; #edf1f6 at x 5 and x 1075); Continue from 1981. No divider under ticket 4.

### S9, E3, E4 step 3, ticket 2 (29-step3-after.png, 30-step3-error-after.png)
- Intro bottom 1163 to "Send by email" 1208: 45 (BEFORE 67). Block titles h65 (BEFORE 73). Description bottom 1404 to
  the field row 1449: 45 (BEFORE 69).
- Field 45-710, Share 777-1035: 67 (BEFORE 22). Field row bottom 1584 to "or" 1629: 45; "or" bottom 1694 to "Copy link"
  1739: 45 (BEFORE 67 each).
- "or" darkest #a8abaf (BEFORE #696781); both descriptions #0d0c1c (BEFORE #696781).
- Share with the field empty: field row bottom 1512, error 45,1534,710,1583: 22 under (BEFORE 11).

### S10, E5 cancel confirm (31-cancel-confirm-after.png)
- Text bottom 1778 to "Yes, cancel" 45,1823,1035,1958: 45 (BEFORE 68); "No" 45,1981,1035,2116: 23 below, both full
  width; "Yes, cancel" filled primary on top, "No" outline below.
- "No": step 2 again, share kept. "Cancel share" → "Yes, cancel": "Share cancelled." (32-cancel-3.png), the sheet
  closed; share a3571160 C at 07:36:09 UTC. Step 2 again: ticket 3 "Holder details needed" (33-step2-after-cancel.png).
- Ticket 3 → Continue → B's email → Share: "Tickets shared. We’ve let them know." (35-share-3.png); new share
  195f7768-f1f5-464b-bb98-2f23ceded653 P, expires 2026-12-02 07:37:43 UTC; step 2 shows ticket 3 "Shared, not accepted
  yet" again (36-step2-after-reshare.png).

### Data left behind
- 3565554037 ticket 3 (226299307): one pending email share to B, 195f7768…, expires 2026-12-02 07:37:43 UTC. B got two
  emails this batch (the re-share before BEFORE and the plan's re-share), not one, because batch 3's share had expired.
- Account A signed in on the Samsung.
