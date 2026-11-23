# Brief: S2 — recipient view, order list, wallet — PLAN-share-tickets

Plan `docs/plans/PLAN-share-tickets.md`, row S2, agent `software-engineer`. Design ids refer to
`docs/plans/DESIGN-share-tickets.md`.

## Why
A recipient who accepts a share has no way to see the tickets in the app:
- `getOrders` sends no `includeShared` (`src/api/orders.ts:48-53`);
- a `/shared-tickets/<shareId>` row would fall into the contentId regex and a dead `'OrderDetails'` route
  (`src/screens/Orders/OrderHistoryCard.tsx:99-109`);
- every wallet function takes the owner's contentId (`src/utils/walletPasses.ts:36,111,143`).

This row adds:
- the recipient view, keyed only by `shareId` (D8);
- its wallet buttons (D10);
- the order-list rows (D11).

## Files Owned
- `src/screens/SharedOrder/SharedOrderScreen.tsx`
- `src/screens/SharedOrder/SharedOrderNotice.tsx`
- `src/screens/OrderDetails/OrderDetails.tsx`
- `src/screens/OrderDetails/OrderDetailsHeader.tsx`
- `src/screens/OrderDetails/WalletButtons.tsx`
- `src/utils/walletPasses.ts`
- `src/types/orders.ts`
- `src/mappings/getOrderHistory.ts`
- `src/api/orders.ts`
- `src/screens/Orders/OrderHistoryCard.tsx`
- `src/screens/Orders/OrderHeader.tsx`
- `src/navigation/OrdersStack.tsx`
- `src/screens/OrderDetails/hooks/useOrderPolling.ts`
- `src/screens/OrderDetails/OrderDetailsScreen.tsx` (the write-time guard of step 6 only, 6 lines at most)

## Files Read-Only
- S0's files (pinned in `s0-foundation.md`, block "Interfaces you produce, verbatim"):
  - `src/api/ticketShares.ts`: `getSharedOrder`, `getSharedTickets`, `getSharedGoogleWalletUrl`,
    `getShareFileRequest`, `forceShareTokenRefresh`, `ShareApiError`;
  - `src/helpers/ticketShareRules.ts`: `getSharedShareId`;
  - `src/helpers/shareTicketsFlag.ts`: `isShareTicketsEnabled`;
  - `src/screens/OrderDetails/SharedOrderContext.tsx`: `SharedOrderProvider`, `useSharedOrder`;
  - `src/constants/routes.ts`: `SHARE_ROUTES`.
- S1's `MoreInfoSection` props `{ isLoading: boolean; contentId?: string; shareId?: string }`. In recipient mode it hides
  Billing and shows the one-entry Manage row itself, so you only pass `shareId`.
- `__tests__/orderHistoryShared.test.ts`: the contract you turn green.
- Patterns to mirror:
  - `OrderDetailsScreen.tsx:234-241,277-284,378-412` (mount, focus refetch, `beforeRemove`, layout);
  - `src/store/useOrdersStore.ts` (`setOrderDetails`, `setOrderTickets`, `clearOrderDetails` at `:80,127-129`; read the
    exact setter names there);
  - `src/components/errorHandling/ErrorScreen.tsx` (error layout);
  - `StreamingSection.tsx:29-32` (toast).
- Do not edit:
  - `MoreInfoSection.tsx`, `TicketCarousel.tsx`, `TicketCard.tsx`, `ExportTickets.tsx`, `ManageOrder.tsx` (S1);
  - `OrderHistory.tsx` (424 lines);
  - every S0 file.

## What exists today
- **`getOrders`:** calls `httpClient.get` with `params` (`src/api/orders.ts:44-53`).
- **Mapping:** `mapEntertainmentOrders` keys each row by `order.orderId` and maps `orderDetailsPath` to
  `orderHistoryPath` (`src/mappings/getOrderHistory.ts:81-135`, the key at `:110`). The DTO and the domain type are
  `src/types/orders.ts:45-59` and `:8-20`.
- **`OrderHistoryCard.onPressHandler`:** `:96-114`. **`OrderHeader`:** renders `t('Order No:') {id}` (`:41-44`), then
  either the counts or the status, and a second row for PE (`:51-56`).
