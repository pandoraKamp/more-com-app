# Brief: S1 — owner flow, menus, PDF — PLAN-share-tickets

Plan `docs/plans/PLAN-share-tickets.md`, row S1, agent `senior-software-engineer`. Design ids refer to
`docs/plans/DESIGN-share-tickets.md`. Visuals come from the Figma "Share Flow / Sender" section, described frame by
frame in `docs/plans/NOTES-share-tickets.md`.

## Why
An order owner cannot send tickets from the app: `ManageOrder` offers only the PDF share, products and Release seat
(`src/screens/OrderDetails/ManageOrder.tsx:52-78`), and no ticket shows a share state. The recipient view (S2) also
needs a one-entry Manage row that downloads the shared PDF by `shareId` (D9), and that row lives in files this row owns.
Decisions: D5 status, D6 flow, D7 labels, D9 recipient PDF, D14 hygiene, D15 copy.

## Files Owned
- `src/screens/OrderDetails/sendTickets/useShareStatus.ts`
- `src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx`
- `src/screens/OrderDetails/sendTickets/MethodStep.tsx`
- `src/screens/OrderDetails/sendTickets/SelectStep.tsx`
- `src/screens/OrderDetails/sendTickets/SelectTicketRow.tsx`
- `src/screens/OrderDetails/sendTickets/ShareStep.tsx`
- `src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx`
- `src/screens/OrderDetails/sendTickets/ShareLabel.tsx`
- `src/screens/OrderDetails/ManageOrder.tsx`
- `src/screens/OrderDetails/MoreInfoSection.tsx`
- `src/screens/OrderDetails/TicketTitle.tsx`
- `src/screens/OrderDetails/TicketCarousel.tsx`
- `src/screens/OrderDetails/TicketCard.tsx`
- `src/components/ItemCard.tsx`
- `src/screens/OrderDetails/ExportTickets.tsx`
- `src/utils/sharedTicketFiles.ts`
- `src/utils/pdfHelpers.ts`

## Files Read-Only
- S0's files (the interfaces are pinned in `s0-foundation.md`, block "Interfaces you produce, verbatim"):
  - `src/api/ticketShares.ts`: `getShareStatus`, `createEmailShare`, `createLinkShare`, `cancelTicketShare`,
    `getShareFileRequest`, `forceShareTokenRefresh`, `ShareApiError`;
  - `src/helpers/ticketShareRules.ts`;
  - `src/types/ticketShares.ts`;
  - `src/helpers/shareTicketsFlag.ts` (`isShareTicketsEnabled()`, the only way to read the flag, D4).
- `src/components/icons/SendTicketsIcon.tsx`: the paper-plane icon the main agent exported from Figma, used in the Manage
  row.
- Patterns: `ReleaseSeat.tsx` (step state in the sheet); `ShareTicketCard.tsx:52-79` (checkbox icons and the image
  row); `TicketDetails.tsx` (detail rows); `src/components/buttons/ButtonPair.tsx`, `PrimaryButton.tsx`,
  `SecondaryButton.tsx`; `src/components/fields/CustomField.tsx` (field look and error text).
- Toast: `StreamingSection.tsx:29-32` and `src/constants/toast.ts:57-71`.
- `LoginPromptScreen.tsx:26-35` (`login()`), for the call only. Its `LoaderOverlay` cannot run inside the sheet (step 7).
- Do not edit:
  - `OrderDetailsScreen.tsx`, `WalletButtons.tsx`, `OrderDetails.tsx`, `OrderDetailsHeader.tsx` (S2);
  - every S0 file;
  - `src/components/fields/*`.

## What exists today
- **Manage row:** `MoreInfoSection` (`src/screens/OrderDetails/MoreInfoSection.tsx`) shows it only when the order is
  not cancelled, pending, in progress, or on delayed delivery (`:157-159`). It opens one gorhom `BottomSheetModal`
  (`:168-197`) whose content is `ManageOrder` (`:189`). Billing is at `:162-164,192-194`. Props today:
  `{ isLoading: boolean; contentId: string }` (`:96`).
- **`ManageOrder`:** keeps `selectedMode` in local state (`:46`); a mode swaps the sheet content (`:79-87`).
- **`ExportTickets`:**
  - lists the non-cancelled tickets (`ExportTickets.tsx:45-47`);
  - exports through `downloadAndShareTickets` and `downloadAndSaveTickets` with `tickets[0]?.contentId` and
    `orderDetails.travelBaseUrl` (`:65-109`);
  - shows the toasts at `:100,109`.
