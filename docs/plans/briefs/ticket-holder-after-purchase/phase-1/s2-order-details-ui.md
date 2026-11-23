# Brief: S2 — Order Details UI, gates, Reservation box — PLAN-ticket-holder-after-purchase
Plan `docs/plans/PLAN-ticket-holder-after-purchase.md`, row S2, agent `software-engineer`.

## Why
After www deploys, a ticket of a flagged play arrives with `holderDetailsMissing: true` and `barcode`/`publicCode`
`""`. Today `TicketCard.tsx:110-155` still renders the barcode slot and a gov.gr block with an empty code. Share,
Billing and the streaming code ignore the state. The Reservation screen drops `ticketPersonAfterPurchase`. You build
every visible piece except the fill-in sheet (S1). Behaviour: the handoff brief §4
(`C:\Users\GeorgeMatikas\Desktop\Ticketing.Web\docs\plans\briefs\ticket-holder-after-purchase\mobile-app-handoff.md`).
Look: Figma, tokens pinned below. Copy: the plan's `## Exact wording`.

## Files Owned
- `src/components/WarningBanner.tsx`
- `src/screens/OrderDetails/holder/HolderLockedBox.tsx`
- `src/screens/OrderDetails/TicketCard.tsx`
- `src/screens/OrderDetails/TicketDetails.tsx`
- `src/screens/OrderDetails/TicketTitle.tsx`
- `src/screens/OrderDetails/TicketCarousel.tsx`
- `src/screens/OrderDetails/hooks/useOrderPolling.ts`
- `src/screens/OrderDetails/ExportTickets.tsx`
- `src/screens/OrderDetails/ManageOrder.tsx`
- `src/screens/OrderDetails/MoreInfoSection.tsx`
- `src/screens/OrderDetails/Billing.tsx`
- `src/screens/OrderDetails/OrderDetailsScreen.tsx`
- `src/screens/Reservation/ReservationForm.tsx`

## Files Read-Only
- Foundation, landed before you start: `src/screens/OrderDetails/helpers/holderPending.ts` (`isHolderPending`,
  `hasHolderPending`), `src/screens/OrderDetails/holder/HolderSheetContext.tsx` (`useHolderSheet()` →
  `{ openHolderSheet(contentId: string, ticketId: number) }`), `OrderTicket.holderDetailsMissing`,
  `ReservationData.ticketPersonAfterPurchase`, `assets/images/holder_lock.svg` and `src/types/svg.d.ts`.
- S1 produces, in the same wave (it may not be on disk when you start):
  `src/screens/OrderDetails/holder/HolderSheetProvider.tsx` with
  `export default function HolderSheetProvider(props: { onSaved: () => void; children: React.ReactNode }):
  React.JSX.Element;`
- Patterns: `src/screens/OrderDetails/IrisWarning.tsx` (banner styles, `Theme.fonts`), `src/theme/index.ts`,
  `src/components/buttons/PrimaryButton.tsx` (`primaryLabel`, `isDisabled`, `onPress`).
- Do not edit: any S1 file (`holder/HolderSheetProvider.tsx`, `TicketHolderSheet.tsx`, `useTicketHolderForm.ts`,
  `holderValidation.ts`, the Reservation utils), the foundation files, the tests, the plan.

## What exists today
- `TicketCard.tsx` (220 lines) has three barcode branches: non-gov `:110-134`, gov `:135-155`, mixed gov `:183-203`.
  The cancelled placeholders are at `:156-182`. `TicketDetails` is rendered at `:107-109`.
- `TicketDetails.tsx:70-77` renders the "Full Name" row only when `nameSurname !== ''`. `ShareTicketCard.tsx:69-76`
  renders it too, so the dash row also shows in the Release seat list, which keeps pending tickets
  (`ReleaseSeat.tsx:33`; out of scope, as on the web).
