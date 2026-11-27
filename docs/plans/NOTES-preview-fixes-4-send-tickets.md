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
