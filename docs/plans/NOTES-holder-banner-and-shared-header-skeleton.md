# Notes: PLAN-holder-banner-and-shared-header-skeleton

Evidence for `docs/plans/PLAN-holder-banner-and-shared-header-skeleton.md`. Retires with the plan.

## Source

- 2026-12-02, chat: an audit of the loading states the ticket-holder and share-tickets features added found, as gap
  2, that a shared order's header skeleton has no bar for the "Shared by" pill. It also explained that the holder
  banner stays above the ticket skeleton during the owner's refetch by design (S2 brief
  `docs/plans/briefs/ticket-holder-after-purchase/phase-1/s2-order-details-ui.md:107-110`; device check A2 in
  `PLAN-ticket-holder-after-purchase.md:384`, "banner stays (no blink while the order refetches)").
- 2026-12-03, owner: "2. Fix it. Also hide the 'Your tickets are almost ready' banner in Order Details during the
  owner's refetch." Recorded in `docs/knowledge/patterns/design-source-precedence.md` (section "Holder banner hides
  during the owner refetch; a shared order header skeleton gets a Shared by bar").
- 2026-12-03, owner's answers (all "Recommended"): scope "Confirmed as described"; lint debt "Fix them in this
  change"; lane "Claude software-engineer".

## Code read (HEAD b2c41dff)

- `src/screens/OrderDetails/TicketCarousel.tsx:77-90`: the comment "Not gated on isLoading…", `const banner =
  hasHolderPending(tickets) ? <HolderBanner /> : null;`, and the skeleton branch rendering `{banner}` above
  `<CarouselSkeleton />`, both inside `withHolderSheet`.
- When `TicketCarousel`'s `isLoading` is true for the owner: `OrderDetailsScreen.tsx:402` passes `isTicketsLoading`,
  which `useOrderPolling.ts:225-230` makes true while `isLoading` (`:222`, `!orderDetails || isStaleData ||
  isRefreshing`), the order is being processed, the transition ref is set, the tickets request is pending (unless
  delayed tickets poll), or there are no tickets. The refetches: a holder save (`onHolderSaved={refetchAll}`),
  pull-to-refresh (`handleRefresh`, `OrderDetailsScreen.tsx:235-238`, sets `isRefreshing`), focus return (`:283-290`),
  and the end of status polling (`useOrderPolling.ts:173-181`). `refetchAll` keeps the stored tickets (`setOrderTickets`
  only on success, `OrderDetailsScreen.tsx:143-153`), which is why the banner stayed.
- A recipient's reload clears the store first (`src/screens/SharedOrder/useSharedOrderLoad.ts`, `load` calls
  `clearOrderDetails()` before its requests), so the recipient's banner already disappears while the shared order
  reloads; the change makes no difference there.
- `src/screens/OrderDetails/OrderDetails.tsx:116-127`: the header skeleton, one bar `{ key: 'switch', width: 176,
  height: 24, borderRadius: 4 }` in `styles.orderDetailsContainer` (white, padding 8, radius 8). `OrderTitle`
  (`:83-98`) adds the pill under the order number when `useSharedOrder()` is set: `pendingContainer` (padding 4/8,
  radius 4) plus `sharedContainer` (`marginTop: 4`).
- `src/screens/OrderDetails/SharedOrderContext.tsx`: the context defaults to `null`; `SharedOrderScreen.tsx:115-116`
  wraps `<OrderDetails isLoading={isLoading} />` in `SharedOrderProvider value={sharedValue}` from the first render
  (`sharedBy` is `''` until the order loads), so `useSharedOrder()` is already set during the shared order's skeleton.
  `OrderDetailsScreen` (the owner) renders `OrderDetails` with no provider.
- `node_modules/react-native-skeleton-content-nonexpo/lib/SkeletonContent.js`: `containerStyle` replaces the default
  centred style (`:23-27`, default prop `:37`, used at `:245`), so the bars stack top to bottom from the left; each
  bar's style is `Object.assign({ width, height, borderRadius }, boneLayout)` (`:134`), so `marginTop` applies.
- Page background: `src/components/Container.tsx:41` `grey[300]`, so the white order box can be measured in
  screenshots.
