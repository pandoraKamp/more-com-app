# Design: share tickets in the More.com app

Decisions behind `docs/plans/PLAN-share-tickets.md`. Behaviour and the backend contract come from the web handoff
(`C:\Users\GeorgeMatikas\Desktop\Ticketing.Web-share-ticket\docs\plans\HANDOFF-share-tickets-app.md`, "the handoff"),
visuals from the Figma sections "Share Flow / Sender" (`9127:15490`) and "Share Flow / Recipient" (`9127:19618`). Line
refs are at `4dd29485` (branch `feature/share_ticket`). Evidence: `docs/plans/NOTES-share-tickets.md`.

## D1 — One share API client on axios, never httpClient
`src/api/ticketShares.ts` calls `axios.request` directly with an explicit `Authorization: Bearer <access token>`,
`withCredentials: false`, `skipAuthInterceptor: true` and `_retry: true`. It sends no `x-csrf` and puts `lang` in
`params` only. `_retry` stops the global response interceptor from re-sending after an HTML 200
(`src/api/authInterceptor.ts:123-125`); `skipAuthInterceptor` skips only the request interceptor.
- **Why not `httpClient`:** on Android every verb sends natively first and re-sends any non-401 failure through axios
  (`src/api/httpClient.ts:231-232,276-277,313-315,354-356`). A native timeout after the server acted would send a second
  email, burn a second link against the 20/50 limits (handoff rule 8), or turn a good accept into the second send's error.
  The native path also cannot drop the www cookie, and the handoff asks for the cookie to stay off.
- **Freshness:** before each call the client waits for any running refresh (`waitForRefresh`,
  `src/api/tokenRefreshManager.ts:24`). It refreshes first when a token exists with under a minute left. On 403 with
  `errorCode` 32000 it forces one refresh, deduplicated through `isCurrentlyRefreshing`/`getRefreshPromise` and
  `setRefreshing`/`setRefreshPromise` (`:9-22`), and retries once with the token re-read after the refresh
  (`refresh()` never rejects, `src/store/useAuthStore.ts:81-128`). A second 32000 throws `ShareApiError` with code 32000.
- **Signed out:** with no token the client sends no `Authorization`, which is how `GET invite/current` answers `guest`.
- **Rejected:** fixing `httpClient` for every caller. That changes release-wide behaviour and stays a separate item
  (→ knowledge:concerns/android-post-double-send.md).

## D2 — Every response goes through a runtime parser
`src/mappings/getTicketShares.ts` parses each body into the types in `src/types/ticketShares.ts`.
- Ticket ids become strings: the status route sends ints, the tickets route sends strings, and the app's `OrderTicket.id`
  is typed `number` (`src/types/orderDetails.ts`).
- Values are mapped as follows:
  - an unknown invite `state` reads `inactive`;
  - a missing `tickets` list reads `[]`;
  - `errorCode` is kept only for 32000-32011; the server sends `errorCode: 0` on non-share failures;
  - a Google wallet `url` must be https;
  - every `contentId` on a shared ticket is blanked to `''` (the server sends the all-zero GUID).
- The shared order and its tickets reuse `mapOrderDetails` and `mapOrderTickets` (`src/mappings/getOrderDetails.ts`), so
  the existing Order Details components can render them.

## D3 — Language
`lang` is `el` when `useUserStore.getState().selectedLanguage.code` is `el`, otherwise `en`. That covers an empty code
and `nl`/`bg`/`hr`/`pt`/`ro`. It goes on every call, because `lang` on create picks the email language and the link prefix.

## D4 — One Remote Config flag, default on (owner, 2026-11-23: "Default true", reversing "default off")
`share_tickets_enabled` (default `true`) gates three things:
- the "Send tickets" entry;
- `includeShared=true` on the order list;
- the `/share` link handler. While the flag is off, the handler opens the tapped link in the in-app browser (the web
  flow) and returns the Home state, as the excluded-patterns branch of `src/navigation/linking.js` (`:108-132`) does.
  Unlike that branch, it opens the browser on both platforms.

