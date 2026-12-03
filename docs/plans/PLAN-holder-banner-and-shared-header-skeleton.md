# Fix: holder banner during the owner's refetch, and a shared order's header skeleton

> status: implemented 2026-12-03 (approved 2026-12-03; Phase 1 gate and review green, Phase 2 D1-D4 passed on a production build) — "plan approved"; earlier review verdicts out of date (the plan-review findings were
> fixed and fix-checked); /pressure not run
> scope: confirmed 2026-12-03 — "Confirmed as described (Recommended)"; lint debt "Fix them in this change
> (Recommended)" (answers in chat; the decision is in `docs/knowledge/patterns/design-source-precedence.md`)
> codex lane: 2026-12-03 — "Claude software-engineer (Recommended)"

## Problem
Two loading states on Order Details, found by the 2026-12-02 audit of what the holder and share features added, plus
the lint debt of the file one of them lives in.
Evidence: `docs/plans/NOTES-holder-banner-and-shared-header-skeleton.md`.

| # | What is wrong, and the evidence | Who notices; cost of doing nothing |
| --- | --- | --- |
| P1 | While the owner's Order Details refetches (holder save, pull-to-refresh, return to the screen, end of polling), "Your tickets are almost ready" stays above the ticket skeleton: `TicketCarousel.tsx:83-90` renders `{banner}` in the skeleton branch. The ticket-holder plan kept it on purpose; you reversed that on 2026-12-03. | The owner sees a banner over placeholders. |
| P2 | While a shared order loads, its header skeleton is one 176×24 bar (`OrderDetails.tsx:116-127`), but the loaded header adds the "Shared by" pill (`:89-95`). The white box grows by about 28dp (78 px on the Samsung) and everything below it jumps. | Every recipient who opens or refreshes a shared order. |
| P3 | `OrderDetails.tsx` fails ESLint (6 `no-inline-styles` warnings) and Prettier (whitespace, one comma) at HEAD. | The file P2 edits cannot pass a clean gate. |

## Goal
- **Observables:**
  - Block 1: `__tests__/orderDetailsLoading.test.tsx` passes 4 of 4 (2 of 4 at HEAD: the banner test and the shared bar
    test are the regression tests); the jest suite without `App.test.tsx` succeeds with at least 149 (149 at HEAD).
  - Block 2: the two files and the test ESLint-clean with no warning and Prettier-clean; no tsc line in them; repo tsc
    between 400 and 509 lines under `src/` and `__tests__/` (509 at HEAD).
  - Device, Phase 2 (Samsung `RFGL517Q14Y`): D1 (A, 3565554037) no skeleton frame of a pull-to-refresh shows the
    banner, the loaded frame does, and the loaded order number keeps its 2026-11-30 bounds `[68,338][533,403]`;
    D2 (B, shared 5305818380) the white order box is the same height in the skeleton and loaded frames; D3 (A) the
    owner's skeleton box keeps its BEFORE height; D4 (B) the loaded pill keeps `[68,407][500,479]`. All ±3 px.
  - BEFORE: Phase 1 step 2 (HEAD) records A's skeleton frames showing the banner, B's box growing by at least 60 px,
    and A's order number and B's pill within 3 px of their 2026-11-30 bounds.
- **Artifacts:** `__tests__/orderDetailsLoading.test.tsx`; `OrderDetailsSkeleton` in
  `src/screens/OrderDetails/OrderDetails.tsx`.
- **Wiring:** block 3 greps the consumers: the carousel's skeleton branch is `withHolderSheet(<CarouselSkeleton />)`;
  `OrderDetails` returns `<OrderDetailsSkeleton />` while loading, and the skeleton reads `useSharedOrder()`;
  `SharedOrderScreen` still wraps `OrderDetails` in `SharedOrderProvider`; `OrderDetailsScreen` still passes
  `isTicketsLoading`. Block 4 proves the retired forms are gone and nothing is silenced.

## What you are approving
- **Banner:** "Your tickets are almost ready" shows only with the tickets. Whenever the ticket carousel shows its
  skeleton, the banner is hidden; it comes back with the tickets if one still needs details. The holder sheet stays
  mounted through the skeleton, as today. A recipient's reload already hides it (the reload clears the order first).
- **Shared order header skeleton:** a second bar, 154×24 with radius 4, 4dp under today's 176×24 bar, on shared orders
  only; owners' orders keep the single bar. No Figma or prototype skeleton exists for this row, so the sizes come
  from the pill measured on the Samsung on 2026-11-30 (25.6 × 153.6dp; loaded column about 52dp).