- **`downloadPDF(url, filename, maxRetries)`** (`src/utils/pdfHelpers.ts:164`) sends fixed headers, including a
  `Cookie` (`:174-185`). It checks for `application/pdf` and retries only network errors.
- **`TicketTitle`:** the component spans `:13-75` (63 lines, already over the 50-line cap). Its first row, right side,
  holds the cancelled badge (`:41-49`), else the gov.gr note (`:50-60`); row 2 is `:62-72`.
- **`TicketCarousel`:** props `{ tickets: OrderTicket[]; isLoading: boolean }` (`:14`).
- **`TicketCard.tsx`** is 220 lines, and its component is far over the 50-line function cap. It renders its card
  through `ItemCard` with `isCancelled`, `isPending`, `isDelayed`, `minHeight` and `onLayout` (`TicketCard.tsx:63-69`).
- **`ItemCard`** (`src/components/ItemCard.tsx`, 56 lines): props at `:6-13`; the style array at `:23-29` applies the
  cancelled, pending and delayed borders in that order. Its only other consumer is `ProductCard`
  (`src/screens/OrderDetails/ProductCard.tsx:38`). At 4dd29485 it has 0 tsc and 0 eslint errors.
- **Theme:** cyan `Theme.colors.oceanBlue[500]` (`#01e6ff`) matches Figma's pill and border; use `oceanBlue[700]` for
  the "Shared, not accepted yet" text.
- **`MoreIcons`:** there is no paper-plane glyph; use `SendTicketsIcon`.

**Interface you produce for S2, verbatim:**
```ts
// MoreInfoSection.tsx default export, props:
{ isLoading: boolean; contentId?: string; shareId?: string }
// shareId set => recipient mode: no Billing row, no share status call, the Manage row only when
// tickets.length > 0 && every ticket.isDeliveryAllowed, and its sheet shows ManageOrder in share mode.
// TicketCarousel props stay exactly { tickets: OrderTicket[]; isLoading: boolean }.
```

## Steps
1. **`useShareStatus.ts`.** Write a module-level zustand store `{ contentId: string | null; status: ShareStatus | null }`
   (no persist), and export:
   - `refreshShareStatus(contentId: string): Promise<ShareStatus | null>`, a plain function with no hooks. It calls
     `getShareStatus` and writes the store, but drops a response whose `contentId` is no longer the latest request. A
     failure returns the previous status only when the store holds the same `contentId`; otherwise `null`.
   - The store resets to `{ contentId: null, status: null }` whenever `useAuthStore` `isAuthenticated` changes (a
     module-level `useAuthStore.subscribe`): `completeLogout` does not clear it (`useAuthStore.ts:75-80`).
   - `useShareStatus(contentId: string | undefined, enabled: boolean)`, the only hook that touches navigation. When
     `enabled` is true, `isShareTicketsEnabled()` holds, a `contentId` exists and the order is `CO`, it calls
     `refreshShareStatus` on focus (`useFocusEffect`). Read `CO` as a selector boolean
     (`useOrdersStore((s) => s.orderDetails?.status === 'CO')`) and put it in the callback's dependencies: at mount the
     owner screen has just cleared the store (`OrderDetailsScreen.tsx:234-241`) and writes the order later (`:114-115`),
     so a check that runs only at mount never fires. Only `MoreInfoSection` calls it. The text `isShareTicketsEnabled()`
     appears in this file (block 5 greps it).
   - `useShareStatusValue(): ShareStatus | null`, a zustand selector returning the status only while
     `isShareTicketsEnabled()` holds and the store's `contentId` equals `useOrdersStore().contentId`.
   - `useOwnerLabel(ticket: OrderTicket | undefined): OwnerLabel`, which is `getOwnerLabel(ticket, useShareStatusValue())`.
   - `useOrdersStore().contentId` is typed `string | undefined` (`useOrdersStore.ts:49`); guard it before calling
     `refreshShareStatus` (strict mode makes the bare call TS2345 in a new file).
2. **`ShareLabel.tsx`:**
   - `accepted` → a pill in `oceanBlue[500]` with dark text, `t('Shared with {name}', { name })`;
   - `pending` → `oceanBlue[700]` text, `t('Shared, not accepted yet')`.