Everything reads the flag through `isShareTicketsEnabled()` in `src/helpers/shareTicketsFlag.ts`. That helper requires
Remote Config lazily, so that jest can import `linking.js` and `orders.ts`. `useRemoteConfig` gets only the default.
Every `useRemoteConfig()` mount runs its own `fetchAndActivate` (`src/hooks/useRemoteConfig.ts:26-51`), so screens do
not call the hook for this flag.
- **A missing value reads on.** Each JS runtime starts with no values
  (`node_modules/@react-native-firebase/remote-config/lib/index.js:57`). `getValue` answers source `static` for a key
  not loaded yet (`:100-105`), and `asBoolean()` reads `static` as `false` (`lib/RemoteConfigValue.js:24-27`). Values
  arrive only when a native call such as `setDefaults` resolves (`index.js:228,366`), and `useRemoteConfig` makes it
  after `getStateFromPath` has parsed a cold-start link (→ knowledge:concerns/remote-config-cold-start-defaults.md).
  So the helper is `const v = remoteConfig().getValue(SHARE_TICKETS_FLAG); return v.getSource() === 'static' ? true :
  v.asBoolean();` (`getSource`, `RemoteConfigValue.js:48-50`), pinned by a `shareRules` contract test.
- **Kill switch:** the console value turns the feature off only once a launch has loaded config. The link that
  cold-starts the app always reads the flag on.
- **Release order:** ship this app release only after www production serves the share API. Before then, a cold-start
  link shows the accept screen's error state (plan U6).

## D5 — Owner share status
`useShareStatus(contentId)` loads `GET order/{contentId}` once the order status is `CO`. It is mounted in the owner's
`MoreInfoSection`, which is always rendered on the owner screen and already receives `contentId`, so
`OrderDetailsScreen` (421 lines, over the cap) needs no change for it. Its only edit is S2's write-time guard (D8),
6 lines at most.
- **Storage:** results go to an in-memory zustand store keyed by `contentId`. `TicketTitle` and `TicketCarousel` read
  labels from it, and a store holding another `contentId` shows no labels. The selector also returns nothing while the
  flag is off, so a mid-session kill switch hides labels too (`useRemoteConfig.ts:26-51` re-fetches on every mount).
- **Freshness of the store:** a response for a `contentId` other than the latest request is dropped; a failed refresh
  returns the previous status only when it belongs to the same `contentId`; and the store resets when
  `useAuthStore` `isAuthenticated` changes (`completeLogout` clears only the user, events and orders stores).
- **First load:** the owner screen clears the orders store on mount and writes the order later
  (`OrderDetailsScreen.tsx:234-241`, `:114-115`), so the status is not `CO` when `MoreInfoSection` mounts. The status
  load re-runs when a selector-read "order is `CO`" boolean turns true, not only on focus.
- **No navigation hooks in the sheet:** gorhom renders sheet content through a portal under `BottomSheetModalProvider`,
  which sits above the navigator (`App.tsx:87-89`). So `useFocusEffect` or `useNavigation` inside the flow would throw.
  The focus hook lives only in `MoreInfoSection`; the flow calls a non-hook `refreshShareStatus(contentId)` and store
  selectors.
- **Refreshes:** on screen focus, when a pull to refresh ends, after an email share and after a cancel; not after Copy
  link, as on the web.
- **Before the flow opens:** a fresh read runs. A failure keeps the previous status, and with none the entry is hidden
  (handoff rule 4; web `SendTicketsFlow.tsx:112-138`).

## D6 — Owner flow inside the existing Manage sheet
"Send tickets" is a new `ManageOrder` mode. It renders `SendTicketsFlow` in the same gorhom sheet, using local step
state as `ReleaseSeat` does.
- **Steps:** `method` → `select` → `share`, plus `guest` and `confirmCancel`. The counter is "Step x of 2" when step 2 is
  skipped (one ticket, and it is available), else "of 3". There is no Back button; closing the sheet ends the flow.
  Skipping step 2 selects that one ticket (web `sendTicketsMachine.ts:20-24`). The title and counter show only on
  `method`, `select` and `share`, as on the web (`SendTicketsFlow.tsx:54`).
- **Height:** the sheet caps content at 90% of the screen but enables scrolling only above 100%
  (`MoreInfoSection.tsx:171,186`), so the flow caps its own height and scrolls its rows inside, as `ExportTickets`
  does (`ExportTickets.tsx:37,114-115`).