- **Lint debt in `OrderDetails.tsx`:** one `wrapper` style replaces the six inline `{ paddingHorizontal: 16 }`;
  Prettier re-indents the pending-payment branch and adds one comma. Nothing on screen changes.
- **Sibling plan:** `PLAN-preview-fixes-5-accept-screen.md:108`, which pins that file at 0 errors / 6 warnings,
  becomes `# superseded by PLAN-holder-banner-and-shared-header-skeleton: …` with a `0/0` replacement, in the code's
  commit.
- **Other plans' checks:** every check in another plan that reads the two files (by name, folder, `src` or the whole
  repo) keeps its HEAD result; four repo-wide tsc caps already fail at HEAD (they count `build/` copies). Step 6
  runs them all, one line at a time (notes, "Sibling plan checks").
- **Left as history:** `PLAN-ticket-holder-after-purchase.md:384`, a one-off device check that expects the banner to
  stay through a save's refetch, now describes the old behaviour. It is not re-run, and it is not edited.
- **Knowledge:** your decision is recorded (not committed yet). After Phase 2, the ticket-holder page gains the banner
  rule, and the size concern gains `OrderDetails` (about 98 lines, over the 50-line cap, not refactored here).
- No new text, no new dependency, no data written on any server.

`Yours to decide:` none left. Answered 2026-12-03: scope as described; fix the lint debt now; the Claude lane.

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Subagent 1 — loading states | `software-engineer` | `src/screens/OrderDetails/TicketCarousel.tsx`, `src/screens/OrderDetails/OrderDetails.tsx` | `__tests__/orderDetailsLoading.test.tsx`, `src/screens/OrderDetails/SharedOrderContext.tsx`, `src/screens/SharedOrder/SharedOrderScreen.tsx`, `src/screens/OrderDetails/OrderDetailsScreen.tsx`, `node_modules/react-native-skeleton-content-nonexpo/lib/SkeletonContent.js` | `docs/plans/briefs/holder-banner-and-shared-header-skeleton/phase-1/s1-loading-states.md` |
| Main agent | — | `__tests__/orderDetailsLoading.test.tsx` (new; written and run red before Subagent 1), `docs/plans/PLAN-preview-fixes-5-accept-screen.md` (line 108 only), `docs/knowledge/**`, `docs/plans/NOTES-holder-banner-and-shared-header-skeleton.md`; review and device fixes in Subagent 1's files after it reports; drives the phone | — | — |

NO FILE OVERLAP between subagents confirmed. One subagent: two small edits in one folder, grouped (Rule 5).

```
pull-to-refresh / holder save / focus ─► isTicketsLoading ─► TicketCarousel: skeleton only (no banner)
                                                           └► loaded: banner (if a ticket is pending) + carousel
shared order load ─► SharedOrderProvider ─► OrderDetails ─► OrderDetailsSkeleton: 176×24 bar + 154×24 bar
owner order load  ─► (no provider)       ─► OrderDetails ─► OrderDetailsSkeleton: 176×24 bar
```

Order: approval commit; BEFORE on the phone (both accounts, HEAD's JS); the contract test, run red; Subagent 1; the
sibling line; blocks 1-4, `code-reviewer`, fixes, one confirming review; Phase 2 on the phone; knowledge; commits. Only
the main agent commits: at approval `docs [plans]` (plan, notes, brief) and `docs [knowledge]` (your decision); after
Phase 2 `fix [order details]` (two source files, the test, the sibling line), `docs [knowledge]`, `docs [plans]`
(results, status). Never `.env` or `docs/design/`.

## Risks and stop conditions
- **Short skeleton:** a refresh may finish faster than back-to-back screenshots (about 0.3-0.6 s apart) can catch it.
  Up to five pulls per leg; if none shows the skeleton, stop that leg and report it (the jest tests stay the proof).
- **Bar height off:** if D2's two heights differ by more than 3 px, stop. The fix is one measured change to the
  `sharedBy` bar's height, which changes a frozen criterion: it goes through `## Amendments` and your approval.
- **A phone check fails:** a BEFORE leg that does not show what the Goal expects, or a failing D1, D3 or D4: stop and
  report. A code fix goes in Subagent 1's two files only, then step 6's gate, one confirming review, and the phone
  checks again.
- **Rebuild:** if a native or dependency file changed since the app on the phone was installed, step 2 rebuilds it
  first (an incremental build took 2 min 24 s here; a cold one takes 25-50 min).
- **Accounts:** the phone's current account goes first; a switch needs you to sign in on the phone (I never type a
  password). A lost sign-in (→ knowledge:concerns/sign-in-lost-after-custom-tab.md) means signing in from Profile.