3. **`TicketTitle.tsx`:** first extract the cancelled badge and the gov.gr note into two small components in the same
   file, so the component drops under 50 lines. Then, when `useOwnerLabel(tickets[currentTicket - 1])` is non-null,
   render `<ShareLabel>` in the first row's right slot and move the badge and the note to row 2 (D7).
4. **`ItemCard.tsx` / `TicketCard.tsx` / `TicketCarousel.tsx`:** an accepted ticket's card gets a 1 px
   `oceanBlue[500]` border (Figma frame "Shared with Maria P."; D7).
   - `ItemCard` gains `isHighlighted?: boolean`. Put `isHighlighted && styles.highlightedContainer` after the delayed
     entry in the style array (`ItemCard.tsx:27`), with `highlightedContainer: { borderColor:
     Theme.colors.oceanBlue[500], borderWidth: 1 }`, so it wins over the pending and delayed colours. No label ever
     shows on a `CN` ticket, so it never meets the cancelled border.
   - `TicketCard` gains the same optional prop and passes it on as `isHighlighted={isHighlighted}` (block 5 greps that
     text); `TicketCard.tsx` may grow by at most 4 lines (block 5 caps it at 224). Report its growth.
   - `TicketCarousel`'s `renderTicket` passes `isHighlighted={getOwnerLabel(ticket, status)?.kind === 'accepted'}`.
   - `ProductCard` stays as it is: an absent prop is `undefined`, so its card keeps its look. Check every
     `<ItemCard` with `rg -n "<ItemCard" src` and report the list.
   - `renderTicket` (`TicketCarousel.tsx:32`) is a callback FlatList calls, so no hook may run inside it
     (`react-hooks/rules-of-hooks` is an error). Call `useShareStatusValue()` once at the top of `TicketCarousel` and
     `getOwnerLabel(ticket, status)` per ticket.
5. **`MoreInfoSection.tsx`:**
   - Props become `{ isLoading; contentId?; shareId? }`.
   - Call `useShareStatus(contentId, !shareId && !isLoading)`, before the skeleton early return (`if (isLoading)`, `:140`). The gate greps
     `useShareStatus\(contentId`. `isLoading` is `!orderDetails || isStaleData || isRefreshing`
     (`src/screens/OrderDetails/hooks/useOrderPolling.ts:216`, passed at `OrderDetailsScreen.tsx:407`), so it turns true
     during a pull to refresh; `enabled` sits in the focus callback's dependencies, and its falling edge re-reads the
     status. Without it, labels stay stale after a pull to refresh until the next focus.
   - The owner Manage row shows when the existing condition holds, or when the flag is on and
     `canOfferSendTickets(status)` holds. In the second case only, pass `shareOnly` to `ManageOrder`.
   - In recipient mode, apply the rules in the interface above, pass `shareId` to `ManageOrder`, and hide the
     Organiser row: the shared order has no `producerId`, so `Organiser.tsx:33,45` would show a skeleton forever (D8).
   - `Billing` keeps receiving `contentId ?? ''`; it is never rendered when `shareId` is set.
6. **`ManageOrder.tsx`:**
   - Props become `{ onClose; shareOnly?: boolean; shareId?: string }`.
   - With `shareId`: render only the tickets PDF option, and its mode renders `<ExportTickets mode="tickets" shareId={shareId} …>`.
   - With `shareOnly`: render only "Send tickets".
   - Otherwise insert "Send tickets" (icon `SendTicketsIcon`) directly after the tickets PDF option, when the flag is on
     and `canOfferSendTickets(status)`.
   - Mode `SEND_TICKETS` renders `<SendTicketsFlow onClose={onClose} />`. That exact text is what the gate greps.
   - The flag check is written as `isShareTicketsEnabled()` in this file (block 5 greps it).
   - `ManageOrderOption` takes `icon: string` and renders `<MoreIcons name={icon}>` (`ManageOrder.tsx:24-28`); give it
     an optional component icon so the row can render `SendTicketsIcon`.
