# Add: share tickets (owner flow, recipient view, accept screen, shared rows)

> status: approved
> scope: confirmed 2026-11-23 — "Scope confirmed (Recommended)"; errors "Inline, as handoff"; step 1 "Handoff";
> recipient PDF "Manage row, PDF only"; base "Stay on 4dd29485"; flag "Default true"; names "Mirror the web"

## Problem
www now lets an order owner share tickets with another account. The server side is committed but not deployed: www
branch `share-ticket`, order-service `develop`. The handoff
(`Ticketing.Web-share-ticket/docs/plans/HANDOFF-share-tickets-app.md`) fixes the behaviour and the contract; the Figma
sections "Share Flow / Sender" and "Share Flow / Recipient" fix the looks. The app has none of it:

| Surface | Today in the app | Evidence |
| --- | --- | --- |
| Owner | "Manage your order" has no "Send tickets"; no ticket shows a share label | `src/screens/OrderDetails/ManageOrder.tsx:52-78` |
| Recipient | No screen reads a shared order by `shareId`; the wallet and PDF code takes a contentId | `src/utils/walletPasses.ts:36,111`, `src/utils/pdfHelpers.ts:418` |
| Order list | `getOrders` sends no `includeShared`; a `/shared-tickets/` row would fall to a dead route | `src/api/orders.ts:48-53`, `src/screens/Orders/OrderHistoryCard.tsx:99-109` |
| Invite link | `/share/<token>` matches no handler and no Android intent filter | `src/navigation/linking.js:24-633`, `android/app/src/main/AndroidManifest.xml:180-200` |
| HTTP | `httpClient` re-sends every failed Android call through axios and cannot drop the www cookie | `src/api/httpClient.ts:231-232,276-277` |

Cost of doing nothing: once www ships, app users cannot send tickets, and tickets accepted on the web never show here.

## Goal
- **Observables:**
  - O1: block 1 runs the five new contract files plus `linking`, `mapOrderDetails` and `leaveToHomeState`, and reports
    `Tests: 60 passed, 60 total`.
  - O2: tsc stays at or under the 519 baseline, with no error in a new file and no per-file rise.
  - O3: eslint shows no problem in new files and no new error in modified files; prettier passes on new files.
  - O4: the Phase 2 device checks pass on the Samsung `RFGL517Q14Y`, debug build: the flag, the links and the accept
    screen's error state. The owner flow, the recipient view and the shared rows are first seen live in Phase 3.
  - O5: the Phase 3 live checks pass on dev, once the dependencies below land.
  - BEFORE: at `4dd29485`, block 1 fails (the contract files are missing), and every block 5 positive line fails.
- **Artifacts:**
  - share API, types, parsers, rules and flag: `src/api/ticketShares.ts`, `src/types/ticketShares.ts`,
    `src/mappings/getTicketShares.ts`, `src/helpers/ticketShareRules.ts`, `src/helpers/shareTicketsFlag.ts`;
  - invite store and recipient context: `src/store/useShareInviteStore.ts`,
    `src/screens/OrderDetails/SharedOrderContext.tsx`;
  - owner flow `src/screens/OrderDetails/sendTickets/`, recipient view `src/screens/SharedOrder/`, accept screen
    `src/screens/ShareInvite/` with its exit state `src/navigation/sharedOrderState.ts`;
  - link handler and PDF helper: `src/navigation/shareInviteDeepLink.ts`, `src/utils/sharedTicketFiles.ts`;
  - the Send tickets icon: `src/components/icons/SendTicketsIcon.tsx`.
- **Wiring:**
  - `ManageOrder` mounts `<SendTicketsFlow`; `MoreInfoSection` calls `useShareStatus(`;
  - OrdersStack registers `SHARE_ROUTES.SHARED_ORDER`; HomeStack registers `SHARE_ROUTES.SHARE_INVITE`;
  - `linking.js` calls `getShareInviteState(path)`; the manifest carries `/share/.*`;
  - `getOrders` sends `includeShared`; `OrderHistoryCard` calls `getSharedShareId(`;
  - `WalletButtons` calls `addSharedPassToGooglePay(`; the accept screen calls `buildOpenSharedOrderState(`.

## What you are approving
All of it sits behind Remote Config `share_tickets_enabled`, default **on** (D4). This release ships after www (U6).
- **Owner:**
  - "Manage your order" gains "Send tickets" when the server says `canShare`, or `reason` is `guest` (then a sign-in
    prompt). The flow is method, then select, then email or Copy link. Step 2 is skipped for a single available ticket.
    Where the row is hidden today (for example delayed delivery) but the server says `canShare`, it shows Send
    tickets alone.
  - Step 1 has no "Recommended" tag; Transfer is disabled with "Coming soon".
  - Errors show inline; success snackbars only. Copy link creates a link on each tap.
  - Per-ticket labels: "Shared with {name}" (cyan pill and card border) and "Shared, not accepted yet".
  - "Cancel share" sits in step 2 behind No / Yes, cancel, and closes the flow (D5-D7).
- **Recipient:**
  - The view is keyed by `shareId` only. It shows the same order number, a "Shared by {name}" pill, QR codes, prices,
    and Apple/Google wallet (no Samsung).
  - The policy and Useful information rows stay. Organiser is hidden, because the shared order carries no producer.
    A "Manage your order" row holds only the PDF entry.
  - No Billing, polling, payment or products calls. "Tickets accepted." shows once after accept (D8-D10).
  - A cancelled share shows "This link is no longer active"; other load failures show Try again. A failed wallet
    pass, Apple or Google, shows the existing error toast.
- **Order list:** shared rows (`includeShared=true`) carry "Shared by {name}" and open the recipient view (D11).
- **Accept screen:** `/share/<token>` opens it.
  - Accept, a sign-in sheet for guests, "Almost there" with Sign out for another account; Back to homepage on each,
    and while loading or on a load error (beyond Figma). Accept opens the shared order over a fresh Orders list.
  - "This link is for someone else" and "This link is no longer active" as sheets over Home.
  - The token lives in memory only, never in params, logs or URLs (D12, D14).
- **Android:** a new `autoVerify` filter for `/share/.*` and `/../share/.*` on `more.com` and `www.more.com` (D13).
- **HTTP:** the share client uses axios directly, with no Android double send, no www cookie, and a refresh plus one
  retry on 403 32000 (D1).
- **Strings:** 49 new EN source strings (owner flow 31, recipient 5, accept screen 13), plus reused app strings. Web
  wording wherever Figma reuses a web state. Greek comes from the web resx, for you to enter in Transifex, except two
  Figma-only lines. Text: `## Exact wording`.
- **Base:** `4dd29485`, without the ticket-holder feature; its merge seam (web D15) waits for the branch merge (D16).
- `Yours to decide:` none for Phases 1-2. Phase 3 needs your call on dependency U1 below (dev identity).