- `git ls-files --eol`: `OrderDetails.tsx` is `i/lf w/crlf`; `TicketCarousel.tsx` `i/lf w/lf`. No acceptance line may
  anchor with `$` on `OrderDetails.tsx`.

## Measurements used for the bar sizes

Samsung `RFGL517Q14Y`, density 450, 2.8125 px per dp, from `docs/plans/NOTES-preview-fixes-5-accept-screen.md`,
"Phase 2 AFTER" (2026-11-30):

- A's own 3565554037 header: order number text `[68,338][533,403]` (65 px, 23.1 dp); icon `[938,333][1012,408]`, so the
  owner row is 75 px (26.7 dp) from y 333.
- B's shared 5305818380 header: pill `[68,407][500,479]` (72 px tall, 25.6 dp; 432 px wide, 153.6 dp); icon bottom
  480. The rows above the box are the same on both screens, so the shared row also starts at y 333 (inferred, not
  measured; the open item below doubts it): its left column is 333 to 479 = 146 px, 51.9 dp.
- Today the shared skeleton holds 24 dp, so the box grows by about 27.9 dp (78 px) when the order lands. Planned: 24 +
  4 + 24 = 52 dp (146.25 px), within 1 px of the loaded column. The bar is 154 wide, the measured pill.
- The owner's skeleton (24 dp) against its loaded row (26.7 dp) is a 2.7 dp jump that predates these features; left
  out.
- Column x 1020 above the box (step 2's scan from y 250): the status bar ends at y 100
  (`NOTES-preview-fixes-5-accept-screen.md:212`); `OrderDetailsHeader`'s `paddingVertical: 24`
  (`OrderDetailsHeader.tsx:100`, 67.5 px) puts its row top at y 167.5; A's right icon is size 26 (`:86`), and a size-26
  glyph measures 75 px (the count icon, `OrderDetails.tsx:25`, at `[938,333][1012,408]`), so it spans y 167.5-242.5.
  `IconButton` is a bare `Pressable` with no background (`src/components/buttons/IconButton.tsx:12`); a skeleton
  frame's header has no right icon (`OrderDetailsHeader.tsx:52-69`); B's header draws a transparent 26 dp placeholder
  (`:88`, `:111-114`). Behind them is the page's `grey[300]` `#f3f6f9` (`src/components/Container.tsx:41`,
  `src/theme/index.ts:67`), whose red channel (243) fails the "every channel at least 250" test. So the first white
  run below y 250 is the order box.
- Open, settled by step 2's B loaded box height: B's header row is the 26 dp placeholder (73.1 px), not A's 75 px icon,
  so B's box may start near y 308 and its loaded column be about 148 px, not 146. The planned skeleton (146.25 px) would
  then be about 2 px short, inside D2's ±3 px with about 1 px to spare; a loaded box of about 191 px (not 188) means
  this is so, and a miss stops on the page's "Bar height off" rule (fix-check, 2026-12-03).

## Baseline (HEAD b2c41dff, Git Bash, 2026-12-03)

- `MSYS_NO_PATHCONV=1 npx jest --ci --json --testPathIgnorePatterns /node_modules/ /build/ __tests__/App.test.tsx`:
  success, 28 suites, 149 of 149.
- `npx eslint --max-warnings 0` on the two files: `TicketCarousel.tsx` clean; `OrderDetails.tsx` 0 errors, 6
  warnings, all `react-native/no-inline-styles` (`{ paddingHorizontal: 16 }` at 118, 131, 150, 167, 184, 198).
- `npx prettier --check --end-of-line auto`: `TicketCarousel.tsx` clean; `OrderDetails.tsx` not: the pending-payment
  branch is indented two steps too deep (186-192, whitespace only) and `alignSelf: 'flex-start'` (257) lacks a
  trailing comma.
- `npx tsc --noEmit -p .`: rc 2, 544 `error TS` lines, 509 under `src/` and `__tests__/`; none in these files.
- No test renders `TicketCarousel` or `OrderDetails` (`rg -l` over `__tests__`).

## Dry run (2026-12-03)