- **Order Details card:** `OrderDetails.tsx` renders `` `${t('Order No:')} ${orderNo}` `` in five branches
  (`:115,134,151,167,181`).
- **`OrderDetailsHeader`:** always renders the right icon `rightIcon ?? 'export'`, even with no `rightIconOnPress`
  (`:86-89`).
- **`WalletButtons`:**
  - props `{ contentId, ticketId, status, govStatus, isGov?, govTicketType?, govCode? }`;
  - Apple on iOS; Samsung (when `useIsSamsungDevice()`) plus Google on Android;
  - it returns null unless the status is completed or `isGov`.
- **`addToAppleWallet(t, contentId, ticketId)`** (`walletPasses.ts:36-102`): downloads with
  `RNFS.downloadFile({ fromUrl, toFile, headers })`, then `RNWalletManager.addPassFromUrl`, with `Linking.openURL`
  fallbacks.
- **`addToGooglePay(contentId, ticketId)`** (`:111-134`): opens a URL through `RNWalletManager.addPassFromUrl(url)`, or
  `Linking.openURL(url)` as the fallback.
- **OrdersStack:** registers `ORDER_DETAILS` at `src/navigation/OrdersStack.tsx:61-68`.

## Steps
1. **`src/types/orders.ts`:**
   - `EntertainmentOrderDTO` gains `isShared?: boolean; sharedBy?: string`.
   - `EntertainmentOrder` gains `isShared: boolean; sharedBy: string`.
   - Grep every literal that builds an `EntertainmentOrder` (`rg -n "EntertainmentOrder" src __tests__`) and add the
     two fields where one exists.
2. **`src/mappings/getOrderHistory.ts`:**
   - Map `isShared: order.isShared === true` and `sharedBy: order.sharedBy ?? ''`.
   - Key the row `shared:<shareId>` when `isShared` and `getSharedShareId(order.orderDetailsPath)` returns an id, else
     `order.orderId` as today. `id` stays `order.orderId` (D11).