- **Cancel confirm:** it replaces the sheet content and is not a second sheet. A second gorhom modal minimizes the first
  and fires `onChange(-1)`, not `onDismiss` (→ release/1.6.0 knowledge `concerns/gorhom-nested-modal-switch.md`).
  "No" returns to `select` and keeps the selection.
- **Email field:** a `BottomSheetTextInput`. A plain `TextInput` in a gorhom sheet gets no keyboard avoidance on Android
  (`android:windowSoftInputMode="adjustNothing"`; release/1.6.0 knowledge `concerns/gorhom-sheet-keyboard-and-footer.md`).
- **Step 1:** follows the handoff: no "Recommended" tag, Transfer disabled with "Coming soon" (user, 2026-11-23).
- **Errors:** inline under the control that failed; success snackbars only (user, 2026-11-23).
- **Visibility:** "Send tickets" shows when the flag is on and `canShare || reason === 'guest'`. When the existing Manage
  row conditions (`MoreInfoSection.tsx:157`) would hide the row but Send tickets is offered, the row shows with Send
  tickets alone (web `shareOnly`).
- **Guest:** a sign-in prompt calls `useAuthStore().login()`, with the button's own loading state. `LoaderOverlay` is a
  `react-native-portalize` `Portal` (`LoaderOverlay.tsx:15`), and gorhom renders sheet content outside portalize's
  `<Host>` (`App.tsx:87-91`), so an overlay inside the sheet throws "No portal manager defined"
  (`react-native-portalize/lib/Consumer.js:14-15`). If the screen survives sign-in (Order Details in HomeStack or
  SearchStack), it refreshes the status and restarts with `getFlowStart` on the refreshed status, so rows and the step 2
  skip come from the signed-in answer. A guest Order Details in a tab built on `AuthenticatedNavigator` (Orders,
  Favourites, Profile) remounts on sign-in (`MainNavigator.tsx:43-52`), and the user then gets no continuation.

## D7 — Owner labels and card border
`TicketTitle`'s first row, right side, shows the visible ticket's label:
- `accepted`: a cyan pill "Shared with {name}";
- `pending`: teal text "Shared, not accepted yet";
- `available`: nothing.

When a label shows, the cancelled count and the gov.gr verification note move to the second row. No label ever shows on
a `CN` ticket. Open links make no label (handoff rule 5).

An accepted ticket's card gets the Figma cyan border through a new `ItemCard` prop (owner, 2026-11-23: "ItemCard
prop"). `isHighlighted?: boolean` adds a 1 px `Theme.colors.oceanBlue[500]` border as the last border style in the
card's style array (`src/components/ItemCard.tsx:23-29`), so it wins over the pending and delayed colours.
`TicketCarousel` computes it per ticket and `TicketCard` passes it on (`TicketCard.tsx:63-69`). The other consumer,
`ProductCard` (`src/screens/OrderDetails/ProductCard.tsx:38`), passes nothing and keeps its look.

> **Superseded in part (owner ruling 2026-11-25, shipped 2026-11-27 by `PLAN-preview-fixes-3-ticket-card`):** the
> prototype wins over this decision. The pending label is a pill (`#e6fdff` / `#00616b`), not teal text, and every
> labelled card gets a 1 px border in its label's colour (accepted, pending share, holder missing), not only accepted
> ones. `isHighlighted` became `ItemCard`'s `labelColor?: string`, fed by `getTicketLabel` and `labelBorderColor`
> (`src/screens/OrderDetails/helpers/ticketLabel.ts`). See `docs/knowledge/patterns/design-source-precedence.md`.

## D8 — Recipient view reuses the Order Details components through the store
`SharedOrderScreen` (OrdersStack, params `{ shareId: string; justAccepted?: boolean }`) loads `GET {shareId}/order` and
`POST {shareId}/tickets`.
- **Store:** it writes them into the existing `useOrdersStore` Order Details slices (`setOrderDetails`, `setOrderTickets`)
  so `OrderDetails`, `TicketCarousel`, `CalendarButton`, `DelayedTicketDeliveryWarning` and `MoreInfoSection` render
  unchanged. It never calls `setContentId`. It calls `clearOrderDetails()` before every load (mount, focus, pull to
  refresh, Try again) and on `beforeRemove`; an owner fetch re-sets `contentId` (`OrderDetailsScreen.tsx:114`), and the
  clear unsets it again (`useOrdersStore.ts:127-129`). A load result is written only while it is still the screen's
  latest request and the screen has not been removed.