- `TicketTitle.tsx` (116 lines; the component ends at `:75`) reads `orderTickets` from the store and receives
  `currentTicket` (1-based). Its right slot holds the cancelled badge (`:41-49`) or the gov text (`:50-60`); the gov
  text can move to the second row (`:62-72`).
- `TicketCarousel.tsx` (69 lines) returns `<CarouselSkeleton />` while loading (`:45-47`) and null for no tickets
  (`:49-51`). It renders `TicketTitle` as the carousel header (`:53`).
- `OrderDetailsScreen.tsx` is 421 lines (over the cap already). It mounts the carousel at `:395`; `refetchAll` is at
  `:214-226`.
- `useOrderPolling.ts:229`: `showStreamingBanner`.
- `ExportTickets.tsx:44-47` builds `itemsToDisplay`; `:75` sets `exportAll` (whole-order PDF URL).
- `ManageOrder.tsx:43` computes `hasTickets` from `orderDetails.ticketsCount`; `:54` gates "Share ticket(s)". Its other
  live options are products (`:57`) and Release seat (`:71`); Cancel is commented out (`:64-70`).
- `MoreInfoSection.tsx` (238 lines): `MoreOptionsSection` shows the "Manage your order" row when
  `!isCancelled && !isPending && !inProgress && !hasDelayedTicketDelivery` (`:157-159`) and renders `ManageOrder` in its
  drawer (`:189`). Its hooks run above the `isLoading` return (`:141`).
- `Billing.tsx:66-68`: `hasTicketsReceiptPdf` and `hasDownloadablePdf`; `:227-234`: the "Ticket payment receipt" row.
- `ReservationForm.tsx:41-42`: `<ReservationContactDetails />` then `<ReservationTicketInformation …/>`.
- Figma tokens (file `NygfMfTust1UWs30vX3qgU`):
  - **Banner `9127:21363`:** bg `#fff4e5`, 1 px border `#f5c26b`, radius 8, padding 12 vertical / 16 horizontal, gap
    4. Title `Theme.fonts.fontFamily.semibold`, text regular, both `body2` (16), `darkBlue[500]`. No icon. No Theme
    token matches the two colours, so keep them as named constants in the component.
  - **Header tag `9127:21370`:** bg `orange[100]`, text `orange[900]` 14 regular, padding 2/8, radius 4.
  - **Locked area `I9127:21374;3643:1284`:**
    - a 32×32 lock, then 8 gap, then text `darkBlue[300]` 16 regular centred at width 249; the area is 105 high;
    - 9 gap, then a full-width `PrimaryButton`.
    - The area sits under the same dashed line as the barcode block (`TicketCard.tsx:114-116`).

## Steps
1. **`WarningBanner.tsx`:** `({ title, text }: { title: string; text: string })`, styled from the Figma banner.
2. **`ReservationForm.tsx`:** select `useReservationStore((s) => s.reservationData?.ticketPersonAfterPurchase ??
   false)`. Between `ReservationContactDetails` and `ReservationTicketInformation`, render
   `<WarningBanner title={t('Pay now, add details later')} text={t('Fill in the holder details after checkout and your
   tickets unlock right away!')} />` when it is true. Match the horizontal padding and vertical spacing of the
   neighbouring sections.
3. **`HolderLockedBox.tsx`:** `({ ticket }: { ticket: OrderTicket })`.
   - The dashed line, then the lock: `import HolderLock from '../../../../assets/images/holder_lock.svg'`, rendered
     `<HolderLock width={32} height={32} />`. The transformer keeps the `viewBox` (`removeViewBox: false`,
     `node_modules/react-native-svg-transformer/index.js:41`), so the icon scales to 32.
   - `t('Available once the holder details are filled in.')`.
   - `PrimaryButton primaryLabel={t('Fill in details')} onPress={() => openHolderSheet(ticket.contentId, ticket.id)}`,
     with `containerStyle={{ height: 40 }}`: Figma's button is 40 high, and `PrimaryButton`'s container defaults to 48
     (`src/components/buttons/PrimaryButton.tsx:82`); `containerStyle` is applied after it (`:37`).