Detached worktree `build/wt-hb` at b2c41dff (removed afterwards), the repo's jest by path (without
`--testPathIgnorePatterns /build/`, which would select nothing there):

- `__tests__/orderDetailsLoading.test.tsx` (text below) at HEAD: `Tests: 2 failed, 2 passed, 4 total`. The banner test
  received `["Your tickets are almost ready", "Fill in the holder details and your tickets will be ready right
  away."]`; the shared bar test lacked the second bar. The two controls passed.
- After the brief's steps and `prettier --write` on `OrderDetails.tsx`: `Tests: 4 passed, 4 total`. ESLint
  `--max-warnings 0` on the two files and the test: rc 0. Prettier: clean. tsc: 509 under `src/`/`__tests__/`, none in
  the three files. Lengths: `OrderDetails.tsx` 283, `TicketCarousel.tsx` 118, the test 87. Diff: 35 insertions, 29
  deletions in the two files, most of it Prettier's re-indent.
- The plan's blocks 3-4, nine lines: at HEAD lines 1-3 and 6-9 fail (line 9 because the test file does not exist yet),
  4-5 pass; after, all nine pass. A first draft anchored line 2 with `$`, which failed on the worktree's CRLF file;
  the anchor was dropped.
- Block 1's two lines as written, in the repo at HEAD with the test file copied in for the run and deleted after:
  line 1 printed `2/4`; line 2's suite read `success false`, 29 suites, 151 of 153 (the new file is selected; after
  the fix, 153 of 153 against the floor of 149).
