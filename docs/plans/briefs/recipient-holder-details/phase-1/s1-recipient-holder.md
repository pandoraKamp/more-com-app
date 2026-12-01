# Brief: Subagent 1 — recipient holder details — PLAN-recipient-holder-details

Plan `docs/plans/PLAN-recipient-holder-details.md`, row "Subagent 1 — recipient holder details", agent
`software-engineer`.

## Why
A share recipient sees a ticket whose holder details are missing as locked, with no "Fill in details" and no banner,
because `SharedOrderScreen` passes no `onHolderSaved` to `TicketCarousel`, so no `HolderSheetProvider` is mounted
(`src/screens/OrderDetails/TicketCarousel.tsx:41-42,78-80`), and the holder calls are keyed by the owner's contentId
(`src/api/ticketHolder.ts:21-22`), which shared tickets never carry (`contentId: ''`,
`src/mappings/getTicketShares.ts:104`). The owner decided on 2026-11-30 (superseding H9) that recipients get the
owner's banner, button and sheet through the share routes `GET`/`POST
/_api/ticket-shares/{shareId}/tickets/{ticketId}/holder` (Ticketing.Web handoff rule 18, gap 6.E), and that the whole
shared order reloads after a save, through the screen's own `load`, while the screen is focused (step 10) (→
knowledge:patterns/design-source-precedence.md#recipients-fill-holder-details-through-the-share-routes-h9-superseded).

Server facts (Ticketing.Web `TicketShareController.vb` `GetHolderForm`/`SaveHolder`,
`TicketShareRecipientService.vb`): GET answers the buyer's `{ ticketId, ticketPrice, fields }`; POST answers **204
with an empty body**, or the buyer's refusals `{ message, errorCode, response }` (400 31000/31001/31004, 422
31002/31003, 502 31005); a ticket the caller does not hold, or a share that ended, answers **403 32001**
(`NotHeld`, `ResolveRecipient`); no sign-in answers 403 32000. The share client sends the bearer, no cookie, no
x-csrf, and refreshes once on 32000 (`request` in `src/api/ticketShares.ts`).

## Files Owned
- `src/api/ticketShares.ts`
- `src/api/ticketHolder.ts`
- `src/api/index.ts` (step 12: two re-exports go)
- `src/mappings/getTicketHolder.ts` (new)
- `src/screens/OrderDetails/holder/holderRoute.ts` (new)
- `src/screens/OrderDetails/holder/HolderSheetProvider.tsx`
- `src/screens/OrderDetails/holder/TicketHolderSheet.tsx`
- `src/screens/OrderDetails/holder/useTicketHolderForm.ts`
- `src/screens/OrderDetails/holder/holderValidation.ts`
- `src/screens/OrderDetails/holder/HolderLockedBox.tsx` (doc comment only)
- `src/screens/OrderDetails/holder/HolderSheetContext.tsx` (doc comment only)
- `src/screens/OrderDetails/TicketCarousel.tsx`
- `src/screens/SharedOrder/SharedOrderScreen.tsx` (a focus-checked reload and one prop)

## Files Read-Only
- `__tests__/ticketSharesApi.test.ts`, `__tests__/holderValidation.test.ts`, `__tests__/holderRoute.test.ts` — the
  contract (the main agent wrote them; 8 tests fail and the route suite cannot load before your edits).
- `src/screens/OrderDetails/SharedOrderContext.tsx` — `useSharedOrder()` returns `{ shareId, sharedBy }` on a shared
  order and `null` elsewhere.
- `src/screens/SharedOrder/useSharedOrderLoad.ts` — `load` (order + tickets, 32001 → `failure: 'inactive'`). It calls
  `clearOrderDetails()` before its stale-answer guard (`isCurrent`), so a `load` run after the screen was left empties
  the order store of the screen on show; a later focus of the shared screen calls `load` itself.
- `src/mappings/getReservation.ts` — `mapTicketPersonFormFields`.
- Do not edit: `src/screens/OrderDetails/OrderDetailsScreen.tsx`, `src/mappings/getTicketShares.ts`,
  `src/screens/SharedOrder/useSharedOrderLoad.ts`, the tests.

## What exists today
- `ticketHolder.ts` (74 lines): types `TicketHolderForm`, `HolderAttribute`; `logHolderFailure`; `getTicketHolderForm`
  validates `fields`/`ticketPrice` inline and maps with `mapTicketPersonFormFields`; `saveTicketHolder` posts with
  `skipAuth: true` (the owner's route works with it today: keep it).
- `ticketShares.ts` (196 lines): `ShareApiError(status, code)`; `ShareRequest`; `send` throws on a failure and on any
  2xx body that is not an object; `request` adds the token refresh and logs `ticket_share_failed`.
- `HolderSheetProvider` keeps `{ contentId, ticketId }` and renders `TicketHolderSheet` with `contentId`;
  `useTicketHolderForm` takes `contentId` and calls `getTicketHolderForm` / `saveTicketHolder` from `@api`.
- `isHolderNotFillable` (404, 31002, 31003) closes the sheet and calls `onDone`, on load and on save.
- `HolderLockedBox` calls `holderSheet.openHolderSheet(ticket.contentId, ticket.id)`: leave that call as it is.

## Steps
1. **New `src/mappings/getTicketHolder.ts`**, exactly:
   ```ts
   import { mapTicketPersonFormFields } from './getReservation';
   import type { TicketHolderForm } from '../api/ticketHolder';

   /** Maps a holder form answer; an empty or waived form must never come from a malformed response. */
   export const parseTicketHolderForm = (data: any, ticketId: number): TicketHolderForm => {
     if (!Array.isArray(data?.fields) || typeof data?.ticketPrice !== 'number') {
       throw new Error('Ticket holder form response is missing fields or ticketPrice');
     }
     return {
       ticketId: data.ticketId ?? ticketId,
       ticketPrice: data.ticketPrice,
       fields: mapTicketPersonFormFields(data.fields),
     };
   };

   /**
    * The analytics parameters of a failed holder call: only the HTTP status and the server's error code, because the
    * request and the response may carry the holder's personal data.
    */
   export const holderFailureParams = (error: any): { status: string; errorCode: string } => {
     const data = error?.response?.data ?? error?.data;
     return {
       status: String(error?.response?.status ?? error?.status ?? 'unknown'),
       errorCode: String(data?.errorCode ?? 'unknown'),
     };
   };
   ```
2. **`ticketHolder.ts`.** Replace the `mapTicketPersonFormFields` import with
   `import { holderFailureParams, parseTicketHolderForm } from '../mappings/getTicketHolder';`. Delete
   `logHolderFailure` and its comment. In `getTicketHolderForm` the `try` body becomes the `httpClient.get` line plus
   `return parseTicketHolderForm(response.data, ticketId);`; both catches call
   `logEvent('ticket_holder_load_failed' | 'ticket_holder_save_failed', holderFailureParams(error));`. Nothing else
   changes (same URL, headers, `skipAuth`, event names, parameters).
3. **`ticketShares.ts`.**
   - Imports, after the `getTicketShares` block: `import { holderFailureParams, parseTicketHolderForm } from
     '../mappings/getTicketHolder';` and `import type { HolderAttribute, TicketHolderForm } from './ticketHolder';`
     (type-only: no runtime edge to `httpClient`).
   - `ShareApiError`: add `/** The refused answer's body, which the holder sheet maps (310xx); never logged. */ readonly
     data: unknown;`, a third constructor parameter `data?: unknown`, and `this.data = data;`.
   - `ShareRequest`: add `/** The route answers 204 with no body on success. */ noContent?: boolean;`.
   - `send`: the catch throws `new ShareApiError(failed?.status ?? null, toShareErrorCode(failed?.data),
     failed?.data)`; right after the `try/catch`, before the HTML comment, add
     `if (req.noContent && response.status === 204) return null;` (a 200 HTML page is still refused).
   - Before `getSharedGoogleWalletUrl`, add:
     ```ts
     const holderPath = (shareId: string, ticketId: number) => `${shareId}/tickets/${ticketId}/holder`;

     /** The holder form of one ticket the recipient holds; the same body as the buyer's holder GET. */
     export const getSharedHolderForm = async (shareId: string, ticketId: number): Promise<TicketHolderForm> => {
       try {
         return parseTicketHolderForm(await request({ method: 'GET', path: holderPath(shareId, ticketId) }), ticketId);
       } catch (error) {
         logEvent('ticket_holder_load_failed', holderFailureParams(error));
         throw error;
       }
     };

     /** Saves the holder details of one ticket the recipient holds; the first save of either side wins (31003). */
     export const saveSharedHolder = async (
       shareId: string,
       ticketId: number,
       attributes: HolderAttribute[],
     ): Promise<void> => {
       try {
         await request({ method: 'POST', path: holderPath(shareId, ticketId), data: { attributes }, noContent: true });
       } catch (error) {
         logEvent('ticket_holder_save_failed', holderFailureParams(error));
         throw error;
       }
     };
     ```
4. **New `src/screens/OrderDetails/holder/holderRoute.ts`**, exactly:
   ```ts
   import {
     getTicketHolderForm,
     saveTicketHolder,
     type HolderAttribute,
     type TicketHolderForm,
   } from '../../../api/ticketHolder';
   import { getSharedHolderForm, saveSharedHolder } from '../../../api/ticketShares';

   /** Where one ticket's holder details are read and saved: the owner's order, or a recipient's share. */
   export type HolderRoute = { kind: 'order'; contentId: string } | { kind: 'share'; shareId: string };

   /** A shared order always goes through its share: its tickets carry no contentId, and the owner's is never sent. */
   export const holderRouteFor = (shareId: string | undefined, contentId: string): HolderRoute =>
     shareId ? { kind: 'share', shareId } : { kind: 'order', contentId };

   export const loadHolderForm = (route: HolderRoute, ticketId: number): Promise<TicketHolderForm> =>
     route.kind === 'share'
       ? getSharedHolderForm(route.shareId, ticketId)
       : getTicketHolderForm(route.contentId, ticketId);

   export const saveHolder = (route: HolderRoute, ticketId: number, attributes: HolderAttribute[]): Promise<void> =>
     route.kind === 'share'
       ? saveSharedHolder(route.shareId, ticketId, attributes)
       : saveTicketHolder(route.contentId, ticketId, attributes);
   ```
   Import the API modules by path, not `@api`: the route test mocks them by path.
5. **`holderValidation.ts`.** After `ERROR_TELLER_REJECTED` add
   `// A recipient's holder route: the ticket is no longer shared with this account.` and
   `const ERROR_SHARE_GONE = 32001;`. `isHolderNotFillable` returns true for `code === ERROR_SHARE_GONE` too; its doc
   comment becomes: "True when the ticket can no longer be filled in here: unknown (404), not pending (31002), already
   submitted (31003), or no longer shared with the recipient (32001). The sheet then closes and the order reloads."