4. **`TicketCard.tsx`:** `const isHolderLocked = isHolderPending(ticket);`. Prepend `!isHolderLocked && ` to the
   condition of each of the three barcode branches (block 5 counts that exact text; appending `&& !isHolderLocked`
   does not match it). Render `<HolderLockedBox ticket={ticket} />` when `isHolderLocked`. Leave the cancelled branches
   as they are.
5. **`TicketDetails.tsx`:** when `isHolderPending(ticket)`, render the Full Name row with the value `-` (label
   `t('Full Name')`), even if `nameSurname` is empty.
6. **`TicketTitle.tsx`:** `const showHolderTag = isHolderPending(tickets[currentTicket - 1]);`. When true, the right slot
   of the first row shows the tag `t('Holder details needed')`, and any cancelled badge or gov text moves to the second
   row. Both can move at once: the badge counts the whole order's cancelled tickets (`cancelledTicketsCount`, `:15`,
   `:27`), not the visible one. Row 2 is then one `simpleRow` with `marginTop: 2` (as `:62-72`) and `flexWrap: 'wrap'`,
   holding, left to right and each only when shown, the cancelled badge, a `<Spacer spacing={4} horizontal />` when
   both show, and the gov text; a long Greek label wraps instead of overflowing. Without the tag, rows 1 and 2 stay as
   they are today.
7. **`TicketCarousel.tsx`:** add the prop `onHolderSaved: () => void`.
   - Wrap every return (skeleton, null and carousel) in `<HolderSheetProvider onSaved={onHolderSaved}>`, so the open
     sheet survives the refetch skeleton.
   - When `hasHolderPending(tickets)`, render
     `<WarningBanner title={t('Your tickets are almost ready')} text={t('Fill in the holder details and your tickets
     will be ready right away.')} />` above the skeleton and above the carousel, with `paddingHorizontal: 16` and the
     same bottom spacing as the other Order Details banners. Do not gate it on `isLoading`: a refetch keeps the stored
     tickets until it succeeds (`OrderDetailsScreen.tsx:142-150`; `refetchAll` clears nothing), so the banner stays put
     while a save refetches instead of blinking. The first load starts from `[]` (`clearOrderDetails()`, `:239`), so it
     shows no banner.
8. **`OrderDetailsScreen.tsx`:** change only `:395` to `<TicketCarousel tickets={orderTickets || []}
   isLoading={isTicketsLoading} onHolderSaved={refetchAll} />` (one line; the file stays at 421).
9. **`useOrderPolling.ts`:** append `&& !hasHolderPending(orderTickets)` to `showStreamingBanner`.
10. **`ExportTickets.tsx`:** in tickets mode, `itemsToDisplay` also excludes `isHolderPending` tickets.
    `exportAll = selectedTickets.length === itemsToDisplay.length && (mode !== 'tickets' || !hasHolderPending(tickets))`,
    so a pending order never requests the whole-order ticket PDF. The mode guard matters: `exportAll` also feeds the
    products functions (`:75-86`), and products keep their whole-order PDF.