Page: 149 lines; exact wording: 48 lines.

## Ownership and order
One implementation phase. The main agent writes the contracts and runs them red. S0 builds the shared foundation that
the contracts pin. S1-S3 then run in one message; their brief-pinned interfaces are compile-order dependencies, not
phase boundaries. Phase 3 needs the dev deploy, so it cannot run in the same session.

| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Main — contracts, icon | main agent | `__tests__/ticketSharesApi.test.ts`, `__tests__/ticketSharesMapping.test.ts`, `__tests__/shareRules.test.ts`, `__tests__/orderHistoryShared.test.ts`, `__tests__/sharedOrderState.test.ts`, `__tests__/linking.test.js`, `src/components/icons/SendTicketsIcon.tsx` | plan, DESIGN, Figma | — |
| S0 — foundation | `software-engineer` | `src/types/ticketShares.ts`, `src/mappings/getTicketShares.ts`, `src/api/ticketShares.ts`, `src/api/index.ts`, `src/helpers/ticketShareRules.ts`, `src/helpers/shareTicketsFlag.ts`, `src/store/useShareInviteStore.ts`, `src/store/index.ts`, `src/screens/OrderDetails/SharedOrderContext.tsx`, `src/constants/routes.ts`, `src/hooks/useRemoteConfig.ts` | contract tests, `httpClient.ts`, `tokenRefreshManager.ts`, `getOrderDetails.ts` | `docs/plans/briefs/share-tickets/phase-1/s0-foundation.md` |
| S1 — owner flow, menus, PDF | `senior-software-engineer` | `src/screens/OrderDetails/sendTickets/*` (8 files, brief §2), `src/screens/OrderDetails/ManageOrder.tsx`, `src/screens/OrderDetails/MoreInfoSection.tsx`, `src/screens/OrderDetails/TicketTitle.tsx`, `src/screens/OrderDetails/TicketCarousel.tsx`, `src/screens/OrderDetails/TicketCard.tsx`, `src/components/ItemCard.tsx`, `src/screens/OrderDetails/ExportTickets.tsx`, `src/utils/sharedTicketFiles.ts`, `src/utils/pdfHelpers.ts` | S0 files, Figma notes | `docs/plans/briefs/share-tickets/phase-1/s1-owner-flow.md` |
| S2 — recipient view, list, wallet | `software-engineer` | `src/screens/SharedOrder/SharedOrderScreen.tsx`, `src/screens/SharedOrder/SharedOrderNotice.tsx`, `src/screens/OrderDetails/OrderDetails.tsx`, `src/screens/OrderDetails/OrderDetailsHeader.tsx`, `src/screens/OrderDetails/WalletButtons.tsx`, `src/utils/walletPasses.ts`, `src/types/orders.ts`, `src/mappings/getOrderHistory.ts`, `src/api/orders.ts`, `src/screens/Orders/OrderHistoryCard.tsx`, `src/screens/Orders/OrderHeader.tsx`, `src/navigation/OrdersStack.tsx`, `src/screens/OrderDetails/hooks/useOrderPolling.ts`, `src/screens/OrderDetails/OrderDetailsScreen.tsx` | S0 files, S1's pinned `MoreInfoSection` props | `docs/plans/briefs/share-tickets/phase-1/s2-recipient-view.md` |
| S3 — accept screen, links | `senior-software-engineer` | `src/screens/ShareInvite/*` (4 files, brief §2), `src/navigation/shareInviteDeepLink.ts`, `src/navigation/sharedOrderState.ts`, `src/navigation/linking.js`, `src/navigation/HomeStack.tsx`, `android/app/src/main/AndroidManifest.xml` | S0 files, `useLinkOrderLogin.ts`, `useLeaveToHomeTab.ts`, `leaveToHomeState.ts` | `docs/plans/briefs/share-tickets/phase-1/s3-accept-flow.md` |

NO FILE OVERLAP between subagents confirmed.

## Risks and stop conditions
- **Server not deployed.** Phases 1-2 build against the contract only. If a live answer in Phase 3 differs from the
  handoff (fields, codes, ids), stop and raise it as a www change; never patch around it in the app.
- **Axios on Android.** The share client skips the native client (D1). If axios fails on the device where native works
  (TLS, HTTP/2), stop and report; do not fall back to `httpClient`.
- **Transparent modal in HomeStack** (D12). The screen hosts its own sheets so iOS can draw them in the modal. If a
  warm link visibly remounts Home under the notice sheet, or iOS still hides a sheet, stop and report with a recording.
- **Shared store** (D8). An owner Order Details left in another tab keeps polling. S2 makes its poll ticks, and its
  status, tickets and details answers still in flight, skip while the store holds another order
  (`OrderDetailsScreen.tsx`, +6 lines at most). The recipient view clears the store before every load. Another
  order's data in P12 or P13 is a stop.
- **Token leak.** A share token in logcat from a release build, in Crashlytics, Clarity or analytics, is a stop. Debug
  builds log axios at BODY level (`MainApplication.kt:133-137`), link URLs and token included; accepted for debug only.
- **Size caps.** Already over the cap: files `OrderHistory.tsx` (424), `OrderDetailsScreen.tsx` (421), `linking.js`
  (740), `pdfHelpers.ts` (500), and thirteen functions the briefs edit, each named in its brief with what it extracts
  or how many lines it may add. More than that is a stop; block 5 measures `linking.js`, `pdfHelpers.ts`,
  `TicketCard.tsx` and `OrderDetailsScreen.tsx`.

**Dependencies the plan does not solve:**
- U1 (yours): dev and preview www accept only dev-login and preview-login tokens, so app tokens from login.more.com read
  as signed out everywhere except production. Choose a dev-login app build, or Phase 3 after the production deploy.
  A dev build also needs dev www, login and order-service URLs; both env files point at production (`.env:1,13-15`).
- U2: www `share-ticket` with the app-api plan, and order-service `includeShared`, deployed to dev.
- U3: share links use bare `more.com`, whose association files 301 to www, so no link opens either app until www serves
  them there or builds `www.more.com` links (D13).
- U4: the iOS `/share` association entries (www, with the release). U5: Greek in Transifex (`tx-push`, your secret).
- U6: ship this release only after www production serves the share API; before then a cold-start link shows the
  accept screen's error state. The console flag stops the feature only once a launch has loaded config (D4).

## Proof
Blocks 1-5 turn green at the end of Phase 1. Phase 2 proves the gates (blocks 1-5 again, a read-only `code-reviewer`,
one confirming review) and, on the device, the flag, the links and the accept screen's error state. The owner flow,
the recipient view and the shared rows are first seen live in Phase 3's checks.