- **Useful information:** that sheet renders only the store's `eventProperties` (`UsefulInformation.tsx:75`), and its
  own `onSuccess` never runs on react-query 5.90 (`:65-67`). The owner screen fills the slice itself
  (`OrderDetailsScreen.tsx:126-128,200-204`), so the recipient load does too, by `eventId` alone.
- **Context:** `SharedOrderContext` (`{ shareId, sharedBy }`) lets three consumers switch (the screen reloads when its
  `shareId` param changes, because React Navigation reuses an open screen with new params):
  - the order card shows the "Shared by {name}" pill;
  - `WalletButtons` uses the share routes;
  - `MoreInfoSection` gets the `shareId` prop.
- **Background writers:** a blurred owner Order Details keeps its polling interval (`useOrderPolling.ts:145-157`), and
  that interval writes the same store. Each tick therefore skips while `useOrdersStore.getState().contentId` differs
  from its own `contentId`. The recipient screen clears `contentId` before every load, so an owner's poll tick does not
  start a write.
- **Answers in flight** (owner, 2026-11-23: "Write-time guard"): a tickets, status or details answer that left before
  the clear lands through the owner's `orderTicketsMutation`, `orderStatusMutation` or `orderDetailsMutation` `onSuccess`
  (`OrderDetailsScreen.tsx:144-151,160-171,111-115`). Each returns early on its first line when the store holds
  another order and the owner screen is not focused. The details site matters because the stop-polling refetch
  (`useOrderPolling.ts:167-171`) runs the details call, whose `onSuccess` re-sets `contentId` (`:114`). The empty-tickets retry (`:248-253`) writes through the same `onSuccess`. The
  focus half keeps the owner's own first load: the screen clears the store on mount (`:239`) and sets `contentId` only
  when its details answer arrives (`:114`), so a tickets or status answer that beats it sees `undefined`.