11. **`ManageOrder.tsx`:** add and export `useManageOrderOptions(): { showShareTickets: boolean; showShareProducts:
    boolean; showReleaseSeat: boolean }`, and render the three options from it. It holds today's conditions unchanged
    (`isCompleted && !hasDelayedTicketDelivery && hasTickets`, `hasProducts`, `isReleaseSeatAllowed`), with
    `showShareTickets` also requiring `hasReadyTicket`, a boolean store selector: `useOrdersStore((s) =>
    !hasHolderPending(s.orderTickets) || s.orderTickets.some((ticket) => !isHolderPending(ticket) && ticket.status !==
    ORDER_STATUS.CANCELLED))`. `ManageOrder` has no `orderTickets` variable (it reads tickets only inside a selector,
    `:49-50`), and `t` is already `useT()` (`:38`), so do not name the parameter `t`. The `!hasHolderPending` arm keeps
    today's behaviour on every order with no pending ticket, including while `orderTickets` is still `[]` (the drawer is
    reachable once `orderDetails` loads, `useOrderPolling.ts:216`). The titles (`ticketsTitle`, `productsTitle`) stay
    in the component. The tickets title counts what Share lists: add `const shareableTicketsCount = useOrdersStore((s)
    => (hasHolderPending(s.orderTickets) ? s.orderTickets.filter((ticket) => !isHolderPending(ticket) && ticket.status
    !== ORDER_STATUS.CANCELLED).length : null));` and test `(shareableTicketsCount ?? ticketsCount) > 1` in
    `ticketsTitle` (`:47`). A pending order of two tickets with one ready then reads "Share ticket", here and as the
    `ExportTickets` title (`:80`); an order with no pending ticket keeps `ticketsCount`, as today.
12. **`Billing.tsx`:** `const holderPending = useOrdersStore((s) => hasHolderPending(s.orderTickets));`. Hide the ticket
    receipt while it is true: `hasDownloadablePdf = (hasTicketsReceiptPdf && !holderPending) || hasServiceFeeReceiptPdf`,
    and the row renders only when `orderPayment?.ticketsReceiptUrl && !holderPending` (`:227`). Do not route it
    through `isPDFAvailable`: `DownloadPDF` shows a spinner and a greyed row when that is false (`:40-46`). www already
    sends no receipt URL while a ticket is pending (Ticketing.Web `OrderService.vb:616-634`); this gate is defence in
    depth.
13. **`MoreInfoSection.tsx`:** in `MoreOptionsSection`, next to its other hooks (above the `isLoading` return), add
    `const { showShareTickets, showShareProducts, showReleaseSeat } = useManageOrderOptions();` and
    `const holderPending = useOrdersStore((s) => hasHolderPending(s.orderTickets));`. Append
    `&& (!holderPending || showShareTickets || showShareProducts || showReleaseSeat)` to the "Manage your order" row's
    condition (`:157`). The row then hides only when a ticket is pending and the drawer would be empty, as the web's
    `nothingToPrint` does (Ticketing.Web `order-details/ManageYourOrder.jsx:113-115`); every other order keeps today's
    row (A4).

## Tests (binding names)
None of your own: this row is UI and gates, and jest cannot render these screens (native modules). Block 4 of the
plan's Acceptance grades your wiring. Run these lines verbatim:
```sh
rg -q "<WarningBanner" src/screens/Reservation/ReservationForm.tsx
rg -q "ticketPersonAfterPurchase" src/screens/Reservation/ReservationForm.tsx
rg -q "<WarningBanner" src/screens/OrderDetails/TicketCarousel.tsx
rg -q "openHolderSheet\(ticket\.contentId, ticket\.id\)" src/screens/OrderDetails/holder/HolderLockedBox.tsx
rg -q "<HolderLockedBox" src/screens/OrderDetails/TicketCard.tsx
rg -q "<HolderSheetProvider onSaved=\{onHolderSaved\}" src/screens/OrderDetails/TicketCarousel.tsx
rg -q "onHolderSaved=\{refetchAll\}" src/screens/OrderDetails/OrderDetailsScreen.tsx
rg -q "hasHolderPending\(" src/screens/OrderDetails/ExportTickets.tsx
rg -q "hasHolderPending\(" src/screens/OrderDetails/Billing.tsx
rg -q "hasHolderPending\(" src/screens/OrderDetails/hooks/useOrderPolling.ts
[ "$(rg -c '!isHolderLocked &&' src/screens/OrderDetails/TicketCard.tsx)" -ge 3 ]
rg -q "isHolderLocked = isHolderPending\(ticket\)" src/screens/OrderDetails/TicketCard.tsx
rg -q "isHolderPending\(" src/screens/OrderDetails/TicketDetails.tsx
rg -q "isHolderPending\(" src/screens/OrderDetails/TicketTitle.tsx
rg -q "isHolderPending\(" src/screens/OrderDetails/ManageOrder.tsx
rg -U -q '<ReservationContactDetails />[\s\S]*<WarningBanner[\s\S]*<ReservationTicketInformation' src/screens/Reservation/ReservationForm.tsx
rg -q "useManageOrderOptions\(" src/screens/OrderDetails/MoreInfoSection.tsx
rg -q "hasHolderPending\(" src/screens/OrderDetails/MoreInfoSection.tsx
rg -q "shareableTicketsCount \?\? ticketsCount" src/screens/OrderDetails/ManageOrder.tsx
```
The last nine are the plan's block 5 lines for your files; block 5 also checks your seven new strings verbatim.

