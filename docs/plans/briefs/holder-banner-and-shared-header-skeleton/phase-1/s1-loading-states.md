# Brief: Subagent 1 — loading states — PLAN-holder-banner-and-shared-header-skeleton

Plan `docs/plans/PLAN-holder-banner-and-shared-header-skeleton.md`, row "Subagent 1 — loading states", agent
`software-engineer`.

## Why
- **Banner:** the "Your tickets are almost ready" banner stays above the ticket skeleton while the owner's Order
  Details refetches (`src/screens/OrderDetails/TicketCarousel.tsx:77-90`: the skeleton branch renders `{banner}` above
  `<CarouselSkeleton />`). The owner decided on 2026-12-03 that it hides then and shows only with the tickets.
- **Shared header skeleton:** while a shared order loads, the order header skeleton is one 176×24 bar
  (`src/screens/OrderDetails/OrderDetails.tsx:116-127`), but the loaded header adds the "Shared by" pill under the
  order number (`OrderTitle`, `:83-98`), so the white box grows by about 28dp and everything below jumps. The owner
  chose a second bar, 154×24, 4dp under the first, on shared orders only.
- **Lint debt:** `OrderDetails.tsx` has 6 ESLint warnings (`react-native/no-inline-styles`, `{ paddingHorizontal: 16
  }` on each return) and is not Prettier-formatted. The owner chose to fix both in this change.

## Files Owned
- `src/screens/OrderDetails/TicketCarousel.tsx`
- `src/screens/OrderDetails/OrderDetails.tsx`

## Files Read-Only
- `__tests__/orderDetailsLoading.test.tsx`: the main agent's contract test (four tests, red before you start). Run it;
  never edit it.
- `src/screens/OrderDetails/SharedOrderContext.tsx`: `useSharedOrder()` returns the provider's value or `null`.
- `src/screens/SharedOrder/SharedOrderScreen.tsx`: wraps `OrderDetails` and `TicketCarousel` in `SharedOrderProvider`
  from the first render.
- `src/screens/OrderDetails/OrderDetailsScreen.tsx`: the owner's screen; passes `isTicketsLoading` to the carousel.
- `node_modules/react-native-skeleton-content-nonexpo/lib/SkeletonContent.js`: a passed `containerStyle` replaces the
  library's centred default, so bars stack from the left; a bar's `marginTop` applies.
- Do not edit: `src/screens/OrderDetails/OrderDetailsScreen.tsx`, `src/screens/SharedOrder/*`,
  `src/screens/OrderDetails/CarouselSkeleton.tsx`, `src/components/WarningBanner.tsx`, any test, any plan.

## What exists today
- `TicketCarousel.tsx`, symbol `TicketCarousel`: the comment `// Not gated on isLoading: the owner's refetch keeps the
  stored tickets, so the banner stays while a save refetches.`, then `const banner = hasHolderPending(tickets) ?
  <HolderBanner /> : null;`, `withHolderSheet`, and `if (isLoading) { return withHolderSheet(<>{banner}<CarouselSkeleton
  /></>); }` (written over six lines). The loaded return renders `{banner}` above the carousel: keep it.
- `OrderDetails.tsx`, symbol `OrderDetails`: `const rowStyle = useSharedOrder() ? [styles.row, styles.rowShared] :
  styles.row;`, then `if (isLoading || !orderDetails) { return (<View style={{ paddingHorizontal: 16 }}>
  <SkeletonContent containerStyle={styles.orderDetailsContainer} isLoading={true} boneColor={Theme.colors.grey[600]}
  layout={[{ key: 'switch', width: 176, height: 24, borderRadius: 4 }]} /></View>); }`, then five more returns, each
  wrapped in `<View style={{ paddingHorizontal: 16 }}>`. `OrderTitle` already calls `useSharedOrder()` itself: mirror
  that, a small component that reads the context. `styles` starts with `orderDetailsContainer`; `row` and `rowShared`
  are adjacent further down.

## Steps
1. `TicketCarousel.tsx`: replace the comment above `const banner` with
   `// Shown with the tickets only: the skeleton below has no banner, so the owner's refetch hides it too.`
   Keep `const banner = hasHolderPending(tickets) ? <HolderBanner /> : null;` byte for byte.
2. `TicketCarousel.tsx`: make the skeleton branch `return withHolderSheet(<CarouselSkeleton />);`, inside the same
   `if (isLoading) { … }`. The sheet provider still wraps the skeleton, so an open holder sheet survives the refetch.
3. `OrderDetails.tsx`: add `wrapper: { paddingHorizontal: 16 },` as the first entry of `StyleSheet.create`.
4. `OrderDetails.tsx`: add, directly above `const OrderDetails = …`:
   ```tsx
   /** The header while the order loads. A shared order adds a bar for its "Shared by" pill, so the box keeps its height. */
   const OrderDetailsSkeleton = () => {
     const shared = useSharedOrder();
     const layout = [
       { key: 'switch', width: 176, height: 24, borderRadius: 4 },
       ...(shared ? [{ key: 'sharedBy', width: 154, height: 24, borderRadius: 4, marginTop: 4 }] : []),
     ];
     return (
       <View style={styles.wrapper}>
         <SkeletonContent
           containerStyle={styles.orderDetailsContainer}
           isLoading={true}
           boneColor={Theme.colors.grey[600]}
           layout={layout}
         />
       </View>
     );
   };
   ```
