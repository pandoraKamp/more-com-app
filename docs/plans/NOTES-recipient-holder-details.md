# Notes: PLAN-recipient-holder-details

Working notes for `docs/plans/PLAN-recipient-holder-details.md`: evidence, the owner's answers, test data, baselines,
dry runs and the contract tests' text.

## Sources read (2026-11-30)

- Ticketing.Web handoff `C:\Users\GeorgeMatikas\Desktop\Ticketing.Web\docs\plans\HANDOFF-share-tickets-app.md`:
  rule 18 (recipients fill holder details, first save wins, `nameSurname` `""` while missing), §5 (holder routes,
  codes, 204, refusals `{ message, errorCode, response }`), gap 6.E (bearer on both calls, 204 not through `send`
  unchanged, keep the 310xx body, 32001 → close and refetch; only a 32001 from the refetch shows "no longer active").
- Server, Ticketing.Web `master` (read at `791d5a8b4`; `master` is `1b70a6e41` since, and the claims below still hold
  per pressure round 2; the holder service last changed in `4beafb962`):
  `TicketShareController.vb` `GetHolderForm`/`SaveHolder` (POST success → `HttpStatusCode.NoContent`);
  `TicketShareRecipientService.vb` `ResolveRecipient` (no sign-in → 403 32000; no accepted grant or no live held
  ticket → 403 32001) and `NotHeld` (ticket not held → 403 32001, not 404). The grant
  (`orders.TicketShare_GetAccepted`, `02-procs.sql:282-301` in `Ticketing.Web-share-ticket`) holds every live
  accepted ticket of the order for that user, whichever of their shareIds is used: so in D4 the reload still shows
  tickets 3 and 4 (→ knowledge:architecture.md).
- Web client to mirror, Ticketing.Web `master`: `TicketHolderDrawer.tsx` `asksRefetch` (422 31003 or `isShareGone`
  32001 → `onSaved(false)` → page refetch), `holderRefresh.ts` `fetchAfterHolderSave` (recipient: `getSharedTickets`
  only), `OrderDetails.jsx:381-387` (a 32001 from that refetch → `setSharedInactive(true)`), `Ticket.jsx:16-17,95`
  (both buyer and recipient fill; `sharedHolderEndpoint` when a `shareId` exists).
- App: `src/api/ticketHolder.ts`, `src/api/ticketShares.ts`, `src/screens/OrderDetails/holder/*`,
  `src/screens/OrderDetails/TicketCarousel.tsx`, `src/screens/SharedOrder/*`, `src/mappings/getTicketShares.ts:104`
  (`contentId: ''`), `src/mappings/getOrderDetails.ts:122` (`holderDetailsMissing` mapped for shared tickets too),
  `src/screens/OrderDetails/TicketDetails.tsx:71-76` (a pending ticket already shows "-" for the holder name, rule 18's
  `nameSurname: ""`: no change needed).

## Production probe (2026-11-30)

`curl https://www.more.com/_api/ticket-shares/<random guid>/tickets/1/holder?lang=en` (no auth): 403
`application/json`, `{"message":"Sign in to see shared tickets","errorCode":32000}`. The app's `BASE_URL_HOME_API` is
`https://www.more.com` (`.env:15`, `.env.staging:15`), so the route is live where the app calls it.

## Owner's answers (2026-11-30)