### Acceptance
```sh
rc=0; node_modules/.bin/jest __tests__/ticketSharesApi.test.ts __tests__/ticketSharesMapping.test.ts __tests__/shareRules.test.ts __tests__/orderHistoryShared.test.ts __tests__/sharedOrderState.test.ts __tests__/linking.test.js __tests__/mapOrderDetails.test.ts __tests__/leaveToHomeState.test.ts > "${TMPDIR:-/tmp}/share-jest.txt" 2>&1 || rc=$?; test "$rc" -eq 0
# superseded by PLAN-recipient-holder-details: rg -q "Tests:\s+60 passed, 60 total" "${TMPDIR:-/tmp}/share-jest.txt"
rg -q "Tests:\s+72 passed, 72 total" "${TMPDIR:-/tmp}/share-jest.txt"
```
Blocks 2-5 (tsc, eslint, prettier, wiring) sit in `## Acceptance detail`, below the fold, under a second
`### Acceptance` heading that the runner also collects. They are part of this gate.

## Left out, and references
- Transfer, the promo modal, recipients filling holder details, notifying the sender: handoff §4 and your scope answer.
- The iOS association file and fixing `httpClient`'s double send for its other callers: separate items.
- A recipient with no mobile number in the profile never sees shared rows: Orders fetches only with one
  (`src/screens/Orders/OrderHistory.tsx:193`). A separate item; the shared order still opens right after Accept.
- Design: `docs/plans/DESIGN-share-tickets.md`. Evidence (Figma nodes, probes, web legs, Greek copy):
  `docs/plans/NOTES-share-tickets.md`.

<!-- approver-page-end -->

Below this line is execution detail. Before you approve, read `## Exact wording`, the next section; the rest you do not
need.

## Exact wording
EN source strings, passed to `t()` with these named placeholders. **Reused** strings already exist in the app.

**Owner flow (S1)**
- Menu and step titles: `Send tickets` · `Step {current} of {total}` · `Select tickets` (reused) · `Share tickets`
- Step 1 Share card: `Share` (reused) ·
  `Send the ticket by email or link. It can be used as normal, but you keep managing it.`
- Step 1 Transfer card: `Transfer` · `Transfer the ticket to someone else. Once they accept, it’s theirs to use and manage.`
  · `Coming soon`
- Guest: `Sign in or create an account to send tickets.` · `Sign in` (reused)
- Step 2: `Select all` (reused) · `Continue` · `Cancel share`
- Step 3 intro, three parts with the middle one bold: `You’re sharing` · `1 ticket` / `{count} tickets` ·
  `It stays in your order, and you can cancel the share at any time.` /
  `They stay in your order, and you can cancel the share at any time.`
- Step 3 email: `Send by email` · `They’ll get an email to sign in and accept the tickets.` · `Email` (reused) · `or`
- Step 3 link: `Copy link` · `Copy the link and send it to anyone. The ticket goes to the first account that accepts it.`
- Field errors: `Enter an email address.` · `Enter a valid email address.` · `You can’t share tickets with yourself.`
- Generic error, inline: `Something went wrong. Please try again.` (new to Transifex: the app has it only as raw toast
  text, never through `t()`, `src/constants/toast.ts:14`)
- Snackbars: `Tickets shared. We’ve let them know.` · `Link copied.` · `Share cancelled.`
- Cancel confirm: `Are you sure you want to cancel this share? The person you shared it with will no longer have access to the ticket.`
  · `No` (reused) · `Yes, cancel`
- Labels: `Shared, not accepted yet` · `Shared with {name}`

**Recipient view and order list (S2)**
- `Shared by {name}` · `Tickets accepted.`
- `This link is no longer active` ·
  `The tickets may have already been accepted, the share may have been cancelled, or the event may have ended.`
- `Go to my orders` · `Try again` (reused)
- The PDF entry reuses `Share ticket` / `Share tickets separately`

**Accept screen (S3)**
- `Tickets shared with you`
- `{name} shared these tickets with you. Sign in or create an account to accept them.`
- `{name} shared these tickets with you. Once you accept, you’ll find them in your orders.`
- `Sign in to accept` · `Accept` · `Sign in or create an account to accept the tickets.`
- Figma-only, with no web Greek: `Back to homepage` · `Tickets waiting for you`
- `Almost there`
- `You’re signed in as {me}. {name} sent these tickets to {masked}. Sign out, then sign in with that email to accept them.`
- `Sign out` (reused)
- `This link is for someone else`
- `You shared these tickets with someone else. You can manage the share from your order.`
- `Go to my orders` · `Browse events`
- Inactive notice: the same two strings as the recipient view

Apostrophes are U+2019, as on the web. The Greek for all 49 new strings except the two Figma-only ones is in the notes
file.