6. **`useTicketHolderForm.ts`.** The `@api` import keeps only `fetchCities, getCountryCodes`; add
   `import { loadHolderForm, saveHolder, type HolderRoute } from './holderRoute';` after the `./holderValidation`
   import. Replace `contentId: string` with `route: HolderRoute` in `UseTicketHolderFormOptions` and `SaveContext`;
   `useHolderFormData(route: HolderRoute, …)` calls `loadHolderForm(route, ticketId)` with effect deps
   `[route, ticketId]`; `useHolderSave({ form, route, … })` calls
   `await saveHolder(route, ticketId, buildHolderAttributes(fields, values, data.ticketPrice));`;
   `useTicketHolderForm({ route, ticketId, onDone })` passes `route` to both. No other line changes.
7. **`TicketHolderSheet.tsx`.** `import type { HolderRoute } from './holderRoute';` after the `holderValidation` type
   import; the prop `contentId: string` becomes `route: HolderRoute`; the component destructures `route` and calls
   `useTicketHolderForm({ route, ticketId, onDone: handleDone })`.
8. **`HolderSheetProvider.tsx`**, the whole file:
   ```tsx
   import React, { useCallback, useMemo, useState } from 'react';

   import { HolderSheetContext, type HolderSheetContextValue } from './HolderSheetContext';
   import TicketHolderSheet from './TicketHolderSheet';
   import { holderRouteFor, type HolderRoute } from './holderRoute';
   import { useSharedOrder } from '../SharedOrderContext';

   type HolderSheetTarget = { route: HolderRoute; ticketId: number };

   /**
    * Owns the "Ticket information" sheet of the Order Details screen. `openHolderSheet` mounts a fresh sheet
    * for one ticket; `onSaved` runs once that ticket is saved, or turns out to be no longer fillable.
    * On a recipient's shared order the sheet reads and saves through the share, never a contentId.
    */
   export default function HolderSheetProvider(props: {
     onSaved: () => void;
     children: React.ReactNode;
   }): React.JSX.Element {
     const { onSaved, children } = props;
     const shareId = useSharedOrder()?.shareId;
     const [target, setTarget] = useState<HolderSheetTarget | null>(null);

     const openHolderSheet = useCallback(
       (contentId: string, ticketId: number) => {
         setTarget({ route: holderRouteFor(shareId, contentId), ticketId });
       },
       [shareId],
     );
     const value = useMemo<HolderSheetContextValue>(() => ({ openHolderSheet }), [openHolderSheet]);

     // The sheet has already dismissed itself; its onDismiss clears the target, as a swipe or backdrop close does.
     const handleDismiss = useCallback(() => setTarget(null), []);

     return (
       <HolderSheetContext.Provider value={value}>
         {children}
         {target ? (
           <TicketHolderSheet
             key={target.ticketId}
             route={target.route}
             ticketId={target.ticketId}
             onDone={onSaved}
             onDismiss={handleDismiss}
           />
         ) : null}
       </HolderSheetContext.Provider>
     );
   }
   ```
   `useSharedOrder()` is read here, under `SharedOrderProvider` (`SharedOrderScreen.tsx` wraps the `TicketCarousel` in
   it), and handed down as the route, so nothing inside the `BottomSheetModal` needs the screen's context. The key is
   the ticket id alone: one provider serves one order, and ticket ids are unique.