- **Where it applies:** the accept no longer leaves an owner order under the recipient view, because it rebuilds
  OrdersStack (D12). What is left is an owner Order Details in another tab, which HomeStack, SearchStack and
  FavouritesStack register (`HomeStack.tsx:61`, `SearchStack.tsx:127`, `FavouritesStack.tsx:43`), and an answer in
  flight when the accept unmounts an owner order (P12). Both screens hide the tab bar themselves
  (`OrderDetailsScreen.tsx:255-258`, and S2 for the recipient view: `tabBarVisibility`, `MainNavigator.tsx:199-216`,
  loses to the owner's `setOptions` cleanup).
- **Left out:**
  - no polling; no payment, products, status or streaming calls; no Billing;
  - no header share icon (the owner's `shareOrder` puts the contentId in a URL);
  - no Organiser row: the shared order has no `producerId` (web `TicketShareDtos.vb:76-115`), so the Organiser sheet
    would wait forever (`Organiser.tsx:33,45`).
- **Errors:** 403 32001 shows "This link is no longer active". Any other failure shows the generic error with Try again;
  the web's endless skeleton is a known gap there.
- **Rejected:** copying the components (duplication), and a separate store (the components read `useOrdersStore` by
  name).

## D9 — Recipient PDF through a one-entry Manage row (user, 2026-11-23)
The recipient's `MoreInfoSection` shows "Manage your order" when there is at least one ticket and every ticket has
`isDeliveryAllowed` (the web's Print gate). The row opens `ManageOrder` with the tickets' PDF entry only.
- `ExportTickets` in share mode downloads `GET {shareId}/download?ticketIds=…` with the bearer and without the manual
  `Cookie` header, through `src/utils/sharedTicketFiles.ts`. The native cookie jar may still add the www cookie:
  `react-native-blob-util` uses RN's shared OkHttp client with a `JavaNetCookieJar` (`ReactNativeBlobUtilImpl.java:55-58`).
  The handoff asks for no cookie only "where the app's HTTP stack allows" (§5).
- That module uses `downloadPDF` with a new optional headers argument (`src/utils/pdfHelpers.ts:164`).
- A non-PDF answer (the server can send a zip for a myDATA document) shows the existing error toast.
- No per-ticket share label: the recipient routes send no share state.

## D10 — Recipient wallet passes
- **Apple:** downloads `GET {shareId}/wallet/apple/{id}` with RNFS and the bearer, as `addToAppleWallet` does
  (`src/utils/walletPasses.ts:36`).
- **Google:** reads `{ url }` from `GET {shareId}/wallet/google/{id}` through the share client, then opens it as
  `addToGooglePay` does (`:111`).
- **Samsung:** no button for recipients; Samsung devices get the Google button (handoff rule 13).
- Wallet passes never use the zero contentId.
- A failed pass, Apple or Google, shows the existing `OrderDetailsToastTypes` error toast: the owner handlers have no
  `catch` (`src/screens/OrderDetails/WalletButtons.tsx:53-70`).

## D11 — Order list
- **Request:** `getOrders` adds `includeShared: true` while the flag is on.
- **Model:** `EntertainmentOrderDTO`/`EntertainmentOrder` gain `isShared` (missing means `false`) and `sharedBy`.
- **Keys:** a shared row is keyed `shared:<shareId>` in `byId`/`allIds`, so an owned row with the same `orderId` (a
  linked non-owner who also accepted a share) survives the merge.
- **Card:** shows the cyan "Shared by {name}" pill under "Order No". The card prints `order.id` for a shared row,
  because `OrderHistory.tsx:253` hands it the list key (`OrderHistoryCard.tsx:118`), which is `shared:<shareId>`.
- **Tap:** reads the `shareId` with `/shared-tickets\/([0-9a-f-]{36})/i` and opens `SharedOrderScreen`. A shared row never
  reaches the `/order-details/` branch (`src/screens/Orders/OrderHistoryCard.tsx:99`).

## D12 — Accept screen
`src/navigation/shareInviteDeepLink.ts` mirrors `linkOrderDeepLink.ts`.
- **Paths:** `share/<token>` and `<xx>/share/<token>`, where the token is 64 hex characters; https and `morecom://` alike.
- **Token:** lower-cased into the in-memory `useShareInviteStore`, never persisted, never a route param.
  `src/helpers/navigationTracking.ts:28-38` sends route params to Crashlytics and Clarity.
- **Route:** App → HomeStack → [Home, ShareInvite]. `ShareInviteScreen` is registered in HomeStack with
  `presentation: 'transparentModal'`, so Home shows behind the notices as in Figma, and HomeStack survives sign-in.
- **Own sheet host** (owner, 2026-11-23): `ShareInviteScreen` wraps its tree in its own `BottomSheetModalProvider`
  (`@gorhom/bottom-sheet`) and portalize `Host`, so its sheets and `LoaderOverlay` render inside the modal. The app's
  pair sits above the navigator (`App.tsx:87-88`), and on iOS a native transparent modal is drawn over it (round 2's
  reading, not yet run). Open probe, on iOS: the sign-in sheet, "Almost there" and both notices show over the page.
  If they stay hidden, stop and report; the fallback is a `react-native-screens` `FullWindowOverlay` passed to each
  sheet as gorhom's `containerComponent`
  (`node_modules/@gorhom/bottom-sheet/lib/typescript/components/bottomSheetModal/types.d.ts:48`).
- **Warm links:** with no `initialRouteName` on HomeStack in the linking config (`linking.js:640-645`), React
  Navigation would turn that two-route state into `params.state` and reset HomeStack
  (`@react-navigation/core` `getActionFromState.tsx:99-108`). Adding `initialRouteName: 'Home'` there makes it a
  NAVIGATE with `initial: false`, and a contract test pins the action shape. HomeStack links that use one route are
  not affected.
- **States** (handoff rule 12, Figma layout):

| State | Shows | Actions |
| --- | --- | --- |
| `canAccept` | gradient page | Accept, Back to homepage |
| `guest` | gradient page plus a sign-in sheet | Sign in, as `useLinkOrderLogin` does; Back to homepage |
| `otherAccount` | gradient page plus the "Almost there" sheet | Sign out uses the existing `logout`, then re-reads; Back to homepage |
| loading | gradient page | Back to homepage |
| load error | `ErrorScreen` over the gradient | Try again, Back to homepage |
| `owner` | notice sheet over Home | Go to my orders |
| `inactive` | notice sheet over Home | Browse events |

- **Back to homepage everywhere on the page** (owner, 2026-11-23: "Keep Back to homepage"). Figma draws it only on
  `canAccept`. The screen is registered with `gestureEnabled: false` and iOS has no hardware Back, so without the
  button the guest, other-account, loading and error views are dead ends there.
- **Accept success** (owner, 2026-11-23: "Key-preserving reset"): the screen freezes its phase and goes back, then
  leaves the way `useLeaveToHomeTab` does (`src/hooks/useLeaveToHomeTab.ts:12-18`): it dispatches on `navigationRef` a
  navigate to `TAB_ROUTES.ORDERS_STACK`, then
  `CommonActions.reset(buildOpenSharedOrderState(navigationRef.getRootState(), shareId))`. The pure builder in
  `src/navigation/sharedOrderState.ts` mirrors `buildLeaveToHomeState` (`src/navigation/leaveToHomeState.ts:57-70`):
  - OrdersStack becomes a fresh `[Orders, SharedOrderScreen { shareId, justAccepted: true }]`, so an owner order that
    sat there is dropped instead of polling under the recipient view;
  - the OrdersStack tab route's params are dropped, because a deep link's `params.state` would otherwise win over the
    given state (`leaveToHomeState.ts:34-35`);
  - every other route and key is kept, so the tabs do not remount (→ knowledge:concerns/root-reset-remounts-tabs.md).

  Only then does the screen clear the token, so the fading screen never flips to a notice. `SharedOrderScreen` shows
  "Tickets accepted." once. Re-accepting an accepted link returns the same `shareId`.
- **Failures:**
  - 404, 32007 or 32010 → `inactive`;
  - 32000, 32001, 32008 or 32011 → re-read `invite/current`;
  - anything else → the generic line under the button.
- **Rejected:**
  - a root-level route: a two-route root state becomes a RESET that remounts the tabs
    (→ knowledge:concerns/root-reset-remounts-tabs.md);
  - SearchStack: the map would sit behind the notices;
  - OrdersStack: remounts on sign-in;
  - leaving through a nested `navigate(ORDERS_STACK, { screen, params, initial: false })`: it pushed the recipient view
    over whatever OrdersStack held, an owner order included.

## D13 — Android links
A new `autoVerify` intent filter for `more.com` and `www.more.com` with `pathPattern` `/share/.*` and `/../share/.*`
(handoff 6.C). The iOS association file is a www change, timed with the release.

Until www serves the association files on bare `more.com`, no share link can open the app. The server builds links on
`https://more.com/…`, and that host answers both files with a 301 (probe in the notes; verifiers follow no redirect).

## D14 — Token and contentId hygiene
- The invite token is never logged, never in analytics, route params, URLs or query strings.
- Share calls never pass a request body to `formatApiErrorParams`; they log only HTTP status and `errorCode`.
- Recipient code (`src/screens/SharedOrder/`, `src/screens/ShareInvite/`) never names `contentId` (handoff rule 17).

## D15 — Names and copy
- **Names:** `recipientName`, `senderName` and `sharedBy` render verbatim. An empty name renders as the web does
  (user, 2026-11-23).
- **Placeholders:** EN source strings go through `t()` with named placeholders.
- **Web states:** where Figma reuses a web state, the web wording ships (handoff §7).
- **Bold count:** the step 3 intro is three `Text` parts ("You’re sharing", the bold count, the rest), so the count stays
  bold without HTML.
- **Greek:** in the notes, for the user to enter in Transifex.

## D16 — Base and the holder feature
- The plan builds on `4dd29485`, without the ticket-holder feature on `release/1.6.0` (user, 2026-11-23).
- The web's D15 merge seam is left for the merge of the two branches: share label over holder label, recipients see the
  lock without "Fill in details", and the PDF skips locked tickets.