7. **`SendTicketsFlow.tsx`.** The machine follows the web's `sendTicketsMachine.ts` and `SendTicketsFlow.tsx` (paths in
   §8).
   - **Open:** take `contentId` from `useOrdersStore().contentId`. Show the step 2 skeleton,
     `await refreshShareStatus(contentId)`, then start with
     `getFlowStart(status.isSignedIn, buildShareRows(orderTickets, status))`. With no status at all, show the generic
     error line and nothing else. When the fresh status fails `canOfferSendTickets` (the order became unshareable since
     the row rendered), call `onClose()`: the handoff §3 rule 2 hides Send tickets for any `reason` but `guest`.
   - Every later `refresh()` in steps 7-11 means `refreshShareStatus(contentId)`.
   - **Header:** a title per step (`Send tickets` / `Select tickets` / `Share tickets`), and under it
     `t('Step {current} of {total}', getStepCounter(...))`.
   - **Height:** the flow's container caps itself at `screenHeight * 0.9 - 24` and scrolls its rows in an inner
     `ScrollView`, with the step's button outside it, as `ExportTickets.tsx:35-37,114-115` does. The sheet caps content
     at 90% but enables its own scrolling only above 100% (`MoreInfoSection.tsx:171,186`), so an uncapped select step
     with a few tickets hides Continue.
   - **Guest:** `t('Sign in or create an account to send tickets.')` and `PrimaryButton` `t('Sign in')`, which calls
     `useAuthStore.getState().login()` while the button shows `isLoading` and is disabled. Never `LoaderOverlay` here:
     it is a `react-native-portalize` `Portal` (`LoaderOverlay.tsx:15`), gorhom renders the sheet outside portalize's
     `<Host>` (`App.tsx:87-91`), and the Portal then throws "No portal manager defined"
     (`node_modules/react-native-portalize/lib/Consumer.js:14-15`). `login()` resolves `false` on a cancelled or failed
     sign-in and never throws (`src/api/auth.ts:70-72`); on a falsy result clear the button's loading state, as
     `LoginPromptScreen.tsx:31-33` does. On success, if the component is still mounted:
     `refresh()`, then restart with `getFlowStart(status.isSignedIn, buildShareRows(orderTickets, status))` on the
     refreshed status (the rows and the step 2 skip computed as a guest do not carry over), or `onClose()` unless
     `canShare`. A guest Order Details in a tab built on `AuthenticatedNavigator` remounts on sign-in (D6); that is
     expected, with no continuation.
   - **Steps:** method → select (empty selection) → share with the selected ids; skip select when `skipSelect`, and
     then the selection is `[rows[0].ticket.id]`. confirmCancel keeps the selection and returns to select on "No".
   - The step title and the counter render only on `method`, `select` and `share`; `guest` and `confirmCancel` show
     their own content without them.
8. **`MethodStep.tsx`:**
   - The Share card (title, text, chevron) is pressable.
   - The Transfer card is not pressable, has muted colours and a `t('Coming soon')` pill, and no chevron.
   - No "Recommended" tag.
9. **`SelectStep.tsx` + `SelectTicketRow.tsx`:**
   - `t('Select all')` toggles every available row, and is disabled when none is available.
   - Each row has a checkbox icon (`checkbox-true` / `checkbox-false`, disabled unless available), the image, and the
     `TicketDetails` rows.
   - A pending or accepted row also shows `<ShareLabel>` above the details and a purple `t('Cancel share')` text button
     below them.
   - `PrimaryButton` `t('Continue')` is disabled until at least one row is selected.