1. Scope as described (banner, "Fill in details", sheet for recipients; share-keyed routes; no new text; H9
   superseded). 2. Reload the whole order after a save (the screen's `load`). 3. Device data: 3565554037 tickets 1, 3,
   4, read-only check first. Recorded in → knowledge:patterns/design-source-precedence.md.
4. (Plan's `Yours to decide`, 2026-11-30: "Do the steps yourself through Chrome.") Account A's steps (shares of
   tickets 4 and 1, the fill of ticket 4, the cancel of ticket 1's share) run in the owner's Chrome, signed in as A;
   the phone stays on B.
5. (plan-review Decide 1, 2026-11-30: "1 (a)") The agent runs the two read-only production queries through the
   prod-incident helper once the owner approves its permission prompt.
6. (plan-review Decide 2, 2026-11-30: "2 (a)") Ticket 1 is not spent on an owner save in the app; it stays pending.
7. (pressure Decide 1, 2026-12-01: "1: (a), fold the fixes") Subagent 1 also owns `src/api/index.ts` and deletes the
   unused `getTicketHolderForm`/`saveTicketHolder` re-exports; the two test-strength fixes of the pressure report's
   Not blocking list are folded too ("Fold of 2026-12-01").

## Sibling plan checks (swept 2026-11-30 over every file this plan writes; `src/api/index.ts` swept 2026-12-01)

Lines in other `docs/plans/PLAN-*.md` that grep, lint, type-check or count tests over these files. Line numbers are
as at `c2c45309`, before step 6 inserts lines; after it, find each by its text. Phase 1 step 6 runs each as written.
- Superseded by step 6: `PLAN-ticket-holder-after-purchase.md:140` (`rg -q "saveTicketHolder\("` on
  `useTicketHolderForm.ts`), `:326` (`validateHolder\([\s\S]*saveTicketHolder\(`) and `:116` (`Tests:\s+33 passed`:
  measured 33 at HEAD, 35 with the 2 new `holderValidation` tests); `PLAN-share-tickets.md:137` (`Tests:\s+60
  passed`: measured 65 at HEAD, so already red since later batches added tests; 72 with the 7 new `ticketSharesApi`
  tests). Counts measured 2026-11-30 by running `:115` and `:136` as written (`Tests: 33 passed`, `Tests: 65 passed`).
  The fix-check found `:116` and `:137`: they name no source file, so the first sweep's file grep missed them.
- Keep their HEAD result (read against the brief's code): `PLAN-share-tickets.md` 136 (jest incl. `ticketSharesApi.test.ts`),
  232 (tsc filter), 260 (no `formatApiErrorParams`), 264, 265, 283, 298 (no suppression);
  `PLAN-ticket-holder-after-purchase.md` 115 (jest incl. `holderValidation.test.ts`), 122 and 282 (tsc filters),
  132-135 (`openHolderSheet(ticket.contentId, ticket.id)` is kept), 327, 333-337, 339 (`holderUrl` kept), 340;
  `PLAN-preview-fixes-3-ticket-card.md` 114 (tsc ≤ 4), 119, 127 (count 4: the new provider line still matches once),
  130, 131 (`HolderLockedBox` JSX unchanged), 136 (count 2: `holderRoute.ts` has no email text), 141, 142;
  `PLAN-preview-fixes-1-snackbars-links.md` 103 (tsc = 1), 112. Over `src/api/index.ts` (2026-12-01):
  `PLAN-share-tickets.md` 290 (`rg -q "ShareApiError"`: rc 0 at HEAD; the fold keeps `ShareApiError`) and
  `PLAN-vending-order-link.md` 127 (tsc filter `api/(orderDetails|index)\.ts`: no line at HEAD, rc 1, so it passes).
- ESLint, Prettier and tsc lines over these files, kept by block 2's same checks (fix-check list):
  `PLAN-ticket-holder-after-purchase.md` 123, 126, 127, 283, 284, 344, 350; `PLAN-share-tickets.md` 233, 236, 237,
  240, 255, 259; `PLAN-preview-fixes-3-ticket-card.md` 112, 116; `PLAN-preview-fixes-2-sheets.md` 104, 113;
  `PLAN-preview-fixes-1-snackbars-links.md` 97, 106; `PLAN-vending-order-link.md` 130 (ESLint `--max-warnings 0`
  incl. `src/api/index.ts`: 0/0 at HEAD and on the fold's probe).
- Red at HEAD `c2c45309` and after, for causes outside this plan (the plan's Baseline row "sibling plans"; pressure
  round 1 measured them; → knowledge:concerns/stale-plan-acceptance-lines.md):
  `PLAN-preview-fixes-2-sheets.md:110` (33, not 3: its tsc pattern is not anchored and counts `build/` copies),
  `:119` (2, not 3) and `:122` (H2's checks; H2 moved out and the sheet kept `snapPoints`, `TicketHolderSheet.tsx:186`,
  `:206-207`; that plan's `## Amendments` replaces both lines and the replacements pass); `PLAN-share-tickets.md:230`
  and `PLAN-ticket-holder-after-purchase.md:121` (`error TS` 544 against a cap of 519; 514 without the `build/`
  copies); `PLAN-vending-order-link.md:126` (found 2026-12-01: `error TS` 544 against a cap of 526, the same cause).

## Test data (from the batch 4 and 5 notes; to re-check in Phase 1)

- 3565554037 (Kiosk Test, account A): on 2026-11-27 tickets 1, 3, 4 had no `dbo.TicketPerson` row (batch 4 notes);
  ticket 2 has a holder ("TestB Probe"). Ticket 3 (226299307) has a pending email share to B, `195f7768…`, expiring
  2026-12-02 07:37:43 UTC; its email is in B's inbox. Ticket 2 has `96977106…` (email to B, P, expires 2026-12-02
  10:32:29 UTC), not needed here.
- The planning session's read-only query was refused by the permission classifier; Phase 1 step 2 runs it through
  the prod-incident helper once the owner approves the prompt (answer 5), before any device step:
  `SELECT t.Id AS TicketId, CASE WHEN tp.TicketId IS NULL THEN 1 ELSE 0 END AS noHolder FROM dbo.TicketsRequest tr JOIN dbo.Ticket t ON t.TicketsRequestId = tr.Id LEFT JOIN dbo.TicketPerson tp ON tp.TicketId = t.Id WHERE tr.TransactionId = '3565554037' AND t.Status = 1 ORDER BY t.Id`
  and the shares: `SELECT LEFT(CONVERT(varchar(36), s.ShareId), 8) AS ShareId, s.Channel, s.Status, s.ExpiresAt, st.TicketId FROM orders.TicketShare s JOIN orders.TicketShareTicket st ON st.ShareId = s.ShareId WHERE s.OrderId = '3565554037' AND s.Status IN ('A','P')`
  (prod-incident helper `Invoke-ProdSql.ps1 -Node 04 -Database VivaTicketsV2`).

## Baselines (`c2c45309`, Git Bash, repo root)

- `MSYS_NO_PATHCONV=1 npx jest --ci --json --testPathIgnorePatterns /node_modules/ /build/ __tests__/App.test.tsx`:
  success, 27 suites, 138 of 138.
- `npx eslint -f json` on the 12 existing files the plan touches (13 with `src/api/index.ts`, measured in "Fold of
  2026-12-01"): every file 0 errors, 0 warnings.
- `npx prettier --check --end-of-line auto` on the same 12 (13): all clean.
- `npx tsc --noEmit -p .`: rc 2, 544 `error TS` lines, 509 starting `src/` or `__tests__/`; none in the touched files.
- Line counts: `ticketShares.ts` 196, `ticketHolder.ts` 74, `useTicketHolderForm.ts` 304, `TicketHolderSheet.tsx` 260,
  `holderValidation.ts` 163, `TicketCarousel.tsx` 122, `SharedOrderScreen.tsx` 137.

## Dry run (detached worktree `build/wt-rh` at `c2c45309`; removed after)

Method as batch 5: `git worktree add --detach build/wt-rh HEAD`, run from inside it with the repo's tools
(`node ../../node_modules/jest/bin/jest.js`, `…/eslint/bin/eslint.js`, `…/prettier/bin-prettier.js`,
`…/typescript/bin/tsc`).
- Contract tests on HEAD code: 7 failed, 27 passed, 34 total; `holderRoute.test.ts` "Cannot find module".
- After the brief's steps: 36 of 36; whole suite success, 28 suites, 148 of 148; ESLint `--max-warnings 0` rc 0 on
  the 15 files; Prettier clean (after wrapping `loadHolderForm`'s ternary, now in the brief); tsc 514 lines, 509
  `src/`|`__tests__/`, none in the 15 files. Final sizes: `ticketShares.ts` 230, `useTicketHolderForm.ts` 305,
  `TicketHolderSheet.tsx` 261.
- Mutations, all four at once, each turned exactly its own test red (4 failed, 32 passed); reverted → 36 of 36:
  `holderRouteFor` with `shareId && !contentId`; `isHolderNotFillable` without 32001; `noContent` without the 204
  check; `ShareApiError` without `failed?.data`.
- Acceptance blocks 3-4 (15 lines): all exit 0 on the worktree; at HEAD the 9 wiring lines and 3 retired-form lines
  fail, the 3 guards (owner `onHolderSaved={refetchAll}`, no `contentId` in `src/screens/SharedOrder`, no suppression)
  pass. Two first drafts were corrected: `$` after `loadHolderForm(route, ticketId)` failed on CRLF; the
  `<HolderSheetProvider onSaved=…>` grep also matched HEAD, so the banner line is graded instead.

## Fold of 2026-12-01 (owner's answer (a) on `src/api/index.ts`, two test-strength fixes)

Probe in a throwaway `git archive HEAD` extract under `build/` (removed after), with the planning diff applied, the
new `getTicketHolder.ts` added and the two test changes below:
- `__tests__/ticketSharesApi.test.ts` alone: `Tests: 18 passed, 18 total` (11 existing + 7 new).
- Both target mutations at once, `if (response.status === 204) return null;` (no `noContent`) and a save-failure log
  carrying `body: JSON.stringify(error.data)`: `2 failed, 16 passed`, exactly `still refuses a 204 with no body on a
  call that expects JSON` and `keeps the 310xx body of a refused save and logs only its status and code` (the second
  through the exact `toHaveBeenCalledWith` object, not through the `Maria` check).
- The leak only the `Maria` check catches, probed after the fix-check of 2026-12-01 in a second throwaway extract:
  `request`'s own `ticket_share_failed` carrying `body: JSON.stringify(error.data)`. With the old body
  (`message: 'missing'`) the test passed (`√ keeps the 310xx body …`, `1 passed`); with `message: 'Maria: missing'`
  it failed on `expect(received).not.toContain(expected)`, `Expected substring: not "Maria"` (`1 failed`).
- `src/api/index.ts` without the import line and the two export names: ESLint `--max-warnings 0` rc 0, Prettier
  clean. HEAD's barrel: 0/0, clean, 104 lines, CRLF, no tsc line.
- Whole suite without `App.test.tsx`, mutations reverted: `true 27 147/147` (the probe lacked `holderRoute.test.ts`'s
  2 tests: 149 with them).
- Block 4 line 2 with `src/api/index.ts` added: exit 1 at HEAD, exit 0 on the probe. The widened tsc filter
  (`api/(ticketShares|ticketHolder|index)\.ts`): no match on HEAD's tsc output, a match on a fixture line
  `src/api/index.ts(3,1): error TS2305`.

## Contract tests (the main agent writes these before spawning)

`__tests__/ticketSharesApi.test.ts`: add `getSharedHolderForm` (after `getSharedGoogleWalletUrl`) and
`saveSharedHolder` (after `getSharedTickets`) to the import list, then
`import { logEvent } from '../src/helpers/analyticsHelper';` after it, and append after the last `});`:

```ts
describe('shared holder routes', () => {
  const HOLDER = `${ROOT}/${SHARE_ID}/tickets/7/holder`;
  const ATTRIBUTES = [{ attributeId: 'first', dynamicValue: 'Maria' }];
  const noContent = () => Promise.resolve({ status: 204, data: '', headers: {} });

  it('reads the holder form by shareId with the bearer, lang and no cookie', async () => {
    const field = { dynamicAttributeId: 'first', required: true, ticketPersonMap: 'FirstName' };
    mockRequest.mockImplementationOnce(() => ok({ ticketId: 7, ticketPrice: 12.5, fields: [field] }));
    const form = await getSharedHolderForm(SHARE_ID, 7);

    expect(form.ticketPrice).toBe(12.5);
    expect(form.fields.map((f) => [f.dynamicAttributeId, f.required, f.ticketPersonMap])).toEqual([
      ['first', true, 'FirstName'],
    ]);
    const cfg = cfgAt(0);
    expect(String(cfg.method).toUpperCase()).toBe('GET');
    expect(urlOf(cfg)).toBe(HOLDER);
    expect(cfg.headers?.Authorization).toBe('Bearer tok-1');
    expect(cfg.params).toEqual({ lang: 'en' });
    expect(cfg.withCredentials).toBe(false);
    expect(headerNames(cfg).some((h) => h.includes('csrf') || h === 'x-share-token')).toBe(false);
  });

  it('refuses a holder form without fields or ticketPrice', async () => {
    mockRequest.mockImplementationOnce(() => ok({ ticketId: 7, fields: [] }));
    await expect(getSharedHolderForm(SHARE_ID, 7)).rejects.toThrow();
  });

  it('saves the attributes by shareId and takes a 204 with no body as success', async () => {
    mockRequest.mockImplementationOnce(noContent);
    await expect(saveSharedHolder(SHARE_ID, 7, ATTRIBUTES)).resolves.toBeUndefined();

    const cfg = cfgAt(0);
    expect(String(cfg.method).toUpperCase()).toBe('POST');
    expect(urlOf(cfg)).toBe(HOLDER);
    expect(cfg.data).toEqual({ attributes: ATTRIBUTES });
    expect(cfg.headers?.Authorization).toBe('Bearer tok-1');
    expect(headerNames(cfg).some((h) => h.includes('csrf'))).toBe(false);
  });

  it('still refuses an HTML page answered with 200 to a save', async () => {
    mockRequest.mockImplementationOnce(() => ok('<!DOCTYPE html><html></html>'));
    await expect(saveSharedHolder(SHARE_ID, 7, ATTRIBUTES)).rejects.toMatchObject({ status: 200, code: null });
  });

  it('still refuses a 204 with no body on a call that expects JSON', async () => {
    mockRequest.mockImplementationOnce(noContent);
    await expect(getSharedHolderForm(SHARE_ID, 7)).rejects.toMatchObject({ status: 204, code: null });
  });

  it('keeps the 310xx body of a refused save and logs only its status and code', async () => {
    // The refused body carries a holder value: no log may carry it.
    const body = { message: 'Maria: missing', errorCode: 31000, response: { missingAttributeIds: ['first'] } };
    mockRequest.mockImplementationOnce(() => fail(400, body));
    await expect(saveSharedHolder(SHARE_ID, 7, ATTRIBUTES)).rejects.toMatchObject({
      status: 400,
      code: null,
      data: body,
    });

    expect(logEvent).toHaveBeenCalledWith('ticket_holder_save_failed', { status: '400', errorCode: '31000' });
    expect(JSON.stringify((logEvent as jest.Mock).mock.calls)).not.toContain('Maria');
  });

  it('refreshes the token and repeats a save refused with 32000 once', async () => {
    mockRequest.mockImplementationOnce(() => fail(403, { errorCode: 32000 })).mockImplementationOnce(noContent);
    await saveSharedHolder(SHARE_ID, 7, ATTRIBUTES);

    expect(mockRequest).toHaveBeenCalledTimes(2);
    expect(mockAuth.refresh).toHaveBeenCalledTimes(1);
    expect(cfgAt(1).headers?.Authorization).toBe('Bearer tok-2');
  });
});
```

`__tests__/holderValidation.test.ts`: add `isHolderNotFillable,` after `buildHolderAttributes,` in the import, and
inside `describe('mapHolderSaveError', …)`, after `it('treats 31002, 31003 and 404 as not fillable', …)`:

```ts
  // A share client error carries the answer as `data` beside `status` and `code` (ShareApiError).
  it('treats a ticket no longer shared (403 32001) as not fillable, and a sign-in refusal (32000) as generic', () => {
    const gone = { status: 403, code: 32001, data: { errorCode: 32001 } };
    const signedOut = { status: 403, code: 32000, data: { errorCode: 32000 } };

    expect(isHolderNotFillable(gone)).toBe(true);
    expect(mapHolderSaveError(gone, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({ kind: 'notFillable' });
    expect(isHolderNotFillable(signedOut)).toBe(false);
    expect(mapHolderSaveError(signedOut, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({ kind: 'generic' });
  });

  it('maps the 310xx body a share client error carries', () => {
    const missing = { status: 400, code: null, data: { errorCode: 31000, response: { missingAttributeIds: ['a'] } } };
    const filled = { status: 422, code: null, data: { errorCode: 31003 } };

    expect(mapHolderSaveError(missing, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({
      kind: 'fields',
      errors: { a: 'REQUIRED' },
    });
    expect(mapHolderSaveError(filled, 7, SAVE_MESSAGES, noTellerErrors)).toEqual({ kind: 'notFillable' });
  });
```

New `__tests__/holderRoute.test.ts`:

```ts
import { holderRouteFor, loadHolderForm, saveHolder } from '../src/screens/OrderDetails/holder/holderRoute';
import { getTicketHolderForm, saveTicketHolder } from '../src/api/ticketHolder';
import { getSharedHolderForm, saveSharedHolder } from '../src/api/ticketShares';

jest.mock('../src/api/ticketHolder', () => ({
  getTicketHolderForm: jest.fn(() => Promise.resolve('order form')),
  saveTicketHolder: jest.fn(() => Promise.resolve()),
}));
jest.mock('../src/api/ticketShares', () => ({
  getSharedHolderForm: jest.fn(() => Promise.resolve('share form')),
  saveSharedHolder: jest.fn(() => Promise.resolve()),
}));

const ATTRIBUTES = [{ attributeId: 'first', dynamicValue: 'Maria' }];

beforeEach(() => {
  jest.clearAllMocks();
});

test('a shared order reads and saves through its share and never sends a contentId', async () => {
  // Shared tickets carry contentId '' today; a filled one must not switch the route either (rule 17).
  for (const contentId of ['', 'owner-content-id']) {
    const route = holderRouteFor('share-1', contentId);
    await expect(loadHolderForm(route, 7)).resolves.toBe('share form');
    await saveHolder(route, 7, ATTRIBUTES);
  }

  expect((getSharedHolderForm as jest.Mock).mock.calls).toEqual([
    ['share-1', 7],
    ['share-1', 7],
  ]);
  expect(saveSharedHolder).toHaveBeenCalledWith('share-1', 7, ATTRIBUTES);
  expect(getTicketHolderForm).not.toHaveBeenCalled();
  expect(saveTicketHolder).not.toHaveBeenCalled();
});

test("the owner's order reads and saves through its contentId", async () => {
  const route = holderRouteFor(undefined, 'cid');
  await expect(loadHolderForm(route, 7)).resolves.toBe('order form');
  await saveHolder(route, 7, ATTRIBUTES);

  expect(getTicketHolderForm).toHaveBeenCalledWith('cid', 7);
  expect(saveTicketHolder).toHaveBeenCalledWith('cid', 7, ATTRIBUTES);
  expect(getSharedHolderForm).not.toHaveBeenCalled();
  expect(saveSharedHolder).not.toHaveBeenCalled();
});
```

## Phase 1 and Phase 2 results

### Phase 1 (2026-12-02)

- **Step 2, data check:** the prod-incident helper call (both queries, PowerShell) was refused by the permission
  classifier again ("Unauthorized Access"). Per step 2, no device or Chrome step ran; the owner is asked. Owner,
  2026-12-02: "Run any check you want against the production db". Re-run 15:03 (azvinevisql04): 226299306 1,
  226299307 1, 226299308 0, 226299309 1 — tickets 1, 3, 4 pending, ticket 2 filled, as expected. Live shares: `195F7768`
  E P expires 2026-12-02 07:37:43 (226299307, ticket 3) and `96977106` E P expires 10:32:29 (226299308): both still
  `P` but past expiry.
- **Share expiry:** ticket 3's share `195f7768…` expired 2026-12-02 07:37 UTC; at 10:10 UTC it is past, so per
  `## Risks` A re-shares ticket 3 to B before the BEFORE step.
- **Re-share of ticket 3** (Chrome, A, owner signed in, 15:11 local): Order Details 3565554037 → Manage your order →
  Send tickets → Share → ticket 3/4 → email to B → "Tickets shared. We've let them know."; ticket 3 shows "Shared, not
  accepted yet". Row: `D35E180B` E P, created 2026-12-02 13:11:58, expires 2026-12-04 13:11:58 UTC, 226299307. The
  expired `195F7768` and `96977106` no longer read `A`/`P` (A and P only listed the new row).
- **Step 3, BEFORE** (HEAD code: the 11 changed source files stashed, backed up and hashed first; Metro; phone signed
  out of A, owner signed B "George2" in): the `D35E180B` link opened "Tickets shared with you", Accept → shared order
  3565554037 "Tickets (1/1)", "Holder details needed", lock box "Available once the holder details are filled in.",
  no "Fill in details" and no "Your tickets are almost ready" (`rg` on the dump: rc 1).
  `build/recipient-holder/01-before-b-ticket3.{png,xml}`.
- **Restore:** `git stash pop` brought back the right content, but `core.autocrlf=true` rewrote the 8 LF files as CRLF
  (8 of 11 hashes failed, all `same` with CR stripped); the backed-up bytes were copied back and all 11 hashes then
  matched.

### Phase 2 (2026-12-02, Samsung `RFGL517Q14Y`, Metro, new code)

- **D1 PASS** (B): Orders → 3565554037 "Shared by George M." shows "Your tickets are almost ready" and ticket 3's "Fill
  in details"; the sheet "Ticket information" loads Όνομα, Επίθετο, a checkbox and Email*; Save empty → "This field is
  required." under Email*; Save with `RecipientB` `Probe`, B's email, checkbox ticked → "Details saved. Your ticket is
  ready.", the order reloads: "Full name RecipientB Probe", the ticket code 7924206617, no banner, no "Holder details
  needed". Production 15:22: 226299307 `noHolder` 0; `D35E180B` now `A`. `build/recipient-holder/d1-*.{png,xml}`.
- **D3 setup** (Chrome, A): A's Send tickets list showed ticket 3 "Shared with George2 M.", "RecipientB Probe";
  ticket 4 shared by email to B → "Shared, not accepted yet"; row `6D44FD95` E P, 226299309, expires 2026-12-04
  13:22:15 UTC.
- **D3 PASS** (31003): B accepted the `6D44FD95` link (order now "2" tickets, banner back), swiped to "Tickets (2/2)",
  "Fill in details", entered B's values without saving. In Chrome, A opened ticket 4's "Fill in details" drawer and
  saved `OwnerA` `Probe`, A's account email (read from A's My Account, not B's), checkbox ticked → ticket 4 "OwnerA
  Probe" with a QR. (`form_input` set only the first controlled input; the other two were clicked and typed.) After
  `adb logcat -c`, B tapped Save: the sheet closed, no "Details saved" snackbar, the order reloaded: "Tickets (2/2)",
  "Full name OwnerA Probe", code 3218258609, no banner. `ReactNativeJS`: `ticket_share_failed { status: 422,
  error_code: null }` then `ticket_holder_save_failed { status: '422', errorCode: '31003' }`; `RecipientB` 0 lines.
  `build/recipient-holder/d3-*`.
- **D4 setup** (Chrome, A): ticket 1 shared by email to B → "Tickets shared. We've let them know.", "Shared, not
  accepted yet".
- **D4 PASS** (32001): B accepted the link (order "3" tickets, "Tickets (1/3)" ticket 1 "Holder details needed"),
  opened ticket 1's sheet and entered the values. In Chrome, A: Send tickets → Share → ticket 1's "Cancel share" →
  in-page "Yes, cancel" → "Share cancelled.". After `adb logcat -c`, B tapped Save: the sheet closed, no snackbar, the
  order reloaded with "2" tickets, "Tickets (1/2)" ticket 3 "RecipientB Probe", no ticket 1, no banner.
  `ReactNativeJS`: `ticket_share_failed { status: 403, error_code: 32001 }` then `ticket_holder_save_failed { status:
  '403', errorCode: '32001' }`; `RecipientB` 0 lines. Production 15:35: 226299306 `noHolder` 1, 226299307/308/309 0;
  shares `D35E180B` A (ticket 3), `6D44FD95` A (ticket 4), `9DE75AAD` C closed 13:35:08 UTC (ticket 1).
  `build/recipient-holder/d4-*`.
- **Account switch:** B signed out in the app; the owner signed A in. (A stray tap: the Profile tab's coordinates hit
  the Shared Order screen's "Add event to Calendar"; the calendar permission was answered "Don't allow", nothing
  changed. Recorded in `mistakes/device-tap-coordinates.md`.)
- **D2 PASS** (A): Orders → 3565554037 (the `/en/order-details/…` link does not resolve to the app,
  `concerns/web-well-known-deeplink-files.md`) → "Tickets (3/4)", "Shared with George2 M.", "Full name RecipientB
  Probe", code 7924206617. `build/recipient-holder/d2-*`.
- **D5 PASS** (A): the same order shows "Your tickets are almost ready" and ticket 1's "Fill in details"; after `adb
  logcat -c`, the sheet loaded "Ticket information", Όνομα, Επίθετο, Email*; no `ticket_holder_load_failed` or
  `ticket_share_failed`. Closed with hardware Back without saving (Back also popped Order Details: the known X2
  behaviour, `concerns/preview-device-run-2026-11-25.md`). Production 15:43: 226299306 `noHolder` 1, the other three
  0. `build/recipient-holder/d5-*`.
- **Wiring re-run:** the 11 source files still match their pre-stash hashes (unchanged since the confirming review);
  blocks 3-4 all 15 lines rc 0.
- **Knowledge:** corrected in place: `patterns/ticket-holder-after-purchase.md` (both sections),
  `patterns/share-tickets-client.md` "Share API client bypasses httpClient" (line refs re-read),
  `concerns/order-details-size.md` (84 lines, and its description), `concerns/stale-plan-acceptance-lines.md` (`:137`
  resolved). Added: `concerns/kiosk-test-data.md` (only ticket 1 pending), `concerns/git-autocrlf-stash.md`,
  `concerns/web-well-known-deeplink-files.md` (`/en/order-details/`), `mistakes/device-tap-coordinates.md`; one
  `log.md` verification entry. Steps 4-7 do not depend on production data and
  ran first.
- **Step 4, contract tests red** (HEAD code, tests added): `Tests: 8 failed, 27 passed, 35 total`, `Test Suites: 3
  failed`, `holderRoute.test.ts` "Cannot find module '../src/screens/OrderDetails/holder/holderRoute'". Block 3 lines
  1-9 rc 1 each; block 3 line 10 rc 0; block 4 lines 1-3 rc 1 each; block 4 line 4 rc 0; block 4 line 5 without
  `src/mappings/getTicketHolder.ts` rc 0. All as the Baseline.
- **Step 5, Subagent 1:** contract run `Tests: 37 passed, 37 total`; Red proof for all five mutations (each 1 failed,
  36 passed; 37/37 after revert); `ticketShares.ts` 230 lines, `useTicketHolderForm.ts` 305.
- **Step 6, sibling lines:** the four replacements pass (`holder-jest.txt` `Tests: 35 passed, 35 total`,
  `share-jest.txt` `Tests: 72 passed, 72 total`, both `saveHolder\(` greps rc 0). Every "keep" check rc 0 (the
  tsc-filter lines run after their block's `T=` and tsc lines, `PLAN-ticket-holder-after-purchase.md:284` included);
  `PLAN-preview-fixes-2-sheets.md` amendments 158 and 160 rc 0. Red as at HEAD and expected:
  `PLAN-share-tickets.md:231`, `PLAN-ticket-holder-after-purchase.md:122`, `PLAN-preview-fixes-2-sheets.md:110`,
  `:119`, `:122`, `PLAN-vending-order-link.md:126` (line numbers after the inserts).
- **Step 7, gate (first pass):** blocks 1-4, all 21 lines rc 0. Suite `true`, 28 suites, 149/149. tsc 544 `error TS`
  lines, 509 under `src/`|`__tests__/`, none in the 16 files. Sizes: `TicketHolderSheet.tsx` 261,
  `TicketCarousel.tsx` 124, `SharedOrderScreen.tsx` 142.
- **Review** (`code-reviewer`): one minor finding, F1: a second comment line above `banner` in `TicketCarousel.tsx`
  (the brief's parenthetical note copied as comment text) made the component 85 lines against the plan's 84. Fixed by
  deleting the line: component `:34-117`, 84 lines; file 123. The review's open point, whether the owner's log
  parameters are unchanged, settled by `git show HEAD:src/api/ticketHolder.ts`: `logHolderFailure`'s object is
  identical to `holderFailureParams`. Two non-blocking suggestions (the `errorBody` and provider doc comments) not
  taken: both comments are as the brief prescribed.
- **Gate after the fix:** blocks 1-4 all 21 lines rc 0; step 6's lines as in the first pass.
- **Confirming review** (`code-reviewer`): F1 resolved, no findings. Phase 1 code is final; nothing edited after it.

## Open review findings

Verdict: NEEDS REVISION (plan-review, 2026-11-30, plan be608566b7bc)
- [closed] The change turns two acceptance lines of `PLAN-ticket-holder-after-purchase.md` red (`:140` `rg -q "saveTicketHolder\("` and `:326` `validateHolder\([\s\S]*saveTicketHolder\(`, both on `useTicketHolderForm.ts`), block 4 line 2 asserts the opposite, and no owner or page line covers them; supersede both in that plan's established `# superseded by PLAN-recipient-holder-details: …` form with `saveHolder\(` replacements, owned by the main agent and named on the page (plan-review, 2026-11-30) — folded 2026-11-30, the fix-check failed it (missed the count lines `PLAN-ticket-holder-after-purchase.md:116` and `PLAN-share-tickets.md:137`); repaired once in step 6 and the page; the owner accepted the repair 2026-11-30 ("accept the repair")
- [closed] Coverage splits the one Goal Wiring bullet into two rows ("Wiring: block 3 …" and "Block 4 proves …"); merge them into one verbatim row (plan-review, 2026-11-30) — folded 2026-11-30
- [closed] The contract tests name no risk-checklist area, and reachability (SharedOrderScreen → provider → share route) has no contract test, only block 3 and D1; label each test's area in the brief and either add a small `HolderSheetProvider` render test under `SharedOrderProvider` or say on the page that D1 grades reachability (plan-review, 2026-11-30) — folded 2026-11-30 (areas labelled; `## Proof` names block 3 and D1)
- [closed] Page clarity (reading test): "H9" is not explained on the page; "blocks 3-4's 12 change lines" does not say which (block 3 lines 1-9, block 4 lines 1-3); the page does not say the main agent drives the phone in every device step (plan-review, 2026-11-30) — folded 2026-11-30
- [closed] Decide: Phase 1 step 2 needs the owner to allow, or run, the read-only production queries, and the page never asks for it; put it on `Yours to decide` (plan-review, 2026-11-30) — folded 2026-11-30 (answer "1 (a)")
- [closed] Decide: "Say if you want ticket 1 spent on it" (Left out) is a choice kept for the approver while `Yours to decide` says none left; list it there with its default (no) or drop the offer (plan-review, 2026-11-30) — folded 2026-11-30 (answer "2 (a)")

Verdict: NOT READY (pressure, 2026-11-30, plan 7a2f84b53369)
- [closed] Decide: brief step 6 removes the only `@api` use of `getTicketHolderForm` and `saveTicketHolder` (`useTicketHolderForm.ts:6`), so their re-exports in `src/api/index.ts:31,90-91` become dead, and the brief forbids editing `src/api/index.ts`; (a) give Subagent 1 `src/api/index.ts` and delete the three lines (13 source files, 16 in block 2, counts updated on the page, in Coverage and the commits), or (b) keep them and record them in `concerns.md`; recommended (a), CLAUDE.md principle C (pressure, 2026-11-30) — folded 2026-12-01 (owner's answer "1: (a)"); the fix-check failed it (the sibling sweep missed `src/api/index.ts`: `PLAN-share-tickets.md:290`, `PLAN-vending-order-link.md:126,127,130`); repaired once in "Sibling plan checks", the Baseline and knowledge; the owner accepted the repair 2026-12-01 ("accept both repairs")
- [closed] Test strength (pressure Not blocking, folded 2026-12-01): the privacy test's refused body now holds `Maria`, and a new test refuses a 204 to a call without `noContent`; the fix-check failed the first fold's evidence (an unprobed "would have passed" claim); repaired once with a probed mutation (`ticket_share_failed` carrying the body: passes with the old body, fails with `Maria`); the owner accepted the repair 2026-12-01 ("accept both repairs") (fold, 2026-12-01)

## Run log (pressure, 2026-11-30)

- **Round 1** (fresh `senior-software-engineer` runner; three reviewers). 13 folds:
  - a save that lands after B left the shared order would run `load`, whose `clearOrderDetails()` runs before its stale guard, so `onHolderSaved` became `reloadIfFocused`;
  - the owner-path grading claim was corrected;
  - TicketCarousel is 83 lines, going to 84;
  - the banner and D16 comments were reworded;
  - the brief's per-file line endings;
  - the sibling constraint counts;
  - the `/build/` ignore pattern in the Baseline;
  - a Baseline row for the sibling plans, with five reds expected;
  - step 6's line shifts and the 3-space indent;
  - step 4 runs the BEFORE greps;
  - the PowerShell call in step 2;
  - four more knowledge pages in Phase 2.

  Rejected:
  - the backdrop/portal leftover after a mid-dismiss 32001 (`BottomSheetModal.tsx:364-397` closes the sheet and removes the portal);
  - the CRLF `$` note, a worktree artefact.

  Codex leg skipped (CLI not installed). 2 PLAUSIBLE claims probed. No dimension unowned. Page changed (149 lines). Lint PASS.
- **Round 2** (fresh runner; four reviewers). 12 folds:
  - D1's logcat check was dropped (debug OkHttp logs bodies, `MainApplication.kt:133-137,159`), and D3/D4 assert `ticket_holder_save_failed` 31003/32001 under `ReactNativeJS`;
  - step 4 runs block 4 line 5 without the not-yet-created file;
  - the phone runs B (D1, D3, D4), then A (D2, D5);
  - complete test values;
  - the ticket id mapping in step 2;
  - a `docs [plans]` commit for results and the status flip;
  - the two-events logging claim was corrected;
  - "a GET probe";
  - the brief's provider reason;
  - `:137` already red;
  - the padded jest `Tests:` line and the one-check constraint;
  - the Kiosk Test data note.

  Rejected: none. Decide: the `src/api/index.ts` re-exports. Codex leg skipped; tamper compare matched. 2 PLAUSIBLE claims probed. No dimension unowned. Page changed (149 lines). Lint PASS.
- **External pass:** off.
- **Fix-check** (fresh `code-reviewer`): all 25 folds PASS, none superseded.

  New:
  - these notes named an AI tool (Rule 7), fixed above;
  - these notes disagreed with the Baseline on `PLAN-preview-fixes-2-sheets.md:110`/`:119`, fixed in "Sibling plan checks";
  - `order-details-size.md`'s description line also needs the 84 (not blocking);
  - an "open" doubt that the `reloadIfFocused` code was dry-run, refuted by round 1's evidence below.

  Its knowledge read also corrected `concerns/stale-plan-acceptance-lines.md` (batch 2's `## Amendments` does replace `:122`).
- **Page:** changed in both rounds, so the plan-review reading test of 2026-11-30 is out of date.

### Evidence (from the round reports)

- **HEAD tsc:** 544 `error TS` lines, 509 under `src|__tests__`, 30 under `build/`. `PLAN-preview-fixes-2-sheets.md:110`'s pattern counts 33 (3 when anchored at `^src/`). `:119` counts 2. Amended block 8 counts 2, and amended block 9 passes (rc 1). `:122` fails (rc 0).
- **`git ls-files --eol`:**
  - CRLF: `ticketShares.ts`, `SharedOrderScreen.tsx`, `__tests__/ticketSharesApi.test.ts`.
  - LF: `ticketHolder.ts`, `holder/*`, `TicketCarousel.tsx`, `__tests__/holderValidation.test.ts`.
- **`/build/` ignore pattern**, run inside a `git archive` extract under `build/`: `--listTests --testPathIgnorePatterns /build/` lists 0 tests; without the pattern it lists 2.
- **`reloadIfFocused` dry run** (round 1; brief step 10 plus the focus check applied):
  - new block 3 line 1: good RC=0, HEAD RC=1, `prop=load` RC=1, no-guard RC=1;
  - ESLint `--max-warnings 0` RC=0, Prettier clean;
  - tsc 514 lines (509 under `src`), none in `SharedOrder`.
- **Block 4 line 5 at HEAD** names `src/mappings/getTicketHolder.ts` and `__tests__/holderRoute.test.ts`: `rg` rc 2, guard exit 1. Without them: rc 1.
- **Step 4 variant**, on two fixtures:
  - without the missing path: rg rc 1, exit 0;
  - verbatim: rg rc 2, exit 1;
  - with an `eslint-disable` added: rg rc 0, exit 1.
- **Debug logging:** `MainApplication.kt:136` sets `Level.BODY` when `BuildConfig.DEBUG`, and `:159` makes it the app's OkHttp client factory.
- **`OrderDetailsScreen.tsx`** is 428 lines at HEAD (421 and 424 in the merge's parents), so `PLAN-share-tickets.md:295` is red. Recorded in `concerns/stale-plan-acceptance-lines.md`.
