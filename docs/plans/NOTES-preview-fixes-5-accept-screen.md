# Notes: PLAN-preview-fixes-5-accept-screen

Evidence for `docs/plans/PLAN-preview-fixes-5-accept-screen.md`, gathered 2026-11-30 at `e0eb895e` on `release/1.6.0`.

## Prototype values (app frame)

The accept page is an app-frame page (`.mc.a`, 14px base); its sheets render outside the frame at 16px (→
knowledge:concerns/prototype-reading.md). The device frame is 390×844 with a 44px status bar (`.a-status`, `:656`).

| Issue | Prototype | App at HEAD |
| --- | --- | --- |
| I2 | `landing()` app branch → `.a-accept` (`:1247`): `padding:153px 16px 32px`, column, gap 24 (`:697`); `.intro` centred, gap 8; `.t3d` 84×84 `IMG.tickets3d` (`:699-702`, `:1241`); `.rc-btns` gap 16, margin-top 3 (`:533`, `:704`) | `styles.page` `justifyContent: 'center'`; no image; title, 8, subtitle, 24, card, 27, Accept, 16, Back to homepage |
| I3 | `recCard()` title `t('rec.' + kind + 'Title')`, `kind` = share or transfer by scenario (`:1239-1241`); `rec.shareTitle` "Tickets shared with you", `rec.transferTitle` "Tickets waiting for you" (`:838`, `:841`) | `view === 'otherAccount' ? 'Tickets waiting for you' : 'Tickets shared with you'` |
| I4 | `overlay()` guest sheet: `.signin` with `IMG.login3d`, `h2` `rec.signInPrompt`, Sign in (`:1324`); `.signin` gap 16, `h2` 18/22 800 (`:505-508`); `.dev .signin` padding 24/16/32, img 96, button full width (`:611-613`) | `BottomSheet image={profile_3d}` (84, Spacer 4), text `body2` regular, Spacer 24, Sign in |
| I5 | `recNotice()`: viewer `other` → "Almost there", `owner`, `inactive` all go through `notice()` (`:1251-1260`), which draws `ic('warnOutline', 40)` above the `h2` (`:1262`); `.notice h2` margin-top 8, 18/22 (`:513`); `.dev .m-x` hidden (`:604`) | notices: `MoreIcons` `warning-sign` 48 orange; Almost there: no icon |
| R3 | app order tile `.a-order`: flex, space-between, gap 8, min-height 40 (`:665`); `.l` column, gap 4 (`:719`); `align-items:flex-end` "the ticket count sits on the label row, bottom right (Figma app 9127:19621)" (`:742-744`); `.lbl` 14/17, padding 4/8, nowrap, ellipsis (`:355`) | pill `Text` without `numberOfLines`; `styles.row` `alignItems: 'center'`, no gap |
| R4 | Orders tile `.lbl sm` (`:1228`): 12/15 (`:356`); `.dev .oh-tile .top .l` column, gap 6 (`:720`) | `SharedByPill`: Spacer 4, text `caption` 14 |

`ICONS.warnOutline` (`:763`): 40×40, a triangle path stroked `#FCB041` width 2, round caps and joins, an exclamation
stroke, and a filled dot. Theme `orange[500]` is `#fcb041` (`src/theme/index.ts:119`).

Not taken (left out on the page): `.notice h2` margin 8 against `BottomSheet`'s Spacer 4; sheet titles 18/22 against
`BottomSheet`'s title without a line height; `.a-accept .intro h2` line height 18 and `p` 20; `.o-tile .sep` margin
6/12 against `ShareInviteCard`'s 8/8.

## Images

- Prototype `tickets3d`: PNG 252×252, 35,061 bytes, sha256 `a0146519…8927`. `assets/images/orders_3d.png`: 252×252,
  35,109 bytes, sha256 `6fadd115…29b2ef`. Pixel compare (PowerShell `System.Drawing`): with alpha-weighted colour, 27
  of 63,504 pixels differ by more than 32 (all inside 34,87-219,182, anti-aliased edges); both corners transparent.
  Viewed side by side: the same two-ticket picture. `LinkOrderContent.tsx` shows it at 84 on the vending page.