10. **`ShareStep.tsx`.**
    - **Intro:** `t('You’re sharing')`, then a bold `t('1 ticket')` or `t('{count} tickets', { count })`, then `.` and
      the matching "It stays… / They stay…" sentence.
    - **Email block:** "Send by email", its text, then a `BottomSheetTextInput` (from `@gorhom/bottom-sheet`) styled like
      `CustomField`, with the `Email` label and a red error line. Beside it, `PrimaryButton fitContent` `t('Share')`.
      Then the "or" divider.
    - **Link block:** "Copy link", its text, then `SecondaryButton outline` `t('Copy link')`.
    - **Share:**
      - run `checkShareEmail` first; an `empty` or `invalid` result shows its field message and sends nothing;
      - else `createEmailShare(contentId, ids, email)`;
      - on success: `onClose()`, then a success toast `text1: t('Tickets shared. We’ve let them know.')` with
        `visibilityTime: 3200`, then `void refreshShareStatus(contentId)` without awaiting it. The busy state stays on
        until the sheet closes, so a second tap cannot send a second email (each send counts against the limits, handoff
        rule 8). Every toast in this flow passes its text through `t()` as
        `StreamingSection.tsx:32` and `ReleaseSeat.tsx:51` do (the repo's convention for toast text), and uses
        `visibilityTime: 3200` (handoff rule 11);
      - on `ShareApiError`: `emailErrorFor(code)` picks the field message (empty, invalid or own) or the generic line
        under the email block.
    - **Copy link:**
      - `createLinkShare(contentId, ids)`, then `Clipboard.setString(url)` (`@react-native-clipboard/clipboard`);
      - then the toast `text1: t('Link copied.')` and `onClose()`, with no refresh;
      - any failure shows the generic line under the button.
    - **Busy state:** disables Share and Copy link. The field error stays until the next submit.
11. **`CancelShareConfirm.tsx`:**
    - It shows title `t('Cancel share')`, the confirm text, and `ButtonPair horizontal` with secondary `t('No')` and
      primary `t('Yes, cancel')`. While busy pass `isLoading`, `isPrimaryDisabled` and `isSecondaryDisabled`:
      `isLoading` alone disables neither button (`ButtonPair.tsx:35-49`).
    - On Yes: `cancelTicketShare(contentId, ticketId)`, then `onClose()`, the toast `text1: t('Share cancelled.')`, and
      `void refreshShareStatus(contentId)`, with the buttons disabled until the sheet closes (as in step 10).
    - A failure shows the generic line inside.
    - It renders inside the same sheet, never as a second modal.
12. **`src/utils/pdfHelpers.ts`:** give `downloadPDF` a fourth optional parameter `headers?: Record<string, string>`.
    When given, it replaces the cookie-bearing header set. Errors it throws for an HTTP answer gain a numeric
    `status` property (today they carry only a message, `:81,154`), so step 13 can detect 403 without parsing text.
    Net growth is 10 lines or fewer; the file is already 500 lines
    (→ knowledge:concerns.md#thirteen-source-files-exceed-the-400-line-limit).
13. **`src/utils/sharedTicketFiles.ts`:** `downloadAndShareSharedTickets(shareId, ticketIds)` and
    `downloadAndSaveSharedTickets(shareId, ticketIds)` call `getShareFileRequest(shareId, 'download', ticketIds)` and
    `downloadPDF(url, filename, 3, headers)`. When the download fails with HTTP 403, they call `forceShareTokenRefresh()`,
    call `getShareFileRequest` again (its `headers` hold the token of the moment they were built), and retry once. They
    then share or save as `downloadAndShareTickets` does. Never pass a contentId; the word `contentId` does not appear in
    this file (block 5's negative grep covers it). The native cookie jar may still add the www cookie (D9).
14. **`ExportTickets.tsx`:** add an optional `shareId` prop. With it, export through step 13's functions and never read
    `contentId` or `travelBaseUrl`. Without it, nothing changes.

## Tests (binding names)
No new test file. The rules this row leans on are pinned in `__tests__/shareRules.test.ts` (S0, already green):
- `skips step 2 for one available ticket and counts steps`
- `maps email errors 32004-32006 to the field and the rest to generic`
- `builds owner labels only for pending and accepted, never on a cancelled ticket`

Run them after your change; they must stay green. The flow UI has no unit test, and Phase 2's device checks cannot
reach it: production has no share API, so the owner's status fails and Send tickets never shows (plan Phase 2, V2).
Before the commit only the code review covers it; the first run of the flow is Phase 3 (P1-P4, P6, P9).

## Done when
- `node_modules/.bin/tsc --noEmit -p tsconfig.json | rg "^src/(screens/OrderDetails/(sendTickets/|ManageOrder|MoreInfoSection|TicketTitle|TicketCarousel|TicketCard|ExportTickets)|components/ItemCard|utils/(sharedTicketFiles|pdfHelpers))"`
  prints at most one line in `TicketCard.tsx` and two in `ExportTickets.tsx`, nothing else (their positions may shift).
- `node_modules/.bin/jest __tests__/shareRules.test.ts` passes.
- `node_modules/.bin/eslint --max-warnings 0 src/components/icons/SendTicketsIcon.tsx src/screens/OrderDetails/sendTickets src/utils/sharedTicketFiles.ts`
  exits 0 (inline styles and nested components warn, and warnings fail here); the eight modified files keep their
  block 3 counts; `node_modules/.bin/prettier --check --end-of-line auto` passes on the new files.

## Constraints and traps
- **Wiring the gate greps** (quote them exactly):
  - `rg -q "<SendTicketsFlow" src/screens/OrderDetails/ManageOrder.tsx`
  - `rg -q "useShareStatus\(contentId" src/screens/OrderDetails/MoreInfoSection.tsx`
  - `SendTicketsIcon` and `shareId=\{shareId\}` in `ManageOrder.tsx`; `shareId=\{shareId\}` in `MoreInfoSection.tsx`;
    `downloadAndShareSharedTickets\(` and `downloadAndSaveSharedTickets\(` in `ExportTickets.tsx`;
    `getShareFileRequest\(` and `forceShareTokenRefresh\(` in `sharedTicketFiles.ts`; `<ShareLabel` and
    `useOwnerLabel\(` in `TicketTitle.tsx`; `isHighlighted=\{` in `TicketCarousel.tsx` and
    `isHighlighted=\{isHighlighted\}` in `TicketCard.tsx` (each an `rg -q` in block 5)
  - `pdfHelpers.ts` at most 510 lines and `TicketCard.tsx` at most 224 (block 5 runs `wc -l`)
- **No navigation hooks inside the sheet (critical).** Gorhom portals the sheet content under
  `BottomSheetModalProvider`, above the navigator (`App.tsx:87-89`). Any `useNavigation`, `useFocusEffect`,
  `useRoute` or `useIsFocused` in `sendTickets/*`, `ManageOrder.tsx` or `ExportTickets.tsx` throws "Couldn't find a
  navigation object" when the flow opens. Check with `rg -n "@react-navigation" src/screens/OrderDetails/sendTickets`,
  which must find only `useShareStatus.ts`.
- **Gorhom:** never present a second `BottomSheetModal` from inside this sheet (D6; release/1.6.0 knowledge
  `concerns/gorhom-nested-modal-switch.md`). A plain `TextInput` in the sheet is covered by the Android keyboard, so use
  `BottomSheetTextInput` (`C:\Users\GeorgeMatikas\Desktop\more-com-app\docs\knowledge\concerns\gorhom-sheet-keyboard-and-footer.md`).
- **Sizes:** no new file over 400 lines; no new function over 50. `TicketTitle` ends under 50 lines. Four functions you
  edit are already over 50 lines: `MoreOptionsSection`
  (`MoreInfoSection.tsx:96-200`, 105), `ExportTickets` (`:25-176`, 152), `ManageOrder` (`:37-88`, 52) and
  `TicketCarousel` (`:14-67`, 54). Put new logic in new hooks or components in your own files, so each of these four
  grows by at most 6 lines; report each one's growth. Written inline in each file's style, the `ManageOrder` change
  is about +10 and the `MoreOptionsSection` change about +12 (its new props signature passes `printWidth` 120 and
  wraps), so extract: a `SendTicketsOption` component in `ManageOrder.tsx`, outside the `ManageOrder` function, that
  renders `SendTicketsIcon` (one line at the call site; block 5 greps `SendTicketsIcon` in that file), and a
  named props type plus a small hook for the Manage row condition in `MoreInfoSection.tsx`.
- **Toasts:** follow `StreamingSection`. The toast config translates `text1` itself (`src/components/toasts/toastConfig.tsx`).
  Success snackbars only; never an error toast in this flow (your answer, D6). `ExportTickets` keeps its existing toasts.
- **Ticket ids:** compare with `String(ticket.id)`; the server sends ints, and the app types `id` as `number`.
- **Hygiene:** never log an email, a link url or a token; no `formatApiErrorParams` with share data.
- **Web source to mirror for behaviour** (read only), under
  `C:\Users\GeorgeMatikas\Desktop\Ticketing.Web-share-ticket\VivaTicketsSite\VivaTicketsWeb\Site\aidive\js\react\src\components\order-details\send-tickets\`:
  - `sendTicketsMachine.ts`
  - `SendTicketsFlow.tsx`
  - `ShareStep.tsx`
  - `SelectStep.tsx`
  - `CancelShareConfirm.tsx`
  - `shareRules.ts`
- **Android POST double send** does not apply: S0's client uses axios directly (D1).

## Report
- Files changed, with line counts, including `TicketCard.tsx` and `pdfHelpers.ts` growth.
- The Done-when output verbatim.
- `red proof not run: no new unit test in this row`.
- Screenshots are not needed. List every Figma deviation you made and why.
- Assumptions, mistakes and their fixes, anything unresolved.