5. `OrderDetails.tsx`: make the `if (isLoading || !orderDetails)` branch `return <OrderDetailsSkeleton />;`.
6. `OrderDetails.tsx`: replace each remaining `<View style={{ paddingHorizontal: 16 }}>` (five) with
   `<View style={styles.wrapper}>`.
7. `npx prettier --write --end-of-line auto src/screens/OrderDetails/OrderDetails.tsx`. It re-indents the
   pending-payment branch and adds the trailing comma after `alignSelf: 'flex-start'`; nothing else should move.

## Tests (binding names)
`__tests__/orderDetailsLoading.test.tsx` (the main agent's; never rename or edit):
- `hides the holder banner while the ticket carousel shows its skeleton`: red if `{banner}` goes back above
  `<CarouselSkeleton />`.
- `shows the holder banner with the loaded tickets`: red if the banner is dropped from the loaded return.
- `adds a Shared by bar under the order number bar while a shared order loads`: red if the `sharedBy` bar is removed.
- `keeps one bar while an owner's order loads`: red if the bar is added without the `shared ?` condition.
Run each mutation once, record its red line, revert, record the green line.

## Done when
`MSYS_NO_PATHCONV=1 npx jest --ci __tests__/orderDetailsLoading.test.tsx --testPathIgnorePatterns /build/` prints
`Tests:       4 passed, 4 total` (at HEAD it prints `2 failed, 2 passed`).

## Constraints and traps
- The gate runs these lines, the plan's Acceptance blocks 3-4 verbatim, from the repo root; each must exit 0 after
  your edit. They are cheap greps, so you may run them before you report.
  ```sh
  rg -q 'return withHolderSheet\(<CarouselSkeleton />\);' src/screens/OrderDetails/TicketCarousel.tsx
  rg -q '^    return <OrderDetailsSkeleton />;' src/screens/OrderDetails/OrderDetails.tsx
  rg -U -q "const shared = useSharedOrder\(\);\s*const layout = \[\s*\{ key: 'switch', width: 176, height: 24, borderRadius: 4 \},\s*\.\.\.\(shared \? \[\{ key: 'sharedBy', width: 154, height: 24, borderRadius: 4, marginTop: 4 \}\] : \[\]\),\s*\];" src/screens/OrderDetails/OrderDetails.tsx
  rg -U -q '<SharedOrderProvider value=\{sharedValue\}>\s*<OrderDetails isLoading=\{isLoading\} />' src/screens/SharedOrder/SharedOrderScreen.tsx
  rg -q '<TicketCarousel tickets=\{orderTickets \|\| \[\]\} isLoading=\{isTicketsLoading\} onHolderSaved=\{refetchAll\} />' src/screens/OrderDetails/OrderDetailsScreen.tsx
  rc=0; rg -U -q '\{banner\}\s*<CarouselSkeleton />' src/screens/OrderDetails/TicketCarousel.tsx || rc=$?; test "$rc" -eq 1
  rc=0; rg -q 'Not gated on isLoading' src/screens/OrderDetails/TicketCarousel.tsx || rc=$?; test "$rc" -eq 1
  rc=0; rg -q 'style=\{\{ paddingHorizontal: 16 \}\}' src/screens/OrderDetails/OrderDetails.tsx || rc=$?; test "$rc" -eq 1
  rc=0; rg -U -q '@ts-ignore|@ts-expect-error|@ts-nocheck|eslint-disable|/\*\s*eslint\s' src/screens/OrderDetails/TicketCarousel.tsx src/screens/OrderDetails/OrderDetails.tsx __tests__/orderDetailsLoading.test.tsx || rc=$?; test "$rc" -eq 1
  ```
- Sibling plans grep these lines byte for byte; leave them as they are: `const banner = hasHolderPending(tickets) ?
  <HolderBanner /> : null;`; `labelColor={labelBorderColor(getTicketLabel(ticket, shareStatus))}`; `<HolderSheetProvider
  onSaved={onHolderSaved}>`; `const startIndex = …`, `initialIndex={startIndex}`, `useCurrentTicket(tickets[0]?.id)`;
  `<WarningBanner`; `const rowStyle = useSharedOrder() ? [styles.row, styles.rowShared] : styles.row;`; five
  `<View style={rowStyle}>`; `row` directly followed by `rowShared` in `styles`; the "Shared by" `Text`. Add no
  `<View style={styles.row}>`.
- `OrderDetails.tsx` has CRLF line endings in the working tree (`git ls-files --eol`: `w/crlf`); keep them (Prettier's
  `--end-of-line auto` does). Never `git stash` (→ knowledge:concerns/git-autocrlf-stash.md).
- `OrderDetails` (about 98 lines after) and `TicketCarousel` (about 80) stay over the 50-line function cap, as before
  (→ knowledge:concerns/order-details-size.md); do not refactor them.
- No new strings, no other file, no `eslint-disable`. Never stage or commit.

## Report
Files changed; the Done-when output verbatim; a `Red proof` line per test above (red line, then green after the
revert); assumptions; mistakes and how you corrected them; anything unresolved. The main agent runs ESLint, Prettier,
tsc and the suite after you report.