- `login_3d.png` (batch 4): 248×248, sha256 `fdf1c8a1…f58f`, the prototype's `login3d` byte for byte.

## Test data (node 04, read only, 2026-11-30 09:55)

`orders.TicketShare` rows of the owner's orders (`SenderUserId` of 3565554037, 7687682710, 5436580554):
- Account B (`AcceptedByUserId` `5e219571…`, "George2") accepted two shares of order **5305818380** on 2026-11-25:
  `7372dada…` (email, A) and `b8b41414…` (link, A). So B's Orders list already holds a shared order: R3 and R4 need no
  new accept.
- 3565554037: `195f7768…` email to B, P, expires 2026-12-02 07:37:43 UTC (ticket 3); `a3571160…` email to B, C
  (cancelled in batch 4, its email is in B's inbox: the inactive-notice link); `50c4dc9b…` X (expired, re-shared).
- Account C ("George3", `0cfedfa1…`) has accepted shares too; its Orders list is blocked (R1, no mobile number).

## Baselines (e0eb895e, Git Bash)

- `npx eslint -f compact` on the four existing files: rc 0; 7 warnings, all `react-native/no-inline-styles`: 6 in
  `OrderDetails.tsx` (the `{ paddingHorizontal: 16 }` wrappers), 1 in `OrderHeader.tsx` (`{ marginLeft: 8 }`). The
  block 2 JSON lines print `0/6` and `0/1` (rc 0 both).
- `npx prettier --check --end-of-line auto`: `ShareInviteScreen.tsx`, `ShareInviteNotice.tsx`, `OrderHeader.tsx` clean;
  `OrderDetails.tsx` rc 1 (its PENDING branch indent, `alignSelf: 'flex-start'` without a trailing comma).
- `npx tsc --noEmit -p .`: rc 2, 544 `error TS` lines, 509 start `src/`; `OrderHeader.tsx` 4 (46, 50, 58, 74), none
  in the other files.
- `MSYS_NO_PATHCONV=1 npx jest --ci --json --testPathIgnorePatterns /node_modules/ /build/ __tests__/App.test.tsx`:
  success, 26 suites, 135 of 135.

## Dry runs (detached worktree `build/wt-b5` at HEAD; removed after)

- Method: `git worktree add --detach build/wt-b5 HEAD`; run from inside it with the repo's tools
  (`node ../../node_modules/jest/bin/jest.js`, `…/eslint/bin/eslint.js`, `…/prettier/bin-prettier.js`,
  `…/typescript/bin/tsc`). Unlike a `src/` copy, its `babel.config.js` aliases resolve inside the worktree (→
  knowledge:concerns/probe-copy-alias-resolution.md). `git worktree remove --force` unregistered it but could not
  delete the folder while the Bash shell's working directory was inside it ("Permission denied"); once the shell left
  it, PowerShell `Remove-Item -Recurse -Force` removed it (seen again on the 2026-11-30 fold).
- The test at HEAD: `Tests: 3 failed, 3 total` — I2/I3 `Expected value: "orders_3d.png"`, `Received array: []`; I4
  `Received` `[]` against `['login_3d.png']`; I5 `[]` against `[40]`.
- The brief's edits (16 snippets, each found exactly once, plus the new icon): `Tests: 3 passed, 3 total`. First
  draft: Prettier split the one-line `<ShareInviteNotice …/>` (the file would reach 400 lines), so the brief writes it
  over lines and keeps the two image styles on one line each: 394 lines. tsc first flagged two `node.type === 'Sheet'`
  comparisons in the test (TS2367); the final text compares through `typeOf`.
- Edited tree: ESLint `--max-warnings 0` clean on `src/screens/ShareInvite`, the icon and the test; the same 7
  warnings in the other two files; Prettier clean on all but `OrderDetails.tsx`, whose only differences from Prettier's
  output are the pre-existing ones; tsc 509 `src/` lines, none in the new or ShareInvite files or `OrderDetails.tsx`,
  `OrderHeader.tsx` still 4.
- Mutations, each `1 failed, 2 passed`, restored `3 passed`: title ternary back (I2, I3); `signInImage` →
  `profile_3d.png` (I4); `lineHeight: 22` removed (I4); `icon={undefined}` in the notice (I5); `AlmostThereSheet` as
  `<BottomSheet` (I5).
- Blocks 3-4 (20 lines, decision 1 (a) form) run line by line: HEAD `11111111111221111111` (the two icon-file lines
  exit 2: no file), edited tree all `0`.
- Fold of answer 1 (b), 2026-11-30, on a new worktree with the brief's (b) step 8: `OrderDetails.tsx` 272 lines;
  ESLint `0/6` (the same `no-inline-styles` warnings, no hooks warning); Prettier differs from the file only in the
  pre-existing PENDING-branch indent and comma (the edited `<View style={rowStyle}>` line there keeps the indent);
  tsc 509 `src/` lines, none in `OrderDetails.tsx`, `OrderHeader.tsx` 4; the contract test 3 of 3. Blocks 3-4 (now
  23 lines: the row line became three, plus one negative) line by line: HEAD `11111111111221111111111`, edited tree
  all `0`. `PLAN-share-tickets`' nine `rg` lines: all `0`.
- `PLAN-share-tickets` lines over these files (`:256-257`, `:259-260`, `:267`, `:284-286`, `:291`), its ESLint
  `--max-warnings 0` over `src/screens/ShareInvite` and its Prettier glob `src/screens/ShareInvite/**`: all 0 on the
  edited tree. Its tsc and ESLint maps (`:233`, `:237`) cap `OrderHeader.tsx` at 7 tsc lines and 0 ESLint errors,
  `OrderDetails.tsx` at 0 and 0: held (4, 0, 0, 0).

- Fold of A and B, 2026-11-30. B's block 4 line (no `eslint-disable` or `@ts-*`), run as written: repo root at HEAD
  exits 1 (rg exits 2: the icon and the test do not exist yet); a fixture of the four files at HEAD plus the brief's
  icon and test text exits 0; the same fixture with `// eslint-disable-next-line …` appended to
  `ShareInviteNotice.tsx` exits 1. Blocks 3-4 are now 24 lines. A's step 8 code comment is shorter text on one line:
  no gate reads it.
- Why the Pending badges stay up (A): `styles.pendingContainer` has `alignSelf: 'flex-start'`
  (`OrderDetails.tsx:252`), which overrides the row's `alignItems`; the IRIS-pending and unpaid-fee rows put that badge
  on the right, and their count sits in its own row below. `canceledContainer` has no `alignSelf`, so a cancelled
  shared order's badge goes to the bottom with the row.

- Fold of C, 2026-11-30: block 4's last line also matches a file-level `/\*\s*eslint\s` comment. Run as written
  (`rc=0; rg -q '…|/\*\s*eslint\s' … || rc=$?; test "$rc" -eq 1`): repo root at HEAD exits 1 (the icon and the test do
  not exist yet); the good fixture (the four files at HEAD plus the brief's icon and test text) exits 0; the fixture
  with `// eslint-disable-next-line …` in `ShareInviteNotice.tsx` exits 1; with `/* eslint
  react-native/no-inline-styles: "off" */` at the top of `OrderDetails.tsx` exits 1; with `// @ts-expect-error` in
  the icon exits 1.
- Repair of C after its fix-check, 2026-11-30: without `-U`, rg's `\s` cannot cross a line break, and ESLint 8 still
  applies a comment laid out as `/*`, newline, `eslint <rule>: "off"`, newline, `*/` (it trims the comment text). The
  line is now `rg -U -q`. Run as written: HEAD exits 1; the good fixture exits 0; the fixtures with a line-level
  disable, a one-line `/* eslint … "off" */`, the two-line layout (LF and CRLF) and `// @ts-expect-error` in the
  icon each exit 1. Forms left out on purpose: `/* eslint-env */`, `/* global */`, `/* exported */` only declare
  globals for `no-undef`, which the React Native config turns off for `.ts` and `.tsx`.

## Owner's answers (2026-11-30)

"1 (b), fold the fixes": R3's bottom alignment applies to shared orders only (`rowShared`); every other Order Details
header keeps today's centred row. Recorded in → knowledge:patterns/design-source-precedence.md.

## Open review findings

Verdict: NEEDS REVISION (plan-review, 2026-11-30, plan 8baa71ddb656)
- [closed] Decision 1 (R3's bottom alignment: every Order Details header, or shared orders only) is unanswered; answer
  (b) also needs its exact edit and block 3 line written into the plan and brief (plan-review, 2026-11-30) — folded
  2026-11-30 (owner: 1 (b))
- [closed] The page does not say that the main agent drives the device runs and makes the ticket-2 email share; the
  reading test's page-only reader could not tell who creates the share (page-sufficiency test, question 1)
  (plan-review, 2026-11-30) — folded 2026-11-30
- [closed] The page says `PLAN-share-tickets` has "11 acceptance lines" over these files, but its tsc and ESLint caps
  (`PLAN-share-tickets.md:233`, `:237`: `OrderHeader.tsx` ≤ 7 tsc lines, `OrderDetails.tsx` 0, both 0 ESLint errors)
  read them too and are not named; they hold on the edited tree (4, 0, 0, 0) (plan-review, 2026-11-30) — folded
  2026-11-30
- [closed] The page's R3 bullet and the brief's step 8 code comment say a shared order's whole header row goes to the
  bottom in all five order states, but in the IRIS-pending and unpaid-fee states the right-hand badge uses
  `styles.pendingContainer`, whose `alignSelf: 'flex-start'` (`OrderDetails.tsx:252`) overrides `rowShared`: that badge
  stays top right, as today, and only the gap of 8 changes. Behaviour is right; the wording overstates it (fix-check,
  2026-11-30) — folded 2026-11-30 (owner: "fold A and B")
- [closed] No line in blocks 1-4 guards `PLAN-share-tickets.md:297-298` (no `eslint-disable` or `@ts-*` in
  `src/screens/ShareInvite` or added anywhere since `4dd29485`): a worker silencing a warning to pass block 2 would
  leave this plan green and that plan red. None of the five files has one at HEAD (`rg` rc 1, 2026-11-30)
  (fix-check, 2026-11-30) — folded 2026-11-30 (owner: "fold A and B")
- [closed] Block 4's suppression line looks for four markers only; a file-level `/* eslint <rule>: "off" */` comment
  uses none of them and would pass both it and block 2's `--max-warnings 0`. None of the edited files has any
  `eslint` comment at HEAD (`rg -n eslint` rc 1, 2026-11-30) (fix-check, 2026-11-30) — folded 2026-11-30 (owner: "C:
  yes"); the fold failed its fix-check (a two-line `/*` … `eslint` comment slipped past rg without `-U`); repaired
  with `rg -U -q` and dry-run (Dry runs, "Repair of C"); repair accepted by the owner 2026-11-30 ("C: accept the
  repair")
- [closed] The brief's new bullet says `PLAN-share-tickets.md:297-298` also fail on a marker in any file the worker
  owns; not for the new, untracked `WarningOutlineIcon.tsx` before it is committed (`:297` diffs tracked files, `:298`
  lists `src/screens/ShareInvite` and `SendTicketsIcon.tsx`, not the icon). Block 4 still covers it (fix-check,
  2026-11-30) — folded 2026-11-30 with C; the fix-check passed the corrected sentence ("once staged" since)
- Probe for the fix-check's citation point, 2026-11-30: `PLAN-share-tickets.md:297` and `:298` run as written at HEAD
  both exit 0 (pass); `:298` covers `src/screens/ShareInvite`. The batch adds no marker (block 4), so they stay green.

## Device facts used

- Samsung `RFGL517Q14Y`: 1080px wide, 2.8125 px per dp; the status bar ends at y 100
  (→ knowledge:concerns/preview-device-run-2026-11-25.md, keyboard item). So the accept page's picture starts at
  100 + 430 = 530 and sits at x 422 (84dp centred), the sign-in sheet's at x 405 (96dp centred).