## Acceptance detail
Blocks 2-5: tsc (block 2), eslint (block 3), prettier (block 4), wiring (block 5). The per-file numbers are the
4dd29485 baselines in Phase 1's table. Block 2's floor (400) catches a tsc that died early: of the 519 baseline errors,
only 31 sit in files this plan modifies. Block 5's last ten lines (flag in the owner entry, no navigation import in the
sheet, the recipient seams, the two-site polling guard, no suppression comments) were dry-run on 2026-11-23 against a
fixture tree carrying each string (exit 0) and one with each string removed or the banned text added (exit 1).
The pressure round of 2026-11-23 added to block 2's map four then unmodified files that consume a changed interface
(`OrderDetailsScreen.tsx` 3, `GovBarcode.tsx` 1, `OrderHistory.tsx` 7, `useOrdersStore.ts` 2, measured at 4dd29485),
since S2's typing fixes lower the total and would otherwise hide new errors there under the 519 ceiling. It also
tightened the flag line to the exact default (the owner's "Default true" later made it `share_tickets_enabled: true`,
so a forgotten local `false` from V1 fails), made the
`contentId` negative case-insensitive (it now catches `setContentId`), and added the consumer greps, the three size
ceilings (HEAD 740, 500 and 220 lines plus each brief's allowance) and the suppression check over the diff of modified
files (the line before it fails when the base commit is missing, so an empty diff cannot pass by accident). Each new
line exited 0 on a fixture carrying its string and 1 with the string removed, the banned text added or a line too
many; the diff check ran in a scratch clone (0 clean, 1 with an added `eslint-disable` or `@ts-expect-error`). The map
exited 0 on the real 4dd29485 output and 1 with one more `OrderHistory.tsx` or `useOrdersStore.ts` error.
The owner-answer fold of 2026-11-23 added `sharedOrderState` (builder and contract) to blocks 1-4, `ItemCard.tsx` to
blocks 2 and 3 (tsc 0, eslint 0) and `OrderDetailsScreen.tsx` to block 3 (eslint 7, it is now modified), and to block
5 the builder's consumer grep, the guard at all three owner write sites (tickets, status, details), the `isHighlighted` hand-off and a 427-line
ceiling on `OrderDetailsScreen.tsx` (421 plus S2's 6). Each changed line's good and broken dry run is in the notes,
"Owner-answer folds".

### Acceptance
```sh
T=$(mktemp "${TMPDIR:-/tmp}/share-tsc.XXXXXX") && [ -n "$T" ] || exit 1
rc=0; node_modules/.bin/tsc --noEmit -p tsconfig.json > "$T" || rc=$?; test "$rc" -le 2
[ "$(rg -c 'error TS' "$T")" -le 519 ]
[ "$(rg -c 'error TS' "$T")" -ge 400 ]
rc=0; rg -q '^(src/(components/icons/SendTicketsIcon|api/ticketShares|types/ticketShares|mappings/getTicketShares|helpers/(ticketShareRules|shareTicketsFlag)|store/useShareInviteStore|navigation/(shareInviteDeepLink|sharedOrderState)|utils/sharedTicketFiles|screens/(SharedOrder|ShareInvite|OrderDetails/sendTickets)/|screens/OrderDetails/SharedOrderContext)|__tests__/(ticketSharesApi|ticketSharesMapping|shareRules|orderHistoryShared|sharedOrderState)\.test)' "$T" || rc=$?; test "$rc" -eq 1
node -e "const f=require('fs').readFileSync(process.argv[1],'utf8').split('\n');const b={'src/screens/OrderDetails/TicketCard.tsx':1,'src/screens/OrderDetails/ExportTickets.tsx':2,'src/mappings/getOrderHistory.ts':12,'src/screens/Orders/OrderHistoryCard.tsx':4,'src/screens/Orders/OrderHeader.tsx':7,'src/screens/OrderDetails/WalletButtons.tsx':1,'src/screens/OrderDetails/OrderDetailsHeader.tsx':1,'src/constants/routes.ts':0,'src/hooks/useRemoteConfig.ts':0,'src/api/index.ts':0,'src/screens/OrderDetails/ManageOrder.tsx':0,'src/screens/OrderDetails/MoreInfoSection.tsx':0,'src/screens/OrderDetails/TicketTitle.tsx':0,'src/screens/OrderDetails/TicketCarousel.tsx':0,'src/components/ItemCard.tsx':0,'src/utils/pdfHelpers.ts':0,'src/types/orders.ts':0,'src/api/orders.ts':0,'src/screens/OrderDetails/OrderDetails.tsx':0,'src/utils/walletPasses.ts':0,'src/navigation/OrdersStack.tsx':0,'src/navigation/HomeStack.tsx':0,'src/store/index.ts':0,'src/screens/OrderDetails/hooks/useOrderPolling.ts':0,'src/screens/OrderDetails/OrderDetailsScreen.tsx':3,'src/screens/OrderDetails/GovBarcode.tsx':1,'src/screens/Orders/OrderHistory.tsx':7,'src/store/useOrdersStore.ts':2};const bad=Object.entries(b).filter(([p,n])=>f.filter(l=>l.startsWith(p+'(')).length>n);process.exit(bad.length?1:0)" "$T"
```
```sh
node_modules/.bin/eslint --max-warnings 0 src/components/icons/SendTicketsIcon.tsx src/api/ticketShares.ts src/types/ticketShares.ts src/mappings/getTicketShares.ts src/helpers/ticketShareRules.ts src/helpers/shareTicketsFlag.ts src/store/useShareInviteStore.ts src/navigation/shareInviteDeepLink.ts src/navigation/sharedOrderState.ts src/utils/sharedTicketFiles.ts src/screens/OrderDetails/SharedOrderContext.tsx src/screens/OrderDetails/sendTickets src/screens/SharedOrder src/screens/ShareInvite __tests__/ticketSharesApi.test.ts __tests__/ticketSharesMapping.test.ts __tests__/shareRules.test.ts __tests__/orderHistoryShared.test.ts __tests__/sharedOrderState.test.ts
node -e "const {ESLint}=require('eslint');const p=require('path');const b={'src/screens/OrderDetails/ManageOrder.tsx':1,'src/utils/pdfHelpers.ts':1,'src/mappings/getOrderHistory.ts':2,'src/screens/OrderDetails/OrderDetailsHeader.tsx':1,'src/navigation/OrdersStack.tsx':1,'src/constants/routes.ts':0,'src/hooks/useRemoteConfig.ts':0,'src/api/index.ts':0,'src/screens/OrderDetails/MoreInfoSection.tsx':0,'src/screens/OrderDetails/TicketTitle.tsx':0,'src/screens/OrderDetails/TicketCarousel.tsx':0,'src/screens/OrderDetails/TicketCard.tsx':0,'src/screens/OrderDetails/ExportTickets.tsx':0,'src/types/orders.ts':0,'src/api/orders.ts':0,'src/screens/Orders/OrderHistoryCard.tsx':0,'src/screens/Orders/OrderHeader.tsx':0,'src/screens/OrderDetails/OrderDetails.tsx':0,'src/screens/OrderDetails/WalletButtons.tsx':0,'src/utils/walletPasses.ts':0,'src/navigation/linking.js':0,'src/navigation/HomeStack.tsx':0,'__tests__/linking.test.js':0,'src/store/index.ts':0,'src/screens/OrderDetails/hooks/useOrderPolling.ts':1,'src/components/ItemCard.tsx':0,'src/screens/OrderDetails/OrderDetailsScreen.tsx':7};new ESLint().lintFiles(Object.keys(b)).then(r=>process.exit(r.length===27&&r.every(x=>x.errorCount<=b[p.relative(process.cwd(),x.filePath).split(p.sep).join('/')])?0:1))"
```
```sh
node_modules/.bin/prettier --check --end-of-line auto src/components/icons/SendTicketsIcon.tsx src/api/ticketShares.ts src/types/ticketShares.ts src/mappings/getTicketShares.ts src/helpers/ticketShareRules.ts src/helpers/shareTicketsFlag.ts src/store/useShareInviteStore.ts src/navigation/shareInviteDeepLink.ts src/navigation/sharedOrderState.ts src/utils/sharedTicketFiles.ts src/screens/OrderDetails/SharedOrderContext.tsx "src/screens/OrderDetails/sendTickets/**/*.{ts,tsx}" "src/screens/SharedOrder/**/*.{ts,tsx}" "src/screens/ShareInvite/**/*.{ts,tsx}" __tests__/ticketSharesApi.test.ts __tests__/ticketSharesMapping.test.ts __tests__/shareRules.test.ts __tests__/orderHistoryShared.test.ts __tests__/sharedOrderState.test.ts
```
```sh
rg -q "<SendTicketsFlow" src/screens/OrderDetails/ManageOrder.tsx
rg -q "useShareStatus\(contentId" src/screens/OrderDetails/MoreInfoSection.tsx
rg -q "name=\{SHARE_ROUTES\.SHARED_ORDER\}" src/navigation/OrdersStack.tsx
rg -q "name=\{SHARE_ROUTES\.SHARE_INVITE\}" src/navigation/HomeStack.tsx
rg -q "getShareInviteState\(path" src/navigation/linking.js
rg -q 'android:pathPattern="/share/\.\*"' android/app/src/main/AndroidManifest.xml
rg -q 'android:pathPattern="/\.\./share/\.\*"' android/app/src/main/AndroidManifest.xml
rg -q "includeShared" src/api/orders.ts
rg -q "isShareTicketsEnabled\(\)" src/api/orders.ts
rg -q "getSharedShareId\(" src/screens/Orders/OrderHistoryCard.tsx
rg -q "order\.isShared \? order\.id" src/screens/Orders/OrderHistoryCard.tsx
rg -q "addSharedPassToGooglePay\(" src/screens/OrderDetails/WalletButtons.tsx
rg -q "getSharedTickets\(" src/screens/SharedOrder
rg -q "acceptInvite\(" src/screens/ShareInvite
rg -q "buildOpenSharedOrderState\(" src/screens/ShareInvite
rg -q "share_tickets_enabled: true" src/hooks/useRemoteConfig.ts
rc=0; rg -q -i "contentid" src/screens/SharedOrder src/screens/ShareInvite src/utils/sharedTicketFiles.ts || rc=$?; test "$rc" -eq 1
rc=0; rg -q "formatApiErrorParams" src/api/ticketShares.ts src/screens/OrderDetails/sendTickets src/screens/SharedOrder src/screens/ShareInvite src/utils/sharedTicketFiles.ts src/utils/walletPasses.ts || rc=$?; test "$rc" -eq 1
rg -q "isShareTicketsEnabled\(\)" src/screens/OrderDetails/sendTickets/useShareStatus.ts
rg -q "isShareTicketsEnabled\(\)" src/screens/OrderDetails/ManageOrder.tsx
rc=0; rg -q "@react-navigation" src/screens/OrderDetails/sendTickets src/screens/OrderDetails/ManageOrder.tsx src/screens/OrderDetails/ExportTickets.tsx --glob '!useShareStatus.ts' || rc=$?; test "$rc" -eq 1
rg -q "<SharedOrderProvider" src/screens/SharedOrder/SharedOrderScreen.tsx
rg -U -q "<MoreInfoSection[^>]*shareId=\{shareId\}" src/screens/SharedOrder/SharedOrderScreen.tsx
rg -q "addSharedPassToAppleWallet\(" src/screens/OrderDetails/WalletButtons.tsx
rg -q "useSharedOrder\(" src/screens/OrderDetails/OrderDetails.tsx
[ "$(rg -c "useOrdersStore\.getState\(\)\.contentId !== contentId" src/screens/OrderDetails/hooks/useOrderPolling.ts)" -ge 2 ]
rg -U -q 'getOrderTickets\(contentId\)\.then\(mapOrderTickets\),\s*onSuccess: \(data\) => \{\s*if \(useOrdersStore\.getState\(\)\.contentId !== contentId && !navigation\.isFocused\(\)\) return;' src/screens/OrderDetails/OrderDetailsScreen.tsx
rg -U -q 'getOrderStatus\(contentId\)\.then\(mapOrderStatus\),\s*onSuccess: \(data\) => \{\s*if \(useOrdersStore\.getState\(\)\.contentId !== contentId && !navigation\.isFocused\(\)\) return;' src/screens/OrderDetails/OrderDetailsScreen.tsx
rg -U -q 'getOrderDetails\(contentId\)\.then\(mapOrderDetails\),\s*onSuccess: \(data\) => \{\s*if \(useOrdersStore\.getState\(\)\.contentId !== contentId && !navigation\.isFocused\(\)\) return;' src/screens/OrderDetails/OrderDetailsScreen.tsx
# superseded by PLAN-preview-fixes-3-ticket-card: rg -q "isHighlighted=\{" src/screens/OrderDetails/TicketCarousel.tsx
# superseded by PLAN-preview-fixes-3-ticket-card: rg -q "isHighlighted=\{isHighlighted\}" src/screens/OrderDetails/TicketCard.tsx
rg -q "SendTicketsIcon" src/screens/OrderDetails/ManageOrder.tsx
rg -q "downloadAndShareSharedTickets\(" src/screens/OrderDetails/ExportTickets.tsx
rg -q "downloadAndSaveSharedTickets\(" src/screens/OrderDetails/ExportTickets.tsx
rg -q "shareId=\{shareId\}" src/screens/OrderDetails/ManageOrder.tsx
rg -q "shareId=\{shareId\}" src/screens/OrderDetails/MoreInfoSection.tsx
rg -q "getShareFileRequest\(" src/utils/walletPasses.ts
rg -q "getShareFileRequest\(" src/utils/sharedTicketFiles.ts
rg -q "forceShareTokenRefresh\(" src/utils/walletPasses.ts
rg -q "forceShareTokenRefresh\(" src/utils/sharedTicketFiles.ts
rg -q "<SharedOrderNotice" src/screens/SharedOrder/SharedOrderScreen.tsx
rg -q "useShareInvite\(" src/screens/ShareInvite/ShareInviteScreen.tsx
rg -q "<ShareInviteNotice" src/screens/ShareInvite/ShareInviteScreen.tsx
rg -q "<ShareInviteCard" src/screens/ShareInvite/ShareInviteScreen.tsx
rg -q "<ShareLabel" src/screens/OrderDetails/TicketTitle.tsx
# superseded by PLAN-preview-fixes-3-ticket-card: rg -q "useOwnerLabel\(" src/screens/OrderDetails/TicketTitle.tsx
rg -q "useShareInviteStore" src/store/index.ts
rg -q "ShareApiError" src/api/index.ts
rc=0; rg -q "@react-navigation" src/screens/ShareInvite/ShareInviteNotice.tsx || rc=$?; test "$rc" -eq 1
[ "$(wc -l < src/navigation/linking.js)" -le 746 ]
[ "$(wc -l < src/utils/pdfHelpers.ts)" -le 510 ]
[ "$(wc -l < src/screens/OrderDetails/TicketCard.tsx)" -le 224 ]
[ "$(wc -l < src/screens/OrderDetails/OrderDetailsScreen.tsx)" -le 427 ]
git rev-parse -q --verify "4dd29485^{commit}" >/dev/null
rc=0; git diff 4dd29485 -- src __tests__ | rg -q '^\+.*(@ts-ignore|@ts-expect-error|@ts-nocheck|eslint-disable)' || rc=$?; test "$rc" -eq 1
rc=0; rg -q "@ts-ignore|@ts-expect-error|@ts-nocheck|eslint-disable" src/components/icons/SendTicketsIcon.tsx src/api/ticketShares.ts src/types/ticketShares.ts src/mappings/getTicketShares.ts src/helpers/ticketShareRules.ts src/helpers/shareTicketsFlag.ts src/store/useShareInviteStore.ts src/navigation/shareInviteDeepLink.ts src/navigation/sharedOrderState.ts src/utils/sharedTicketFiles.ts src/screens/OrderDetails/SharedOrderContext.tsx src/screens/OrderDetails/sendTickets src/screens/SharedOrder src/screens/ShareInvite || rc=$?; test "$rc" -eq 1
```

## Phase 1 — Implementation
### Baseline (observed at 4dd29485)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest (kept suites) | `jest __tests__/linking.test.js __tests__/mapOrderDetails.test.ts __tests__/leaveToHomeState.test.ts` | worktree, Windows Git Bash | rc 0; 3 suites, 21 tests passed |
| tsc | `node_modules/.bin/tsc --noEmit -p tsconfig.json` | worktree | rc 2; 519 `error TS` lines; per-file counts as block 2 |
| eslint (modified files) | `ESLint().lintFiles([...27 files])` | worktree | 7 files carry errors (block 3 map): `OrderDetailsScreen.tsx` 7 (six `react-hooks/exhaustive-deps`, one `no-unused-vars`), `getOrderHistory.ts` 2, and 1 each in `ManageOrder.tsx`, `pdfHelpers.ts`, `OrderDetailsHeader.tsx`, `OrdersStack.tsx`, `useOrderPolling.ts`; the other 20 carry 0. Re-measured 2026-11-23, `ItemCard.tsx` and `OrderDetailsScreen.tsx` on the owner-answer fold |
| prettier | `prettier --check --end-of-line auto src/navigation/linkOrderDeepLink.ts` | worktree | 2.8.8; rc 0. Without the flag rc 1: `core.autocrlf=true` checks files out with CRLF |
| wiring (block 5, before the pressure round added 23 lines) | each of its 26 lines in `bash -c` | worktree, 2026-11-23 | every line non-zero: rc 1, or rc 2 where a new file is missing; red by construction |

`yarn test`, `yarn lint` and whole-repo tsc are red at HEAD for reasons outside this plan
(→ knowledge:concerns.md#all-three-repo-gates-tsc-eslint-jest-are-red-at-head-264e9d80--scope-any-plans-gate-to-the-files-it-writes).
The blocks are therefore narrowed to the files this plan writes; the coverage given up is the unrelated red suites.

### Step 1 — contracts, red (main agent; implement nothing)
Write the six contract files below and run block 1. Expect every new test red: the modules are missing and
`linking.test.js` is extended. Record the red output in the notes.

| File | Tests (binding names) | Mutation that must turn it red |
| --- | --- | --- |
| `__tests__/ticketSharesApi.test.ts` | `sends the bearer token, no x-csrf and no cookie on an owner call` · `sends lang el for Greek and en for every other app language` · `sends X-Share-Token only on the invite routes` (also asserts every function's method, path and body, S0 step 4 table) · `rejects a 2xx answer that is not an object` · `omits Authorization when signed out` · `posts ticket ids as numbers with the channel and email` · `refreshes the token once and retries once on 403 32000` (the retry carries the refreshed token) · `gives up after a second 403 32000 with code 32000` · `maps a 422 errorCode to ShareApiError.code and errorCode 0 to null` · `reads the Google wallet url from a bearer call` · `never routes through NativeHttpClient on Android` | drop `withCredentials:false`; send `lang` from the raw code; retry twice; retry with the pre-refresh header; drop the 2xx object guard; call `httpClient` |
| `__tests__/ticketSharesMapping.test.ts` | `parses share status with string ticket ids` · `treats a missing tickets list as empty` · `parses an inactive invite with no event` · `parses a live invite with the masked email for otherAccount` · `blanks contentId on every shared ticket` · `maps the shared order through the order-details mapper and keeps sharedBy` · `rejects a Google wallet url that is not https` · `keeps only share error codes 32000-32011` | keep the zero GUID; keep `errorCode` 0 |
| `__tests__/shareRules.test.ts` | `validates email: trims, empty, format, ok` · `offers Send tickets when canShare or reason guest only` · `skips step 2 for one available ticket and counts steps` · `starts at guest when not signed in` · `maps email errors 32004-32006 to the field and the rest to generic` · `maps accept failures to inactive, reload or error` · `builds owner labels only for pending and accepted, never on a cancelled ticket` · `reads the shareId from a shared order path` · `reads the flag as on until Remote Config has a value` (source `static` reads on; `remote` with `false` reads off) | skip step 2 for one pending ticket; label a `CN` ticket; read the flag with `asBoolean()` alone |
| `__tests__/orderHistoryShared.test.ts` | `marks shared rows and keeps sharedBy verbatim` · `treats a missing isShared as false` · `keeps an owned and a shared row with the same orderId` | key shared rows by `orderId` |
| `__tests__/sharedOrderState.test.ts` | `puts a fresh Orders under the shared order in OrdersStack` (OrdersStack routes are `Orders` with no key, then `SharedOrderScreen` with `{ shareId, justAccepted: true }`, index 1, tab params dropped) · `keeps every other tab route and key` (root, App and tab keys and index kept; every other tab route is the same object) | reuse the old Orders route; rebuild a sibling tab |
| `__tests__/linking.test.js` (new `describe('share invite links')`) | `routes /share/<token> to the invite screen with no token in params` · `routes the /en/ prefixed link` · `stores the lower-cased token for the invite screen` · `ignores a token that is not 64 hex characters` · `opens the browser and routes to Home when the flag is off` · `opens the invite over the existing Home without resetting HomeStack` | put the token in params; drop the flag check; drop the HomeStack `initialRouteName` |

The signatures these tests import are pinned in S0's brief, block "Interfaces you produce, verbatim". That is the
contract S1-S3 build on.

**Mocks the contract files declare.** jest's preset transforms no `react-native-config`, `@react-native-firebase/*` or
`react-native-inappbrowser-reborn` source (`node_modules/react-native/jest-preset.js:25-27`), and each ships ESM, so a
real load fails the suite with a SyntaxError that looks like the expected red. Each red must be the intended failure
(a missing module or a failed assertion), never a SyntaxError from this chain.
- `ticketSharesApi.test.ts` mocks `axios`, `react-native-config` (`BASE_URL_HOME_API`), `'../src/store'` (`useAuthStore`,
  `useUserStore`), `'../src/api/tokenRefreshManager'`, `'../src/helpers/analyticsHelper'`, `'../src/api/NativeHttpClient'`
  and `'../src/api/httpClient'`. These are S0's mocked import specifiers (S0 brief, "What exists today"); the
  `tokenRefreshManager` factory returns all five functions S0 imports (`waitForRefresh`, `isCurrentlyRefreshing`,
  `getRefreshPromise`, `setRefreshing`, `setRefreshPromise`), or a missing one is a `TypeError` S0 cannot fix. The store
  mock holds `tokens: { accessToken, accessTokenExpirationDate: <an ISO date a day ahead> }`, so the one-minute
  pre-check never fires, and its `refresh` mock writes a new `accessToken` into the mocked state, so the retry test can
  assert the second call's `Authorization`. Both `httpClient` and `NativeHttpClient` are mocked, so the Android test
  asserts that neither mock is called and `axios.request` is; it sets `Platform.OS = 'android'` inside the
  `jest.isolateModules` callback, before requiring `ticketShares`, because jest's default platform is iOS
  (`jest-preset.js:15`).
- `ticketSharesMapping.test.ts` and `shareRules.test.ts` import only the parsers, the rules, the order-details mapper
  and (`shareRules` only) `isShareTicketsEnabled`. The flag test lives in `shareRules.test.ts`, not a seventh file:
  that file factory-mocks `@react-native-firebase/remote-config` as
  `{ __esModule: true, default: () => ({ getValue: mockGetValue }) }`, the real ESM entry never loads, and no rules
  module imports Remote Config, so the other eight tests are untouched (prototyped in a scratch clone: 9 passed, and
  1 failed with `asBoolean()` alone).
- `sharedOrderState.test.ts` imports only the builder, which imports only `src/constants/routes.ts`. It builds its
  fixtures as `__tests__/leaveToHomeState.test.ts:18-61` does.
- `orderHistoryShared.test.ts` mocks `'../src/store'`: `getOrderHistory.ts:5` imports the `@store` barrel, whose chain
  reaches `react-native-config` and Firebase analytics.
- The `linking.test.js` share block mocks `'../src/helpers/shareTicketsFlag'` and `react-native-inappbrowser-reborn`,
  and clears the invite store's token in `beforeEach`, importing the store from `'../src/store/useShareInviteStore'`,
  never the `'../src/store'` barrel, whose chain fails the whole suite at load (the `orderHistoryShared` bullet above). Test 6 asserts at the HomeStack level of
  `getActionFromState(state, linking.config)`: `type` is `NAVIGATE`, `payload.params.params.screen` is
  `ShareInviteScreen`, `payload.params.params.initial` is `false`, and `payload.params.params.state` is `undefined`
  (`toBeUndefined()`, never `not.toHaveProperty`: `getActionFromState.tsx:89-94` always writes a `state` key, and
  without `initialRouteName` the state lands at that same level, `:107-108`).

Also in this step: export the "Send tickets" paper-plane glyph from the Figma Manage menu (file
`NygfMfTust1UWs30vX3qgU`, section `9127:15490`) as path data into `src/components/icons/SendTicketsIcon.tsx`. Write it
as an inline `react-native-svg` component with `<Svg>` and `<Path>`, as `src/screens/LinkOrder/LinkOrderBackground.tsx`
does; `MoreIcons` has no such glyph. Use path data only, never a raster export
(→ knowledge:mistakes/figma-export-opaque-icon.md).

### Step 2 — foundation
S0 implements the foundation to `docs/plans/briefs/share-tickets/phase-1/s0-foundation.md`. Done when the api, mapping
and rules contracts are green; the history, linking and `sharedOrderState` contracts stay red for S2 and S3.

### Step 3 — workers, one message
- S1: `docs/plans/briefs/share-tickets/phase-1/s1-owner-flow.md`.
- S2: `docs/plans/briefs/share-tickets/phase-1/s2-recipient-view.md`.
- S3: `docs/plans/briefs/share-tickets/phase-1/s3-accept-flow.md`.

### Step 4 — integrate
Absorb the reports, run blocks 1-5 once over the merged tree, and fix in the owning file. Phase 1 is done when all five
are green.

## Phase 2 — Verification
1. Re-run blocks 1-5. Wiring: block 5's consumer greps, for example
   `rg -q "<SendTicketsFlow" src/screens/OrderDetails/ManageOrder.tsx`, plus block 5's negative hygiene greps.
2. Run step 3's device checks first, so a fix they force is in the reviewed diff. Then spawn one read-only
   `code-reviewer` over the diff. It checks D1/D14 hygiene (token and contentId), the wiring,
   Figma fidelity against the notes' frame list, and the gates. Fix every finding, re-run, then run one confirming review.
3. Device checks, Samsung `RFGL517Q14Y`, debug build. The flag is on by default; only V1 forces it off:
   - Debug builds never verify App Links (→ knowledge:concerns.md#debug-builds-never-verify-android-app-links). First
     run `adb shell pm set-app-links-user-selection --user cur --package com.more.morecom true www.more.com more.com`,
     or use `morecom://share/<64 hex>` for the same checks.
   - V1, flag off. Force it off with a Firebase console condition for the test device or, only if the console does
     not define the key, a local uncommitted `share_tickets_enabled: false` default. Revert that edit and re-run
     block 5 before the review: its `share_tickets_enabled: true` line fails on a leftover `false`. Launch the app and
     wait on Home, so this launch has loaded config; until then every launch reads the flag on (D4). Orders and Order
     Details look unchanged, with no "Send tickets". Production has no share API, so the missing entry alone proves
     nothing: run `adb logcat -c`, open an owner Order Details, then `adb logcat -d | rg "_api/ticket-shares"` must
     print nothing (debug builds log every request, plan Risks). Then, with the app still running,
     `adb shell am start -a android.intent.action.VIEW -d https://www.more.com/share/<64 hex>` opens a Custom Tab
     inside the app, not the Chrome app.
   - V2, on the default (no console condition, no local edit): the same intent, cold and warm, opens the accept screen
     over Home. Production answers `invite/current` with 500 today (probe in the notes), so it shows the error state.
     Try again retries; Back to homepage and the hardware Back both land on Home with no visible Home reload. The
     owner's Order Details shows no "Send tickets", since the status fails to load. Orders still loads.
   - V3: the V2 intent with `https://more.com/en/share/<64 hex>` opens the accept screen too, which exercises the bare
     host and the `/../share/.*` pattern. (`pm get-app-links` proves nothing here: both hosts already sit in
     `autoVerify` filters at HEAD, `AndroidManifest.xml:61-67`.)
4. Knowledge, recorded through the guarded scripts:
   - `patterns.md`: the share client bypasses `httpClient` (D1); the token lives in memory (D12).
   - `concerns.md`: bare `more.com` blocks share links (U3).
   - `log.md`: one line.
   No README or user docs change. The feature ships on by default once www production serves the API (U6); the
   console flag is a kill switch only after a launch has loaded config (D4).
5. Commit at the end of the unit, after the confirming review: contracts; foundation; owner; recipient; accept and links;
   plan docs and knowledge.

## Phase 3 — Live verification (after U1 and U2)
Phase Necessity Test applied: Q1 yes. These legs need Phases 1-2 committed and a dev deploy outside this repo; nothing
else forces a split. Run on Android, plus iOS through `morecom://share/<token>` until U4 ships, in EN and EL, with
dev-identity tokens. Each leg ports a web leg; record the results in the notes. On iOS, first run D12's open probe:
the sign-in sheet, "Almost there" and both notices draw over the accept screen. If any stays hidden, stop and report
(D12 names the fallback).
Before P1, Wiring: re-run block 5 (`rg -q "getShareInviteState\(path" src/navigation/linking.js` and the rest) on the
commit you built. A red line means the build under test is not this branch.

| Leg | Ports | Expected |
| --- | --- | --- |
| P1 | L1, B1 | Owner sees "Send tickets"; a guest gets the sign-in prompt; a gov.gr order hides it |
| P2 | L2, B3 | Inline empty, invalid and own-email errors; the snackbar; tickets show "Shared, not accepted yet"; B gets the EL/EN email |
| P3 | L3 | A one-ticket order skips step 2 and reads "Step 1 of 2" |
| P4 | L4, B2 | Copy link: the clipboard holds `https://more.com[/en]/share/<hex>`; "Link copied."; no label |
| P5 | L5, B5, B8 | Guest → sign in → Accept → recipient view with the "Shared by" pill under the order number, "Tickets accepted." once, wallets (Google `{url}`), PDF of the shared tickets only, and Useful information loads |
| P6 | L6, L11 | Owner labels "Shared with B L."; B's Orders has one "Shared by" row that opens the recipient view; flag off hides it |
| P7 | L7 | Another account sees "Almost there" with the masked address; Sign out, then sign in as B, works |
| P8 | L8, L9 | Own link: "This link is for someone else"; a second link after acceptance: "no longer active" |
| P9 | L10 | Cancel share: confirm, "Share cancelled."; the recipient view then shows "no longer active" |
| P10 | B4, B6b | An expired token answers 403 32000; the client refreshes and retries once (proxy log) |
| P11 | L13, L14 | No token in Crashlytics, Clarity, analytics or a release logcat; no recipient request carries a contentId |
| P12 | D8, D12 | From Orders, open an owned order with delayed delivery (it polls), then open a share link and Accept. OrdersStack now holds a fresh Orders and the recipient view only: the owner order is gone, the recipient view still shows only its own tickets after 30 s, and Back lands on the Orders list with the tab bar. Home behind the accept screen kept its scroll position (no remount). |
| P13 | D8 | Open an owned order with delayed delivery from the Home tab's upcoming orders or a search, so it polls in HomeStack. Then open the recipient view from Orders. Switch tabs for 30 s. Each screen shows only its own tickets and QR codes, and the recipient's wallet buttons send only its own ticket ids (proxy log). This is the live check of the poll-tick and write-time guards. |

## Coverage

| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| O1: block 1 runs the five new contract files plus `linking`, `mapOrderDetails` and `leaveToHomeState`, and reports `Tests: 60 passed, 60 total` | Phase 1 / Main (red), S0, S2, S3 (green) | `__tests__/*` contracts; block 1 |
| O2: tsc stays at or under the 519 baseline, with no error in a new file and no per-file rise | Phase 1 / S0-S3 | block 2 |
| O3: eslint shows no problem in new files and no new error in modified files; prettier passes on new files | Phase 1 / S0-S3 | blocks 3-4 |
| O4: the Phase 2 device checks pass on the Samsung `RFGL517Q14Y`, debug build: the flag, the links and the accept screen's error state. The owner flow, the recipient view and the shared rows are first seen live in Phase 3. | Phase 2 / Main | V1-V3 |
| O5: the Phase 3 live checks pass on dev, once the dependencies below land | Phase 3 / Main | P1-P13 |
| Artifacts: share API, types, parsers, rules and flag | Phase 1 / S0 | `src/api/ticketShares.ts` and the four sibling files |
| Artifacts: invite store and recipient context | Phase 1 / S0 | `src/store/useShareInviteStore.ts`, `SharedOrderContext.tsx` |
| Artifacts: owner flow, recipient view, accept screen with its exit state | Phase 1 / S1, S2, S3 | `sendTickets/`, `SharedOrder/`, `ShareInvite/`, `sharedOrderState.ts` |
| Artifacts: link handler and PDF helper | Phase 1 / S3, S1 | `shareInviteDeepLink.ts`, `sharedTicketFiles.ts` |
| Artifacts: the Send tickets icon | Phase 1 / Main | `src/components/icons/SendTicketsIcon.tsx`; blocks 2-4, and block 5's `SendTicketsIcon` grep in `ManageOrder.tsx` |
| Wiring: `ManageOrder` mounts `<SendTicketsFlow`; `MoreInfoSection` calls `useShareStatus(` | Phase 1 / S1 | block 5 |
| Wiring: OrdersStack and HomeStack register the two routes | Phase 1 / S2, S3 | block 5 |
| Wiring: `linking.js` calls `getShareInviteState(path)`; the manifest carries `/share/.*` | Phase 1 / S3 | block 5 |
| Wiring: `getOrders` sends `includeShared`; `OrderHistoryCard` calls `getSharedShareId(` | Phase 1 / S2 | block 5 |
| Wiring: `WalletButtons` calls `addSharedPassToGooglePay(`; the accept screen calls `buildOpenSharedOrderState(` | Phase 1 / S2, S3 | block 5 |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- Transfer (shown only disabled), the promo modal, recipients filling holder details, sender notification on accept,
  Bulgarian copy, Teller (handoff §4).
- The iOS association file entries for `/share`, and serving the association files on bare `more.com` (www).
- Fixing `httpClient`'s Android double send for its existing callers.
- A neutral fallback for empty names (waits for your wording, both platforms).
- Merging with the ticket-holder feature on `release/1.6.0` (web D15 seam), at branch merge time.
- Shared rows for a recipient with no mobile number (owner, 2026-11-23: a known limit for now). Orders fetches only when
  the profile has one (`src/screens/Orders/OrderHistory.tsx:193`) and otherwise shows "Mobile number missing"
  (`:308-326`), so such a recipient never sees a shared row. A separate item will fetch shared rows without a mobile;
  the recipient still opens the shared order right after accepting, through the accept screen.
- A signed-in user whose token www rejects sees the guest prompt on the accept screen (owner, 2026-11-23: left as is).
  Signing in again forces a full login (`prompt: 'login'`, `src/api/auth.ts:56`).