- **Shared code:** `OrderDetails` draws every order state. Only its skeleton branch changes what it shows; the other
  five returns change only how their padding is written (D1 checks the owner's loaded header, D4 the shared one).
- Stop if block 1 passes at HEAD or fails after Subagent 1. No iOS (no Mac).

## Proof
Main agent: blocks 1-4 (Git Bash, repo root; `sh -ex` names a failing line), `code-reviewer`, one confirming review.
Regression tests: the first and third tests in `__tests__/orderDetailsLoading.test.tsx` fail at HEAD (notes, "Dry run").

### Acceptance
```sh
test "$(MSYS_NO_PATHCONV=1 npx jest --ci --json __tests__/orderDetailsLoading.test.tsx --testPathIgnorePatterns /build/ | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.numPassedTests+'/'+r.numTotalTests")" = 4/4
test "$(MSYS_NO_PATHCONV=1 npx jest --ci --json --testPathIgnorePatterns /node_modules/ /build/ __tests__/App.test.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.success&&r.numTotalTests>=149")" = true
```
```sh
npx eslint --max-warnings 0 src/screens/OrderDetails/TicketCarousel.tsx src/screens/OrderDetails/OrderDetails.tsx __tests__/orderDetailsLoading.test.tsx
npx prettier --check --end-of-line auto src/screens/OrderDetails/TicketCarousel.tsx src/screens/OrderDetails/OrderDetails.tsx __tests__/orderDetailsLoading.test.tsx
rc=0; npx tsc --noEmit -p . | rg -q '^(src/screens/OrderDetails/(OrderDetails|TicketCarousel)\.tsx|__tests__/orderDetailsLoading\.test\.tsx)' || rc=$?; test "$rc" -eq 1
n=$(npx tsc --noEmit -p . | rg -c '^(src|__tests__)/'); test "$n" -le 509 && test "$n" -ge 400
```
```sh
rg -q 'return withHolderSheet\(<CarouselSkeleton />\);' src/screens/OrderDetails/TicketCarousel.tsx
rg -q '^    return <OrderDetailsSkeleton />;' src/screens/OrderDetails/OrderDetails.tsx
rg -U -q "const shared = useSharedOrder\(\);\s*const layout = \[\s*\{ key: 'switch', width: 176, height: 24, borderRadius: 4 \},\s*\.\.\.\(shared \? \[\{ key: 'sharedBy', width: 154, height: 24, borderRadius: 4, marginTop: 4 \}\] : \[\]\),\s*\];" src/screens/OrderDetails/OrderDetails.tsx
rg -U -q '<SharedOrderProvider value=\{sharedValue\}>\s*<OrderDetails isLoading=\{isLoading\} />' src/screens/SharedOrder/SharedOrderScreen.tsx
rg -q '<TicketCarousel tickets=\{orderTickets \|\| \[\]\} isLoading=\{isTicketsLoading\} onHolderSaved=\{refetchAll\} />' src/screens/OrderDetails/OrderDetailsScreen.tsx
```
```sh
rc=0; rg -U -q '\{banner\}\s*<CarouselSkeleton />' src/screens/OrderDetails/TicketCarousel.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'Not gated on isLoading' src/screens/OrderDetails/TicketCarousel.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'style=\{\{ paddingHorizontal: 16 \}\}' src/screens/OrderDetails/OrderDetails.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -U -q '@ts-ignore|@ts-expect-error|@ts-nocheck|eslint-disable|/\*\s*eslint\s' src/screens/OrderDetails/TicketCarousel.tsx src/screens/OrderDetails/OrderDetails.tsx __tests__/orderDetailsLoading.test.tsx || rc=$?; test "$rc" -eq 1
```

## Left out, and references
- The owner's own skeleton jump (a 24dp bar against a 26.7dp row), which predates these features; the audit's other
  gaps (share labels that arrive after the cards, the Send tickets skeleton's shape, the holder sheet's spinner); iOS.
- Notes (sources, code read, measurements, baselines, dry run, sibling checks, test data, the test's text):
  `docs/plans/NOTES-holder-banner-and-shared-header-skeleton.md`.

<!-- approver-page-end -->

## Phase 1 — Implementation
### Baseline (observed at b2c41dff)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest, contract | block 1, line 1 | Git Bash, repo, the test copied in for the run | `2/4` |
| jest, suite | block 1, line 2 | Git Bash, repo | success, 28 suites, 149 of 149 (151 of 153, `false`, with the new test in) |
| eslint | block 2, line 1 | Git Bash, repo | `TicketCarousel.tsx` clean; `OrderDetails.tsx` 0 errors, 6 warnings (owned: P3) |
| prettier | block 2, line 2 | Git Bash, repo | `TicketCarousel.tsx` clean; `OrderDetails.tsx` not (owned: P3) |
| tsc | block 2, lines 3-4 | Git Bash, repo | 544 lines, 509 under `src/`/`__tests__/`; none in these files |
| greps | blocks 3-4 | repo (HEAD) and worktree `build/wt-hb` (after) | HEAD: block 3 lines 1-3 and block 4 all fail, block 3 lines 4-5 pass; after: all nine pass |
| sibling plans | the notes' "Sibling plan checks" | repo (HEAD); the worktree (after) for the rows not marked "expected" | HEAD: all pass except four repo-wide tsc caps (rc 1, `build/` copies); after, in the worktree: those rows pass except `PLAN-preview-fixes-5-accept-screen.md:108`, whose `0/0` replacement passes; the "expected" rows were not re-run after the change |

The dry run in the worktree applied the brief's steps: 4 of 4, ESLint, Prettier and tsc as the table (notes, "Dry
run"). The worktree's whole suite is not measured there (three suites fail to parse under `build/`), so block 1
line 2 keeps the floor measured in the repo.

1. **Approval commit.** Flip the status line to `approved`; commit the plan, notes and brief (`docs [plans]: track
   PLAN-holder-banner-and-shared-header-skeleton, approved <date>`), then the decision section and its index line
   (`docs [knowledge]`). Then flip to `in-progress`.
2. **BEFORE on the phone** (HEAD's JS).
   - **Setup:** every `adb` call names the phone with `-s RFGL517Q14Y`: with a second device attached, an unpinned
     `adb` errors (`PLAN-orders-tab-reset-replay.md:219-220`). Metro from the repo root (`yarn start`, in the
     background), then:
     `adb -s RFGL517Q14Y reverse tcp:8081 tcp:8081`
     The installed debug build serves if `git log` shows no commit touching `android`, `ios`, `package.json`,
     `yarn.lock` or `patches` after the app's `lastUpdateTime` (`adb -s RFGL517Q14Y shell dumpsys package
     com.more.morecom`). Otherwise rebuild first, from PowerShell at the repo root (`yarn android` fails on this
     machine, `PLAN-orders-tab-reset-replay.md:224`; a cold build takes 25-50 min, `PLAN-fix-offline-cold-start.md:126-127`,
     an incremental one took 2 min 24 s, `:149`):
     `$env:ANDROID_SERIAL='RFGL517Q14Y'; Set-Location android; .\gradlew.bat app:installDebug -x lint -PreactNativeDevServerPort=8081`
     Screenshots go to `build/hb/` (git-ignored).
   - **Measuring:** the white order box's height is the first run of at least 50 white pixels (every channel at least
     250) in column x 1020, scanning down from y 250. Above y 250 that column holds the status bar and the header,
     whose right icon (y about 167-243) has no background; the box is the first white thing below (notes,
     "Measurements used for the bar sizes"). The column lies in
     the box's right padding (the box spans x 45-1035 and its content ends at 1012), clear of the count icon and the
     bars, and only about 1 px into each rounded corner. Bounds come from `timeout 15 adb -s RFGL517Q14Y exec-out
     uiautomator dump /dev/tty` (`PYTHONIOENCODING=utf-8`, as `PLAN-preview-fixes-5-accept-screen.md:194` ran it) on a
     loaded screen only: a skeleton is animated, and a dump of an animated screen fails.
   - **A, 3565554037:** open Orders → the order; the banner shows; record the loaded order number's bounds and compare
     them with `[68,338][533,403]` (2026-11-30). Pull to refresh (`adb -s RFGL517Q14Y shell input swipe 540 500 540 1500
     400`), then ten back-to-back `adb -s RFGL517Q14Y exec-out screencap -p > build/hb/<leg>-<n>.png` frames. Record which frames show the ticket skeleton, and that those
     show the banner (orange border `#fcb041` ±16, counted with `sharp` over the frame); and the white box's height in
     a skeleton frame (expected about 110 px).
   - **B, shared 5305818380:** the same pull and frames; record the white box's height in a skeleton frame and in the
     loaded frame (expected about 110 and 188 px), and the loaded pill's bounds, compared with `[68,407][500,479]`.
   - Any leg with no skeleton frame after five pulls, that shows something other than the Goal's BEFORE, or whose
     bounds differ from the 2026-11-30 values by more than 3 px: stop and report.
3. **Contract test.** Write `__tests__/orderDetailsLoading.test.tsx` byte for byte from the notes ("The contract
   test"); block 1 line 1 must print `2/4`. Its first two tests pin the lifecycle risk (a reload that starts while
   the tickets are stored), its last two the configuration risk (a shared order against an owner's).
4. **Subagent 1**, per its brief. Its prompt: the Rule 5 preamble, then `Your brief: <absolute path>. Read it in full
   before anything else. Never edit it; report a wrong brief to the main agent with evidence.`
5. **Sibling line.** In `docs/plans/PLAN-preview-fixes-5-accept-screen.md`, line 108 becomes `# superseded by
   PLAN-holder-banner-and-shared-header-skeleton: ` followed by the old line, and the next line is the old line with
   `0/6` replaced by `0/0`. Run the replacement: rc 0.
6. **Gate.** Blocks 1-4 with `sh -ex`; then every line in the notes' "Sibling plan checks" table, each on its own
   (a block's lines in order, so its `T` file exists), with the result the table expects: its HEAD result, except
   the superseded line and its `0/0` replacement. The table numbers lines as they are at HEAD: step 5 adds a line at 108 in
   `PLAN-preview-fixes-5-accept-screen.md`, so its later lines each move up one number (its 110 becomes 111, its
   128-140 become 129-141).
7. **Review.** One `code-reviewer` over the diff (the two files, the test, the sibling line), with the plan and brief.
   Fix each finding in Subagent 1's files, re-run step 6, then one confirming review; nothing is edited after it.

## Phase 2 — Verification
On the Samsung with Metro serving the changed JS (force-stop and relaunch the app). The legs repeat step 2's captures
and measurements; a failing leg follows the page's "A phone check fails" rule.
- **D1 (A, 3565554037):** the banner shows on the loaded order, and its order number's bounds are within 3 px of
  `[68,338][533,403]`; in every frame that shows the ticket skeleton after a pull, no `#fcb041` border is counted; the
  loaded frame after it shows the banner again.
- **D3 (A):** the white order box in a skeleton frame is within 3 px of step 2's height for A.
- **D2 (B, shared 5305818380):** the white box in a skeleton frame is within 3 px of its height in the loaded frame.
- **D4 (B):** the loaded pill's bounds are within 3 px of `[68,407][500,479]`.
- Wiring and behaviour: blocks 3-4 (consumers and retired forms), and the four legs (the user-visible behaviour).
- **Knowledge:** append to `docs/knowledge/patterns/ticket-holder-after-purchase.md` how the banner now behaves
  (`TicketCarousel.tsx`); append `OrderDetails` to `docs/knowledge/concerns/order-details-size.md`; record
  `docs/knowledge/log.md`'s two-line entry; correct any knowledge claim the change contradicts, in place.
- **Notes and commits:** record the BEFORE and AFTER numbers and frames in the notes; commit `fix [order details]:
  hide the holder banner while the tickets reload, give a shared order's header skeleton its Shared by bar, and clear
  OrderDetails' lint warnings` (`TicketCarousel.tsx`, `OrderDetails.tsx`, the test, the sibling plan), then `docs
  [knowledge]`, then `docs [plans]` (notes' results, status `implemented`). Each commit checked with `git log
  --oneline -1`. No user-facing documentation changes: the app has no help text about loading states.

## Out of scope
- The owner's header skeleton height (a 24dp bar against a 26.7dp loaded row), which predates these features.
- The other audit findings: share labels and card borders that arrive after the ticket cards, the Send tickets
  skeleton drawn as step 2 while the flow opens on step 1, and the holder sheet's spinner.
- Refactoring `OrderDetails` (about 98 lines) or `TicketCarousel` (about 80) under the 50-line function cap.
- A skeleton for the Orders list's "Shared by" pill (the list's skeleton cannot know which rows are shared); iOS.