3. **`src/api/orders.ts`:** add `includeShared: true` to `params` when `isShareTicketsEnabled()`.
4. **`OrderHeader.tsx`:** add an optional `sharedBy?: string`, and type the whole props parameter: its seven
   destructured props are untyped today (`OrderHeader.tsx:14`, the file's 7 tsc errors), so an untyped eighth adds an
   error and a typed one needs the parameter typed. When `sharedBy` is defined, render a pill below the Order No
   row: `oceanBlue[500]` background, dark text `t('Shared by {name}', { name: sharedBy })`. This follows Figma's
   "1 Label" and "Multiple Labels" frames; the status badge, when present, sits before it.
5. **`OrderHistoryCard.tsx`:**
   - In the ENTERTAINMENT branch, first compute `const shareId = order.isShared ? getSharedShareId(order.orderHistoryPath) : null;`.
     When it is set, navigate to `SHARE_ROUTES.SHARED_ORDER` with `{ shareId }` and return.
   - Pass `sharedBy` to `OrderHeader` only for shared rows.
   - Pass `id={order.isShared ? order.id : orderId}` to `OrderHeader`. `orderId` is the list key
     (`OrderHistory.tsx:253`), which is `shared:<shareId>` for a shared row, and the card prints it (`:118`; D11).
   - Check where `OrderHistoryCard` is rendered (`rg -n "<OrderHistoryCard" src`). If any host is not in OrdersStack,
     navigate with `navigate(TAB_ROUTES.ORDERS_STACK, { screen: SHARE_ROUTES.SHARED_ORDER, params: { shareId } })`
     there.
   - Type the hook as `useNavigation<NativeStackNavigationProp<any>>()`, as `TicketCard.tsx:44` does. Untyped, every
     `navigate()` in this file is already a tsc error (`OrderHistoryCard.tsx(105,29)` TS2345, `(109,29)` TS2769), and
     a new call would raise the file above its baseline of 4.
6. **`useOrderPolling.ts`:** inside the interval callback (`:149-157`), return early when
   `useOrdersStore.getState().contentId !== contentId`. A blurred owner screen then stops writing the global store
   while the recipient view owns it (D8). Do the same before the stop-polling refetch. Write the condition with that
   exact text at both sites: block 5 counts at least two. The file does not import `useOrdersStore` today
   (`useOrderPolling.ts:1-3`), so add that one import line. Nothing else in the file changes; it carries 1 eslint error
   today (`react-hooks/exhaustive-deps`, `:184`), which must not grow.
   - **Write-time guard, `OrderDetailsScreen.tsx`** (owner, 2026-11-23; D8). A tick that fired before the recipient view
     cleared the store still has its answer in flight. Make this the first line of the `onSuccess` body of
     `orderTicketsMutation` (`OrderDetailsScreen.tsx:144`), of `orderStatusMutation` (`:160`) and of
     `orderDetailsMutation` (`:111`), with this exact text (block 5 matches it right after each `onSuccess: (data) => {`).
     The details site matters because the stop-polling refetch (`useOrderPolling.ts:167-171`) runs the details call, and
     its `onSuccess` re-sets `contentId` (`:114`) and would overwrite the recipient's order:
     `if (useOrdersStore.getState().contentId !== contentId && !navigation.isFocused()) return;`
     The empty-tickets retry (`:248-253`) and the tickets branch that re-runs the details call (`:145-148`) both pass
     through the tickets `onSuccess`, so the guard covers them. Keep `&& !navigation.isFocused()`: the screen clears the
     store on mount (`:239`) and sets `contentId` only in the details `onSuccess` (`:114`), so on the owner's own
     first load a tickets or status answer that beats the details answer sees `undefined`; dropping it would leave the
     owner without tickets or status until the next poll. `useOrdersStore` is already imported (`:31`) and
     `navigation` is the component's prop (`:65`). Nothing else in this file changes: it grows by 6 lines at most
     (block 5 caps it at 427), keeps its 3 tsc errors and 7 eslint errors, and you report its growth.
7. **`OrdersStack.tsx`:** register
   `<Stack.Screen name={SHARE_ROUTES.SHARED_ORDER} component={SharedOrderScreen} options={{ animation: 'none', headerShown: false }} />`
   next to `ORDER_DETAILS`.
8. **`walletPasses.ts`:** add two helpers.
   - `addSharedPassToAppleWallet(t, shareId: string, ticketId: string)` follows `addToAppleWallet` (`:36-102`, 67
     lines), with these differences:
     - first extract the shared download → add-pass → cleanup tail of `addToAppleWallet` into one helper both call, so
       no function passes 50 lines and nothing is duplicated;
     - `{ url, headers } = await getShareFileRequest(shareId, 'apple', [ticketId])`;
     - a `statusCode` 403 leads to `forceShareTokenRefresh()`, a second `getShareFileRequest` (the first `headers` hold
       the old token), and one retry;
     - the `Linking.openURL` fallbacks are removed, because a bearer-only URL cannot open in a browser. On failure show
       `Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR])` (as `orderDetailsHelpers.ts:49` does): there is no
       error alert today, the owner helper only throws (`:100`) into a handler with no `catch`;
     - `hasPassInWallet` takes a number (`:185`): call `hasPassInWallet(Number(ticketId))`.
   - `addSharedPassToGooglePay(shareId: string, ticketId: string)`: `const url = await getSharedGoogleWalletUrl(shareId, ticketId)`,
     then the same open path as `addToGooglePay` (`addPassFromUrl`, `Linking.openURL` fallback; the url is a public
     `pay.google.com` link). It catches every failure (a 403 32001 after the owner cancels, a network error) and shows
     the same `Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR])` as the Apple helper: `WalletButtons`'
     `handleGooglePay` is `try`/`finally` with no `catch` (`WalletButtons.tsx:62-70`), so a thrown error is an unhandled
     rejection with no message.
   - Neither helper takes a contentId.
9. **`WalletButtons.tsx`:** read `const shared = useSharedOrder();` with the other hooks at the top, before the early
   `return null` (`WalletButtons.tsx:47-50`): `react-hooks/rules-of-hooks` is an error, and the file's block 3 count is 0.
   - When `shared` is set: on iOS the Apple button calls `addSharedPassToAppleWallet(t, shared.shareId, String(ticketId))`.
     On Android, render only the Google button, which calls `addSharedPassToGooglePay(shared.shareId, String(ticketId))`;
     no Samsung button, even on Samsung devices (D10).
   - Never read `contentId` in shared mode. Owner mode is unchanged.
10. **`OrderDetailsHeader.tsx`:** render the right icon only when `rightIconOnPress` is given; otherwise render an
   empty `View` of the icon's size (26), because the row is `justifyContent: 'space-between'` (`:97`) and the title
   would move flush right (the loading branch keeps a placeholder `View` for the same reason, `:67`). First check every
   `<OrderDetailsHeader` caller. If any relies on an icon without a handler, report it and leave that path unchanged.
11. **`OrderDetails.tsx`:**
    - Replace the five `Order No` title texts with one local component that renders the title and, when
      `useSharedOrder()` is set, the "Shared by" pill under it (Figma "Accepted" frame).
    - Share the pill style with `OrderHeader` by copying it; no shared component is required.
    - Net file growth: 25 lines or fewer.
12. **`SharedOrderScreen.tsx`.** Route params `{ shareId: string; justAccepted?: boolean }`, typed locally with
    `RouteProp`.
    - **Keyed on `shareId`:** the mount effect depends on `shareId`, as `OrderDetailsScreen.tsx:234-241` depends on
      `contentId`, because React Navigation reuses an open screen when it is navigated to with new params.
    - **Tab bar:** hide it yourself. `MainNavigator`'s `tabBarVisibility` (`MainNavigator.tsx:199-216`) is not enough:
      the owner screen's unmount cleanup calls `navigation.getParent()?.setOptions({ tabBarStyle: [visible…] })`
      (`OrderDetailsScreen.tsx:255-274`), and options set through `setOptions` override `screenOptions` until the tab
      route unmounts. So after the user has opened and left any owned order, every later OrdersStack screen, this one
      included, shows the bar. On mount, call `navigation.getParent()?.setOptions({ tabBarStyle: { display: 'none' } })`
      as `:258` does. In the `beforeRemove` listener (step 12, Lifecycle), restore the visible style of `:260-271` only
      when the route below this one in `navigation.getState().routes` is `ORDERS_ROUTES.ORDERS`; when an owner Order
      Details sits below, leave the bar hidden, because that screen hid it and is about to show again. If the device
      shows the tab bar over this screen, or none over the Orders list after Back, stop and report.
    - **Mount:** `load()`. `load` first calls `clearOrderDetails()` (every load does: mount, focus, pull to refresh,
      Try again; an owner fetch re-sets `contentId` at `OrderDetailsScreen.tsx:114`, and the clear unsets it, which
      keeps step 6's guard armed). It then runs
      `Promise.all([getSharedOrder(shareId), getSharedTickets(shareId)])`, writes `orderDetails` and the tickets into
      the store, and keeps `sharedBy` in local state. Never call `setContentId`.
    - **Event properties:** after the order loads, `load` also runs
      `getEventProperties(orderDetails.eventId).then(mapEventProperties)` (`src/api/orderDetails.ts:228`) and calls
      `setEventProperties`, as `OrderDetailsScreen.tsx:126-128,200-204` does. The Useful information sheet renders only
      the store's `eventProperties` (`UsefulInformation.tsx:75`); its own `onSuccess` never runs on react-query 5.90
      (`:65-67`), so without this it shows a skeleton forever. A failure here leaves the rest of the view as loaded.
    - **Stale results:** keep a request counter in a ref and a "removed" flag set in `beforeRemove`. A load writes the
      store only while it is still the latest request for the current `shareId` and the screen is not removed; else a
      late answer lands in an owner screen opened after Back, or under a newer `shareId`.
    - **Lifecycle:** reload on `focus` (skip the first), clear on `beforeRemove`, and reload on pull to refresh.
    - **After accept:** after the first successful load with `justAccepted`, show the success toast
      `text1: t('Tickets accepted.')` with `visibilityTime: 3200` once, then `navigation.setParams({ justAccepted: false })`.
      `load` must not read `justAccepted`: it depends only on `shareId` and the stable store setters. Show the toast from
      a separate effect on a "loaded" flag and `justAccepted`. Otherwise `setParams` changes `load`'s identity, and the
      mount effect (which must list `load`: `react-hooks/exhaustive-deps` is an error) runs a second clear and load.
    - **Typing:** read params with the hook form `useRoute<RouteProp<…>>()`, as `LinkOrderScreen.tsx:46` does, and
      type `useNavigation`; untyped component props are TS7031 in a new file.
    - **Layout:** mirror `OrderDetailsScreen.tsx:378-412`.
      - `OrderDetailsHeader` with `title={orderDetails?.eventName}` and no right icon.
      - Inside `<SharedOrderProvider value={{ shareId, sharedBy }}>`: `OrderDetails`, `DelayedTicketDeliveryWarning`
        (its `isLoading` prop is required, `DelayedTicketDeliveryWarning.tsx:12`), `TicketCarousel`, `CalendarButton`,
        and `<MoreInfoSection isLoading={…} shareId={shareId} />`.
      - Every `isLoading` here is local state, true until this screen's own load has written the store; never
        `!orderDetails`. The first render reads whatever the store held before the mount effect cleared it (an owner
        order opened earlier, in this tab or another), and the owner's `isStaleData` guard needs a `contentId` this
        screen never names. Render `CalendarButton` only once loaded: it has no loading state, and the owner gates it
        (`showCalendarButton`, `useOrderPolling.ts:54`). Block 5 greps `<SharedOrderProvider` and
        `<MoreInfoSection[^>]*shareId=\{shareId\}` across lines, so keep `>` out of the other props.
      - Nothing else: no polling, payment, products, status, streaming, Billing, or Mastercard.
    - **Errors:**
      - a `ShareApiError` with `code === 32001` shows `<SharedOrderNotice kind="inactive" />`;
      - any other failure shows `<SharedOrderNotice kind="error" onRetry={load} />`.
13. **`SharedOrderNotice.tsx`:**
    - `inactive`: `t('This link is no longer active')`, the inactive text, and `PrimaryButton` `t('Go to my orders')`,
      which calls `navigation.navigate(ORDERS_ROUTES.ORDERS)` (`src/constants/routes.ts:23-24`) on a typed
      `useNavigation`. OrdersStack may hold only this screen when the accept screen opened it, so do not use
      `popToTop()`.
    - `error`: `t('Something went wrong. Please try again.')` with `t('Try again')`.
    - Reuse `ErrorScreen` where its props allow these labels; otherwise compose `PrimaryButton`.

## Tests (binding names)
`__tests__/orderHistoryShared.test.ts`, written red by the main agent; turn it green and never rename it:
- `marks shared rows and keeps sharedBy verbatim`
- `treats a missing isShared as false`
- `keeps an owned and a shared row with the same orderId`

Red proof: key shared rows by `orderId`, and the third test turns red; restore it and it turns green.

## Done when
Three checks:
- `node_modules/.bin/jest __tests__/orderHistoryShared.test.ts` exits 0 with `Tests: 3 passed, 3 total`.
- `node_modules/.bin/tsc --noEmit -p tsconfig.json | rg -c "^src/(screens/SharedOrder/|screens/OrderDetails/(OrderDetails|OrderDetailsHeader|OrderDetailsScreen|WalletButtons)\.tsx|utils/walletPasses|types/orders|mappings/getOrderHistory|api/orders|screens/Orders/(OrderHistoryCard|OrderHeader)|navigation/OrdersStack)"`
  prints at most 28, the baseline: 12 + 4 + 7 + 1 + 1 + 3, with no file above its own block 2 number and no line in
  `src/screens/SharedOrder/`. Typing `OrderHeader` (step 4) and `useNavigation` (step 5) lowers it. While S1's
  `MoreInfoSection` props change has not landed, one extra line may appear: `SharedOrderScreen.tsx` rejecting the
  `shareId` prop on `MoreInfoSection`. Leave that line alone: no cast, no `@ts-expect-error`, no edit to S1's file.
  The main agent re-runs the count after Step 4.
- `node_modules/.bin/eslint --max-warnings 0 src/screens/SharedOrder` exits 0, the modified files keep their block 3
  counts, and `node_modules/.bin/prettier --check --end-of-line auto "src/screens/SharedOrder/**/*.{ts,tsx}"` passes.
  `react-hooks/exhaustive-deps` is an error and `react-native/no-inline-styles` a warning
  (`node_modules/@react-native/eslint-config/index.js:302,307`), so do not copy `OrderDetailsScreen`'s
  `[contentId]`-only effect deps or its inline styles.

## Constraints and traps
- **The gate greps, quoted exactly:**
  - `rg -q "name=\{SHARE_ROUTES\.SHARED_ORDER\}" src/navigation/OrdersStack.tsx`
  - `rg -q "includeShared" src/api/orders.ts`
  - `rg -q "isShareTicketsEnabled\(\)" src/api/orders.ts`
  - `rg -q "getSharedShareId\(" src/screens/Orders/OrderHistoryCard.tsx`
  - `rg -q "order\.isShared \? order\.id" src/screens/Orders/OrderHistoryCard.tsx`
  - the negative `rg -q "formatApiErrorParams" src/screens/SharedOrder src/utils/walletPasses.ts`, which must find
    nothing.
  - `rg -q "addSharedPassToGooglePay\(" src/screens/OrderDetails/WalletButtons.tsx`
  - `rg -q "getSharedTickets\(" src/screens/SharedOrder/SharedOrderScreen.tsx`
  - the negative `rg -q -i "contentid" src/screens/SharedOrder`, which must find nothing (it also matches
    `setContentId`).
  - `rg -q "<SharedOrderProvider" src/screens/SharedOrder/SharedOrderScreen.tsx`
  - `rg -U -q "<MoreInfoSection[^>]*shareId=\{shareId\}" src/screens/SharedOrder/SharedOrderScreen.tsx`
  - `rg -q "addSharedPassToAppleWallet\(" src/screens/OrderDetails/WalletButtons.tsx`
  - `rg -q "useSharedOrder\(" src/screens/OrderDetails/OrderDetails.tsx`
  - `getShareFileRequest\(` and `forceShareTokenRefresh\(` in `src/utils/walletPasses.ts`, and `<SharedOrderNotice`
    in `SharedOrderScreen.tsx` (each an `rg -q` in block 5)
  - at least two matches of `useOrdersStore\.getState\(\)\.contentId !== contentId` in `useOrderPolling.ts`.
  - in `OrderDetailsScreen.tsx`, three `rg -U -q` lines: `getOrderTickets\(contentId\)\.then\(mapOrderTickets\),`,
    `getOrderStatus\(contentId\)\.then\(mapOrderStatus\),` and `getOrderDetails\(contentId\)\.then\(mapOrderDetails\),`,
    each followed by `\s*onSuccess: \(data\) => \{\s*` and the guard text of step 6; and `wc -l` of that file at most
    427.
- **The word `contentId` must not appear anywhere under `src/screens/SharedOrder/`,** comments and prop names included
  (D14, handoff rule 17).
- **The shared store** is the same global one the owner screen uses (D8). Always clear on mount and on `beforeRemove`,
  and always reload on focus.
- **Ticket ids:** use `String(ticketId)` in share routes; the server sends string ids, and the app types `id` as
  `number`.
- **Sizes:** no new file over 400 lines and no new function over 50. `getOrderHistory.ts` (179) and `walletPasses.ts`
  (201) stay under 400. `OrderHistory.tsx` is not touched. `OrderDetailsScreen.tsx` (421 lines) gets the three guard lines
  of step 6 and nothing else (6 lines at most). Two functions you edit are already over 50 lines:
  `WalletButtons` (`WalletButtons.tsx:29-179`, 151) and `OrderHistoryCard` (`OrderHistoryCard.tsx:26-128`, 103). Put
  new logic in new helpers, so each grows by at most 8 lines; report each one's growth. Four more functions you edit
  are over 50 lines too: `OrderDetails` (`OrderDetails.tsx:82-187`, 106; step 11's title component makes it shrink),
  `OrderDetailsHeader` (`OrderDetailsHeader.tsx:13-93`, 81; at most +4), `mapEntertainmentOrders`
  (`getOrderHistory.ts:81-135`, 55; at most +4) and `useOrderPolling` (from `useOrderPolling.ts:59`; at most +4).
  `OrderHeader` (`OrderHeader.tsx:14-62`) is 49 lines: render the pill through a small component in the same file so
  the function stays at 50 or under.
- **No new raster assets.** Figma colours map to `Theme.colors.oceanBlue[500]` for the pill.
- **No error toast,** except the wallet error toast of step 8.

## Report
- Files changed, with line counts.
- All Done-when outputs, verbatim.
- The Red proof line.
- The `<OrderHistoryCard` and `<OrderDetailsHeader` caller lists.
- Every Figma deviation, assumptions, mistakes and their fixes, anything unresolved.