9. **`TicketCarousel.tsx`.** The prop becomes required, and its D16 comment ("Left out on a recipient's shared order
   …") is replaced by
   `// Runs after a holder save, or when the sheet finds the ticket no longer fillable: the screen reloads the order.`
   above `onHolderSaved: () => void;`. Then:
   ```tsx
     const banner = hasHolderPending(tickets) ? <HolderBanner /> : null;
     const withHolderSheet = (children: React.ReactNode) => (
       <HolderSheetProvider onSaved={onHolderSaved}>{children}</HolderSheetProvider>
     );
   ```
   The comment above `banner` becomes
   `// Not gated on isLoading: the owner's refetch keeps the stored tickets, so the banner stays while a save refetches.`
   (a shared order's `load` empties them first).
10. **`SharedOrderScreen.tsx`.** The React import becomes `import React, { useCallback, useEffect, useMemo } from
    'react';`. Right after the `useSharedOrderLoad(shareId, navigation)` line (above `useAcceptedToast`, so before the
    early returns), add:
    ```tsx
      // A holder save can land after this screen was left: `load` clears the order store before its own guard, so reload
      // only while this order is focused (a later focus reloads it anyway).
      const reloadIfFocused = useCallback(() => {
        if (navigation.isFocused()) load();
      }, [navigation, load]);
    ```
    `<TicketCarousel tickets={orderTickets || []} isLoading={isLoading} />` becomes
    `<TicketCarousel tickets={orderTickets || []} isLoading={isLoading} onHolderSaved={reloadIfFocused} />`. The sheet
    is a gorhom portal and does not blur the screen, so a save that lands after a swipe-close still reloads; after
    Back, or a share link's stack reset, the route is no longer the navigator's focused one, so `isFocused()` is false
    (`@react-navigation/core` 6.4.17, `useNavigationCache.tsx:157-162`).
11. **Comments.** `HolderSheetContext.tsx`: `/** Null where no HolderSheetProvider is mounted (outside a TicketCarousel).
    */`. `HolderLockedBox.tsx`, the doc comment's last two lines become one:
    `* "Fill in details" inside (owner, 2026-11-25), for the owner and a share recipient alike (rule 18, owner 2026-11-30).`
    (the "A recipient's shared order mounts no holder sheet … (D16)" sentence goes).
12. **`src/api/index.ts`** (owner's answer (a), 2026-12-01). Delete
    `import { getTicketHolderForm, saveTicketHolder } from './ticketHolder';` and the `getTicketHolderForm,` and
    `saveTicketHolder,` lines of the export list (after `deleteReservation,`). After step 6 nothing imports them from
    `@api`: at HEAD their only `@api` importer is `useTicketHolderForm.ts:6`, and `holderRoute.ts` imports
    `../../../api/ticketHolder` by path. Nothing else in the file changes.

Line endings are mixed in the working tree (`git ls-files --eol`): `ticketShares.ts`, `src/api/index.ts`,
`SharedOrderScreen.tsx` and `__tests__/ticketSharesApi.test.ts` are CRLF; `ticketHolder.ts`, every file in `holder/`, `TicketCarousel.tsx` and
`__tests__/holderValidation.test.ts` are LF. Keep each file's own endings. A new file may be LF; Prettier runs with
`--end-of-line auto`.

## Tests (binding names)
The main agent writes these before you start (text in `docs/plans/NOTES-recipient-holder-details.md`, "Contract
tests"); do not edit them. Before the change 8 fail (the planning dry run's 7, plus the 2026-12-01 fold's test whose
function is new), the route suite cannot load and 27 pass; after it 37 of 37 (dry run and the fold's probe). Each test names its risk area (plan-guide
"Grounded test prescriptions"). Each mutation below turned exactly its own test red:
- [reachability, untrusted input: rule 17] `__tests__/holderRoute.test.ts`, `a shared order reads and saves through
  its share and never sends a contentId` — `holderRouteFor` returning the order route when a contentId is present
  (`shareId && !contentId ? …`).
- [lifecycle and retry: sheet close and reload] `__tests__/holderValidation.test.ts`, `treats a ticket no longer
  shared (403 32001) as not fillable, and a sign-in refusal (32000) as generic` — `isHolderNotFillable` without the
  32001 clause.
- [external data shape] `__tests__/ticketSharesApi.test.ts`, `still refuses an HTML page answered with 200 to a save`
  — `if (req.noContent) return null;` without the 204 check.
- [external data shape] `__tests__/ticketSharesApi.test.ts`, `still refuses a 204 with no body on a call that expects
  JSON` — `if (response.status === 204) return null;` without `req.noContent`.
- [external data shape, untrusted input: no personal data logged] `__tests__/ticketSharesApi.test.ts`, `keeps the
  310xx body of a refused save and logs only its status and code` — `ShareApiError` built without `failed?.data`; and
  `request`'s `ticket_share_failed` carrying the refused body (`body: JSON.stringify(error.data)`), which only the
  `not.toContain('Maria')` check catches: its body's message holds `Maria`.
Also new:
- [configuration propagation: bearer, lang, no cookie or x-csrf] `reads the holder form by shareId with the bearer,
  lang and no cookie`;
- [external data shape] `refuses a holder form without fields or ticketPrice`, `saves the attributes by shareId and
  takes a 204 with no body as success`, and `maps the 310xx body a share client error carries` (green before the
  change: it pins the `data` shape `errorBody` reads);
- [lifecycle and retry] `refreshes the token and repeats a save refused with 32000 once`;
- [reachability: the owner's route kept] `the owner's order reads and saves through its contentId`.
No unit test drives the screen path (shared order → `HolderSheetProvider` → share route): the plan's block 3 proves
the wiring and its device leg D1 the behaviour.

## Done when
From the repo root (Git Bash): `MSYS_NO_PATHCONV=1 npx jest --ci __tests__/ticketSharesApi.test.ts
__tests__/holderValidation.test.ts __tests__/holderRoute.test.ts --testPathIgnorePatterns /build/` prints a
`Tests:` line reading `37 passed, 37 total` (jest pads the label). Then, once, the plan's block 3 and block 4 lines
(verbatim in the plan's `### Acceptance`), each exiting 0, for example
`rg -q 'setTarget\(\{ route: holderRouteFor\(shareId, contentId\), ticketId \}\);' src/screens/OrderDetails/holder/HolderSheetProvider.tsx`.

## Constraints and traps
- Rule 17 of the handoff: no recipient code path may read or send a contentId. `holderRouteFor` ignores the contentId
  whenever a shareId exists; never "fall back" to the order route on a shared order.
- Do not route the share holder calls through `httpClient` (Android re-sends a failed POST through axios, →
  knowledge:concerns/android-post-double-send.md) and do not loosen `send`'s non-object check beyond `noContent` + 204.
- Never log a holder value: failures log `holderFailureParams` only (status, errorCode). `request` still logs its own
  `ticket_share_failed` (status, code) for a request that failed, so two events then are expected; a malformed form
  answer (`parseTicketHolderForm` throws) logs only `ticket_holder_load_failed`.
- Keep the owner path byte-for-byte in behaviour: same URL, headers, `skipAuth: true` on the save, event names.
- Every file you own is ESLint-clean (0/0) and Prettier-clean at HEAD (`src/api/index.ts` measured 2026-12-01) and
  must stay so: `npx eslint --max-warnings 0`
  and `npx prettier --check --end-of-line auto` on each. No tsc line in any of them at HEAD; add none. No file goes
  over 400 lines (the largest, `useTicketHolderForm.ts`, ends near 305).
- `TicketCarousel`'s component is over the 50-line rule at HEAD (83 lines, `TicketCarousel.tsx:34-116`); step 9's
  `withHolderSheet` takes three lines for two, so it grows to 84; not refactored here.
- Never silence a check: no `eslint-disable`, `/* eslint … */`, `@ts-ignore`, `@ts-expect-error` or `@ts-nocheck`.
- `PLAN-ticket-holder-after-purchase.md` lines 116, 140 and 326 go red with your change and the new tests (a test
  count and two `saveTicketHolder(` greps), and `PLAN-share-tickets.md:137` (a test count: 60 written, 65 at HEAD, 72
  after) is red already; the main agent supersedes all four after you report. Do not edit any plan. Every other sibling check
  over your files keeps its HEAD result (for example
  `openHolderSheet(ticket.contentId, ticket.id)` in `HolderLockedBox.tsx`, `<TicketHolderSheet` in
  `HolderSheetProvider.tsx`, the `lockBox` style and JSX). `PLAN-preview-fixes-2-sheets.md:122` is red at HEAD
  (H2 moved out): leave `TicketHolderSheet.tsx`'s `snapPoints` and `enableDynamicSizing={false}` as they are.
- The Rule 5 preamble applies: no staging, no commits, no plan edits, one narrowly-scoped check. Your check is the
  `## Done when` pair this brief names: the jest command (with the mutation runs) and, once, the block 3-4 `rg` lines.

## Report
Files changed; the Done-when summary line verbatim and the block 3-4 results; one `Red proof` line per mutation above
(the red line and the green line after the revert); final line counts of `ticketShares.ts` and
`useTicketHolderForm.ts`; assumptions; mistakes and how you corrected them; anything unresolved.