- The worktree's whole suite is not a valid measure: `useAppLifecycle`, `ticketSharesApi` and `shareStatusLoading` fail
  to parse under `build/` (jest's transform ignore patterns), though they pass in the repo. So block 1 keeps the
  measured floor of 149, and line 1 pins the new file's 4 of 4.

## Sibling plan checks

Every sibling check that reads one of the two files or the new test, by name, through a folder, through `src`, or
across the repo (tsc counts, whole-suite jest runs). Swept with `rg` over `docs/plans/PLAN-*.md` for either file name,
for `src`, `.` or the folder as a whole, and for jest counts; `docs/plans/done/` does not exist. HEAD ran in the repo on 2026-12-03. "After" ran in the worktree; "expected" rows were not re-run there and
follow from the dry run (both files ESLint-, Prettier- and tsc-clean, tsc 509, no new string). Line numbers are at
HEAD: step 5 adds a line at 108 in `PLAN-preview-fixes-5-accept-screen.md`, so that plan's later lines each move up one
number. `PLAN-ticket-holder-after-purchase.md:347` and `:353` sit indented in a phase step; run them without the
leading spaces.

| Line | HEAD | After |
| --- | --- | --- |
| `PLAN-preview-fixes-5-accept-screen.md:108` (`OrderDetails.tsx` ESLint = `0/6`) | rc 0 | rc 1; its replacement `= 0/0` rc 0 |
| same plan `:128`, `:129`, `:130` (5 × `<View style={rowStyle}>`), `:131`, `:139`, `:140` | rc 0 | rc 0 |
| same plan `:110` (no tsc line in `OrderDetails.tsx`), `:111` (tsc count at most 509) | rc 0 | rc 0, expected |
| `PLAN-recipient-holder-details.md:130` (the `const banner = …` line), `:135`, `:137`, `:139` | rc 0 | rc 0 |
| same plan `:117` (ESLint), `:118` (Prettier), `:119` (tsc lines), `:120` (tsc count), each over `TicketCarousel.tsx` among others | rc 0 | rc 0, expected |
| `PLAN-ticket-holder-after-purchase.md:133`, `:136` | rc 0 | rc 0 |
| same plan `:347` (the holder strings, the banner's included), `:353` (Prettier over `TicketCarousel.tsx` among others) | rc 0 | rc 0, expected |
| `PLAN-preview-fixes-3-ticket-card.md:119`, `:127` (4 matching lines) | rc 0 | rc 0 |
| same plan `:112` (ESLint), `:116` (Prettier), `:115` (tsc count), `:140` (retired strings in `src`) | rc 0 | rc 0, expected |
| `PLAN-preview-fixes-4-send-tickets.md:108` (tsc count at most 509) | rc 0 | rc 0, expected |
| `PLAN-share-tickets.md:268` (`useSharedOrder(` in `OrderDetails.tsx`) | rc 0 | rc 0 |
| same plan `:298` (no suppression added under `src` or `__tests__` since `4dd29485`) | rc 0 | rc 0, expected |
| `PLAN-preview-fixes-3-ticket-card.md:114` (tsc lines in named files, `TicketCarousel.tsx` among them, at most 4) | rc 0 | rc 0, expected |
| `PLAN-preview-fixes-2-sheets.md:131` (a count over the folder `src/screens/OrderDetails`), `:134` (a count over `src`) | rc 0 | rc 0, expected: the change adds neither counted line |
| Repo-wide tsc lines, each run on its own and in order inside its block: `PLAN-share-tickets.md:229-233`, `PLAN-ticket-holder-after-purchase.md:120-123`, `PLAN-vending-order-link.md:126-127`, `PLAN-preview-fixes-1-snackbars-links.md:103`, `PLAN-preview-fixes-2-sheets.md:110`, `PLAN-preview-fixes-4-send-tickets.md:107`, `PLAN-orders-tab-reset-replay.md:88` | rc 0, except `PLAN-share-tickets.md:231`, `PLAN-ticket-holder-after-purchase.md:122`, `PLAN-vending-order-link.md:126` and `PLAN-preview-fixes-2-sheets.md:110`, rc 1: they count the `build/` copies (→ knowledge:concerns/stale-plan-acceptance-lines.md) | the same, expected: the change adds no tsc line |
| Whole-suite jest lines (`PLAN-preview-fixes-1-snackbars-links.md:94`, `PLAN-preview-fixes-2-sheets.md:101`, `PLAN-preview-fixes-3-ticket-card.md:109`, `PLAN-preview-fixes-4-send-tickets.md:103`, `PLAN-preview-fixes-5-accept-screen.md:104`, `PLAN-recipient-holder-details.md:114`) | not run here | each is a floor over the whole suite, so the 4 new passing tests cannot fail it; block 1 line 2 is this plan's own run |

The repo-wide rows were run at HEAD on 2026-12-03 after the fix-check found them missing; the four red ones match the
knowledge page. Every jest line in a sibling plan that pins an exact count names its test files, and none names the
new test (`rg 'numTotalTests|Tests:' docs/plans/PLAN-*.md`).

The per-file baseline scripts (`PLAN-share-tickets.md:234`, `:238`; `PLAN-ticket-holder-after-purchase.md:124`,
`:128`) compare tsc lines and ESLint errors as "at most", and both files keep 0, so they are unaffected.

## Test data

- Account A owns 3565554037; only ticket 1 (226299306) still lacks holder details (production, 2026-12-02,
  `docs/knowledge/concerns/kiosk-test-data.md`), so A's Order Details shows the banner.
- Account B holds accepted shares of 5305818380 (`7372dada…`, `b8b41414…`; same page), so B's Orders list opens its
  shared order. No accept, save, share or purchase is needed.

## The contract test (written by the main agent before Subagent 1)

`__tests__/orderDetailsLoading.test.tsx`, as dry-run and Prettier-formatted:

```tsx
import React from 'react';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

import TicketCarousel from '../src/screens/OrderDetails/TicketCarousel';
import OrderDetails from '../src/screens/OrderDetails/OrderDetails';
import { SharedOrderProvider } from '../src/screens/OrderDetails/SharedOrderContext';
import type { OrderTicket } from '../src/types/orderDetails';

const mockSkeleton = jest.fn();
// The order store while an order loads: no order yet, tickets as the screen passes them.
const mockState = { contentId: 'c1', orderDetails: null, orderTickets: [] };

jest.mock('@transifex/react', () => ({ useT: () => (text: string) => text }));
jest.mock('@store', () => ({
  useOrdersStore: (selector?: (state: unknown) => unknown) => (selector ? selector(mockState) : mockState),
  useUserStore: () => ({ fontScale: 1 }),
}));
jest.mock('react-native-skeleton-content-nonexpo', () => (props: { layout: object[] }) => {
  mockSkeleton(props);
  return null;
});
jest.mock('@components/icons', () => ({ MoreIcons: () => null }));
jest.mock('@components/ItemCarousel', () => () => null);
jest.mock('../src/screens/OrderDetails/TicketTitle', () => () => null);
jest.mock('../src/screens/OrderDetails/TicketCard', () => () => null);
jest.mock(
  '../src/screens/OrderDetails/holder/HolderSheetProvider',
  () =>
    ({ children }: { children: React.ReactNode }) =>
      children,
);
jest.mock('../src/screens/OrderDetails/sendTickets/useShareStatus', () => ({ useShareStatusValue: () => null }));

const BANNER = 'Your tickets are almost ready';
const pendingTickets = [{ id: 1, barcode: 'b1', status: 'CO', holderDetailsMissing: true }] as unknown as OrderTicket[];
const noop = () => undefined;

/** Renders, returns every Text's content, and unmounts. */
const textsOf = (element: React.ReactElement) => {
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(element);
  });
  const texts = renderer!.root
    .findAllByType(Text)
    .map((node: ReactTestInstance) => [node.props.children].flat().join(''));
  act(() => renderer!.unmount());
  return texts;
};

/** The bars of every skeleton the element draws. */
const skeletonLayouts = (element: React.ReactElement) => {
  textsOf(element);
  return mockSkeleton.mock.calls.map(([props]) => props.layout);
};

beforeEach(() => mockSkeleton.mockClear());

test('hides the holder banner while the ticket carousel shows its skeleton', () => {
  expect(textsOf(<TicketCarousel tickets={pendingTickets} isLoading onHolderSaved={noop} />)).not.toContain(BANNER);
});

test('shows the holder banner with the loaded tickets', () => {
  expect(textsOf(<TicketCarousel tickets={pendingTickets} isLoading={false} onHolderSaved={noop} />)).toContain(BANNER);
});

test('adds a Shared by bar under the order number bar while a shared order loads', () => {
  const shared = (
    <SharedOrderProvider value={{ shareId: 's1', sharedBy: '' }}>
      <OrderDetails isLoading />
    </SharedOrderProvider>
  );
  expect(skeletonLayouts(shared)).toEqual([
    [
      { key: 'switch', width: 176, height: 24, borderRadius: 4 },
      { key: 'sharedBy', width: 154, height: 24, borderRadius: 4, marginTop: 4 },
    ],
  ]);
});

test("keeps one bar while an owner's order loads", () => {
  expect(skeletonLayouts(<OrderDetails isLoading />)).toEqual([
    [{ key: 'switch', width: 176, height: 24, borderRadius: 4 }],
  ]);
});
```

## Phase 1 step 2: BEFORE (HEAD 098fa4be JS, 2026-12-03)

- **Build.** The phone's debug build dated from 2026-11-25 20:49; later commits touched
  `android/app/src/main/AndroidManifest.xml` (`a4c7bbb1`), `android/app/build.gradle` and `patches/` (merge
  `c2c45309`). Rebuilt with `gradlew.bat app:installDebug -x lint -PreactNativeDevServerPort=8081`: BUILD SUCCESSFUL
  in 3 min 26 s, installed 11:32. The rebuild reads `.env`, which names production (`login.more.com`,
  `www.more.com`) since 2026-11-30; the earlier device runs used a preview build. The phone's preview sign-in then
  got 401 (`The issuer 'https://preview-login.more.com' is invalid`). Owner's choice (2026-12-03): stay on the
  production build and sign in on the phone. Production serves B's shares (the Orders list shows "Shared by George M."
  on 5305818380 and 3565554037).
- **Measuring.** `measure.js` (session scratchpad): the white box as step 2 defines it, and the count of `#fcb041` ±16
  pixels over the frame. Frames under `build/hb/`.
- **A, 3565554037** (account A, production): the loaded dump shows "Your tickets are almost ready" and the order number
  at `[68,338][533,403]` (0 px from 2026-11-30). First pull, 10 frames: frames 2-5 show the skeleton (box y 306-414,
  109 px); frames 1 and 6-10 are loaded (box y 312-427, 116 px). Every frame counts 5080 orange pixels, the skeleton
  frames included; frame 3 shows the banner between the header skeleton and the ticket skeleton by eye.
- **B, shared 5305818380** (account B, production): loaded, the pill View at `[68,407][500,479]` (0 px from
  2026-11-30), its text `[90,418][477,468]`, the order number `[68,331][533,396]`, the box View `[45,308][1035,502]`.
  First pull, 10 frames: frames 2-3 show the skeleton (box y 306-414, 109 px); the others are loaded (box y 310-499,
  190 px). The box grows by 81 px. No orange pixel in any frame (B's tickets need no details). The loaded 190 px
  settles the open item under "Measurements used for the bar sizes": the shared column is about 148 px, so the
  planned skeleton (146.25 px of bars) should land about 1-2 px short.

## Phase 1 steps 3-7 (2026-12-03)

- Step 3: the contract test, copied from "The contract test" above, printed `2/4` (tests 1 and 3 failed).
- Step 4: Subagent 1 applied the brief's seven steps and reported `Tests: 4 passed, 4 total`, with a red line for each
  of the four mutations.
- Step 6: blocks 1-4 under `sh -ex` passed (`4/4`; suite `true`; ESLint, Prettier clean; no tsc line in the three
  files; tsc 509; the nine greps). Sibling lines, each run alone (`build/hb/sibling.sh`): all 34 per-file rows rc 0;
  the old `0/6` line (without its `# superseded…` prefix) rc 1 and its `0/0` replacement rc 0; the repo-wide tsc rows
  rc 0 except `PLAN-share-tickets.md:231`, `PLAN-ticket-holder-after-purchase.md:122`, `PLAN-vending-order-link.md:126`
  and `PLAN-preview-fixes-2-sheets.md:110`, rc 1, as at HEAD.
- Step 7: `code-reviewer`, no findings. Two suggestions, not blocking: the test mocks `HolderSheetProvider`, so the
  sheet surviving the skeleton is checked by reading only (`TicketCarousel.tsx:84` keeps the same root); the bars are
  fixed dp while the pill's text scales with the font, so D2 holds at the Samsung's font scale only.

## Phase 2 AFTER (production build, Metro serving the change, 2026-12-03)

- **D2 (B, shared 5305818380): pass, at the edge.** Two pulls, 10 frames each: skeleton frames 2-3 of each, box y
  306-492, 187 px; loaded, box y 310-499, 190 px. Difference 3 px (limit ±3). Frame `B-after-p1-2.png` shows the two
  bars in the white box. The box's bottom edge moves 7 px when the order lands (85 px before); 4 px of it is the
  page header above the box (box top 306 → 310), which predates this change (A at HEAD: 306 → 312).
- **D4 (B): pass.** Loaded pill View `[68,407][500,479]`, 0 px from 2026-11-30; order number `[68,331][533,396]`, as
  BEFORE.
- **D1 (A, 3565554037): pass.** Loaded: "Your tickets are almost ready" in the dump, order number `[68,338][533,403]`
  (0 px). One pull, 10 frames: skeleton frames 2-5 count 0 orange pixels (5080 in each at BEFORE); frames 6-8 show the
  loaded header over the ticket skeleton, no banner (frame `A-after-p1-7.png` by eye); frames 9-10 and the loaded
  frame count 5080 again.
- **D3 (A): pass.** Skeleton box y 306-414, 109 px, as BEFORE (0 px).
- Wiring and retired forms: blocks 3-4 green in step 6.

Verdict: NEEDS REVISION (plan-review, 2026-12-03, plan 9a8b2108aac7)
- [closed] Sibling coverage: the notes' "Sibling plan checks" table says "every" line that reads the two files, but it
  omits six that read `TicketCarousel.tsx` (`PLAN-recipient-holder-details.md:117-119`,
  `PLAN-preview-fixes-3-ticket-card.md:112` and `:116`, `PLAN-ticket-holder-after-purchase.md:353`; all rc 0 at
  HEAD), so step 6 never runs them. The page names no sibling plan beyond line 108, and does not say that
  `PLAN-ticket-holder-after-purchase.md:384`'s one-off device check ("banner stays … no blink") now describes the old
  behaviour (plan-review, 2026-12-03). Fold 2026-12-03 failed its fix-check (still missing
  `PLAN-preview-fixes-3-ticket-card.md:114`, `PLAN-preview-fixes-2-sheets.md:131,134`, the repo-wide tsc lines, four
  of them red at HEAD, and the whole-suite jest floors; the Baseline row stated predicted results as observed).
  Repaired once, unchecked, for the owner to accept: the table now lists those rows with HEAD results run on
  2026-12-03 (the four tsc caps rc 1) and "expected" after-results; the page says every such check keeps its HEAD
  result, four already fail, and step 6 runs each line on its own; the Baseline row separates run from expected.
  — the owner accepted the repair, 2026-12-03 ("1: accept")
- [closed] Step 5 inserts a line into `PLAN-preview-fixes-5-accept-screen.md` at 108, so that plan's later lines move
  down one, but the notes' table cites its lines 128-140 by HEAD numbers and step 6 runs them "as written there"
  (plan-review, 2026-12-03) — folded 2026-12-03
- [closed] The brief quotes the third wiring grep wrapped over three lines, so it is not the exact command the gate
  runs (`~/.claude/guides/briefs.md`, "Quote the wiring") (plan-review, 2026-12-03) — folded 2026-12-03
- [closed] The page says D3 and D4 "look at both kinds of header", but no leg checks the owner's loaded header, the one
  place the five rewritten returns could show a change; D3 looks at the owner's skeleton only (plan-review,
  2026-12-03) — folded 2026-12-03
- [closed] The page has no stop rule for a BEFORE leg that does not show the expected state or for a failing D1, D3
  or D4 (reading test), and does not mention the possible rebuild of step 2 (25-50 minutes) (plan-review,
  2026-12-03) — folded 2026-12-03
- [closed] — the owner accepted the repair, 2026-12-03 ("1: accept"). Owner said yes on 2026-12-03 ("2: yes");
  folded the same day. (2) and (3) passed the fix-check. (1) failed it
  on an uncited claim (the header's icon range above y 250) and was repaired once, unchecked, for the owner to accept:
  the derivation and its sources are now in the notes ("Measurements used for the bar sizes") and step 2 points
  there, with the range corrected to y about 167-243. The request, from the earlier fix-check: three small execution
  fixes in step 2. (1) Measure the
  white box as the first run of at least 50 white pixels in column x 1020 scanning down from y 250, not the longest
  run between y 300 and 700, which a white card below the box can win. (2) Compare A's order-number bounds and B's
  pill bounds with the 2026-11-30 values D1 and D4 use, and stop on a drift over 3 px. (3) Give the full build and
  Metro commands (`gradlew.bat app:installDebug -x lint -PreactNativeDevServerPort=8081`, `adb -s RFGL517Q14Y reverse
  tcp:8081 tcp:8081`) instead of pointing at personal memory notes, and cite `PLAN-fix-offline-cold-start.md` for the
  build time.
- [closed] — owner said yes 2026-12-03 ("2: yes"), folded 2026-12-03, fix-check passed. From the second fix-check,
  for the owner (fold, 2026-12-03): step 2's `adb shell dumpsys`, `adb shell input
  swipe` and `adb exec-out screencap` carry no `-s RFGL517Q14Y`; with a second device attached an unpinned `adb` errors
  (`PLAN-orders-tab-reset-replay.md:219-220`). Also keep the `adb reverse` command on one raw line; say a cold build
  "takes" 25-50 min (`PLAN-fix-offline-cold-start.md:126-127`, an estimate); and replace the page's unsourced "about 5
  minutes incremental" with the measured 2 min 24 s incremental build (`PLAN-fix-offline-cold-start.md:149`).
- Not blocking, from the third fix-check (fold, 2026-12-03), left for the next review to fold: step 2 names no shell
  for its `adb` lines (`timeout 15 adb …` and the binary `screencap -p >` redirect need Git Bash, not PowerShell
  5.1); the 2 min 24 s timed `assembleDebug` without the install, so "an incremental assemble"; cite
  → knowledge:mistakes/tab-press-resets-confound-probes.md for "a dump of an animated screen fails".