## Done when
This prints no error for `WarningBanner.tsx` and `HolderLockedBox.tsx`, no warning in those two, and no more errors
than the baseline in the others (`OrderDetailsScreen` 7; `useOrderPolling`, `ManageOrder`, `Billing` 1 each; the
rest 0):
`node_modules/.bin/eslint src/components/WarningBanner.tsx src/screens/OrderDetails/holder/HolderLockedBox.tsx
src/screens/OrderDetails/TicketCard.tsx src/screens/OrderDetails/TicketDetails.tsx
src/screens/OrderDetails/TicketTitle.tsx src/screens/OrderDetails/TicketCarousel.tsx
src/screens/OrderDetails/hooks/useOrderPolling.ts src/screens/OrderDetails/ExportTickets.tsx
src/screens/OrderDetails/ManageOrder.tsx src/screens/OrderDetails/MoreInfoSection.tsx src/screens/OrderDetails/Billing.tsx
src/screens/OrderDetails/OrderDetailsScreen.tsx src/screens/Reservation/ReservationForm.tsx`
Then run the nineteen lines above; each exits 0. Last, your two new files must type-check (S1's provider may still be
missing, so `TicketCarousel.tsx` can show a TS2307 until S1 lands; the main agent's block 2 grades the rest):
```sh
T=$(mktemp "${TMPDIR:-/tmp}/s2-tsc.XXXXXX") && [ -n "$T" ] || exit 1
rc=0; node_modules/.bin/tsc --noEmit -p tsconfig.json > "$T" || rc=$?; test "$rc" -le 2
rc=0; rg -q '^src/(components/WarningBanner|screens/OrderDetails/holder/HolderLockedBox)' "$T" || rc=$?; test "$rc" -eq 1
```

## Constraints and traps
- Pending means `isHolderPending(ticket)` only. Never infer it from an empty barcode, a status or the play.
- `OrderDetailsScreen.tsx` must not grow (421 lines; 400 cap, pre-existing). Every other file stays under 400.
- `HolderSheetProvider` may not exist until S1 lands. Write the import exactly as pinned, and do not create the file.
- No `TODO`, stubs, new dependencies, or `console.log`.
- Format with `node_modules/.bin/prettier --write --end-of-line auto` your two new files and `TicketCarousel.tsx`,
  `ExportTickets.tsx`, `Billing.tsx` and `OrderDetailsScreen.tsx` only: the plan's block 6 checks them. Your other
  touched files already drift at `4dd29485`, and formatting them whole would rewrite unrelated lines.
- The SVG transformer has never been exercised in this repo (`metro.config.js:24-28`). Do not replace the asset with a
  hand-drawn path; if it fails, report it.
- Products keep their own barcodes; do not touch `ProductCard`/`ProductCarousel`.

## Report
Files changed; the Done-when output verbatim; `Red proof: not run — UI and gates have no unit tests here; the wiring
lines prove they are wired, and the review and device checks grade behaviour`; assumptions; mistakes and their fixes; anything unresolved.
