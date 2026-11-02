# Add: vending-machine order link screen (claim an order, then pay at the machine)

> status: approved
> scope: confirmed 2026-11-02 — "https://www.more.com/_api/orders/{orderContentId}/link-order and also a relevant deep
> link morecom://...."; "Leave to Home, no API call"; "Home tab"; "Dismissable; Confirm reopens it"
> deep link changed 2026-11-02 — "Can just the deep link be perhaps morecom://link-order/{contentId} instead?"

## Problem
A customer orders at a vending machine. The machine shows a link that carries the order's `contentId`. The app must show
the order, let the signed-in user claim it with `POST /_api/orders/{contentId}/link-user`, then tell them to pay at the
machine. Figma: "✅ Venting machine flow", node `7708:23388` (confirm, sign-in drawer, "You're almost done").

| Gap | Evidence |
| --- | --- |
| No link handler | `src/navigation/linking.js` `getStateFromPath` has no rule for `/_api/orders/{id}/link-order`; the default parser returns `undefined` for it (jest probe, 2026-11-02), so the app opens on whatever screen it last showed |
| No screen, no API call | `src/api/orderDetails.ts` has get-* calls, cancel and release only; nothing posts `link-user` |
| No Android filter | `android/app/src/main/AndroidManifest.xml` https filters cover tickets, tags, venues, artists, order-details, user/account and home only |
| Cost of doing nothing | The vending flow cannot ship |

## Goal
- **Observables**
  - O1: `node_modules/.bin/jest __tests__/linking.test.js` reports `Tests: 6 passed, 6 total`.
  - O2: On the attached Android device, the `morecom://` and `https://` link-order links open `LinkOrderScreen`; a
    guest sees the sign-in drawer; after sign-in, Confirm shows "You're almost done"; Done lands on Home.
  - O3: tsc reports no errors in new or touched files and no more than 526 in total; eslint reports no new errors in
    touched files and none in new files.
- **Artifacts**
  - A1: `src/screens/LinkOrder/` holds the screen, content view, tile, sign-in drawer and two hooks.
  - A2: `src/navigation/linkOrderDeepLink.ts` exports `getLinkOrderState`.
  - A3: `linkOrderToUser` in `src/api/orderDetails.ts` posts to `/_api/orders/{contentId}/link-user`.
  - A4: `assets/images/payment_3d.png` is the Figma card icon, used by the success state.
- **Wiring**
  - W1: `rg -q "getLinkOrderState\(path\)" src/navigation/linking.js`
  - W2: `rg -q "name=\{LINK_ORDER_ROUTES.LINK_ORDER\}" src/navigation/SearchStack.tsx`
  - W3: `rg -q "linkOrderToUser\(contentId\)" src/screens/LinkOrder/useLinkOrder.ts`
  - W4: `rg -qF 'android:pathPattern="/_api/orders/.*/link-order.*"' android/app/src/main/AndroidManifest.xml`
- BEFORE: at HEAD, O1's file does not exist, and W1-W4 each exit 1. After foundation step 5, O1 reports 3 failed and
  3 passed.

## What you are approving
- **Links accepted:** `https://{more.com, www.more.com, preview.more.com}/_api/orders/{contentId}/link-order` and
  `morecom://link-order/{contentId}`. `contentId` must be GUID-shaped, so it is safe to put in the POST URL; any other
  value falls through to the existing handlers.
- **Where it opens:** a new `LinkOrderScreen` in the Search tab, with the tab bar hidden. This is the same placement as
  `ReservationScreen`. The Orders tab is rejected because its `AuthenticatedNavigator` remounts on login and would drop
  the screen.
- **Data:** the existing `getOrderDetails` gives the name, date, venue, `totalTickets`, `totalProducts` and
  `outstandingAmount`. The existing `getOrderTickets` gives the event image (it already skips auth). No new GET
  endpoint.
- **Guest:** after the order loads, a dismissable "Add the order to your account" drawer opens. Pressing Confirm
  reopens it. After sign-in the drawer closes and the order reloads with the user's token.
- **Confirm:** `POST {BASE_URL_HOME_API}/_api/orders/{contentId}/link-user` with no body. `httpClient` attaches and
  refreshes the bearer token. Success shows the "You're almost done" state. Failure shows the existing
  "Something went wrong" toast and stays on the screen.
- **Not mine** and **Done:** reset to the Home tab with no API call.
- **Strings (English source, all via `t()`):** "Your tickets are almost here" · "Confirm that you placed this order
  to add your tickets to your account." · "Confirm" · "Not mine" · "Add the order to your account" · "Sign in or
  create an account to link your order to your account." · "Sign in" · "You're almost done" · "Return to the vending
  machine to proceed with the payment. Your tickets will appear in your Orders right after." · "Done". Figma's "You
  tickets" typo is fixed.
- **Needs from you at verification:** a GUID of a pending vending-machine order you are happy to link, and a test
  account to sign in with on the device.

`Yours to decide:` the price on the tile. Decided 2026-11-02, approved as written ("Approved."): `outstandingAmount`,
the amount still due, as `src/screens/OrderDetails/PendingWarning.tsx` shows for pending orders. The alternative was
`getOrderPayment().totalAmount`, one more bearer-only POST that may fail for guests. It would have changed one field in
`useLinkOrder.ts`.

```mermaid
sequenceDiagram
    actor U as User
    participant OS as Phone OS
    participant L as linking.js
    participant S as LinkOrderScreen
    participant API as www.more.com
    U->>OS: scan vending QR link
    OS->>L: open link-order URL
    L->>S: SearchStack, contentId
    S->>API: get-order-details and get-order-tickets
    alt guest
        S->>U: sign-in drawer
        U->>S: Sign in, OIDC
        S->>API: reload order with token
    end
    U->>S: Confirm
    S->>API: POST orders/contentId/link-user
    API-->>S: 2xx
    S->>U: You're almost done, Done goes Home
```

## Ownership and order
One phase. First the main agent lands the shared contract (route constant, API function, asset, contract tests). Then
S1 and S2 run in parallel. S2's `SearchStack.tsx` imports S1's screen at a pinned path, which is a compile-order
dependency only.

| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Main agent — foundation | — | `src/constants/routes.ts`, `src/api/orderDetails.ts`, `src/api/index.ts`, `assets/images/payment_3d.png`, `__tests__/linking.test.js` | `src/navigation/linking.js` | — |
| S1 — screen | `software-engineer` | `src/screens/LinkOrder/LinkOrderScreen.tsx`, `src/screens/LinkOrder/LinkOrderContent.tsx`, `src/screens/LinkOrder/LinkOrderTile.tsx`, `src/screens/LinkOrder/LinkOrderLoginPrompt.tsx`, `src/screens/LinkOrder/useLinkOrder.ts`, `src/screens/LinkOrder/useLinkOrderLogin.ts` | foundation files, `src/screens/Orders/*`, `src/screens/Reservation/*` | `docs/plans/briefs/vending-order-link/phase-1/s1-screen.md` |
| S2 — wiring | `software-engineer` | `src/navigation/linkOrderDeepLink.ts`, `src/navigation/linking.js`, `src/navigation/SearchStack.tsx`, `android/app/src/main/AndroidManifest.xml` | `src/constants/routes.ts`, `__tests__/linking.test.js` | `docs/plans/briefs/vending-order-link/phase-1/s2-wiring.md` |

NO FILE OVERLAP between subagents confirmed.

## Risks and stop conditions
- **Guest order load is unverified.** A guest's `getOrderDetails` sends `Bearer undefined`. The design copes: the drawer
  still opens if the load fails, and sign-in reloads the order. **Stop** if the signed-in load also fails for a fresh
  vending order, because that is a backend contract question.
- **Stop** if `link-user` answers 404 or 405 for a valid order. Report it; never guess another path.
- **iOS https** opens the app only after the web team adds `/_api/orders/*/link-order` to the AASA file on
  www.more.com, which is not in this repo. `morecom://` works without it.
- **Android debug builds** fail App Link verification, so the https smoke test passes the package explicitly.
- **First-run users** who have not finished onboarding land on onboarding and lose the link, like every deep link today.
- **Repo gates are red at HEAD** (tsc, eslint, `yarn test`; see concerns.md), so the gate is scoped per file.
- **Not ours:** uncommitted `android/settings.gradle` and `docs/knowledge/*` edits are already in the tree. Never
  stage them.

## Proof
Phase 2 runs the Acceptance blocks, a read-only `code-reviewer` pass (security, wiring, design fidelity), and the device
smoke test for O2.

### Acceptance
```sh
node_modules/.bin/jest __tests__/linking.test.js 2>&1 | rg -q "Tests:\s+6 passed, 6 total"
```
```sh
[ "$(node_modules/.bin/tsc --noEmit -p tsconfig.json | rg -c 'error TS')" -le 526 ]
rc=0; node_modules/.bin/tsc --noEmit -p tsconfig.json | rg -q '^src/(screens/LinkOrder/|navigation/(linkOrderDeepLink|SearchStack)|api/(orderDetails|index)\.ts|constants/routes\.ts)' || rc=$?; test "$rc" -eq 1
```
```sh
node_modules/.bin/eslint --max-warnings 0 src/screens/LinkOrder src/navigation/linkOrderDeepLink.ts src/navigation/linking.js src/constants/routes.ts src/api/index.ts __tests__/linking.test.js
node -e "const {ESLint}=require('eslint');new ESLint().lintFiles(['src/navigation/SearchStack.tsx']).then(r=>process.exit(r[0].errorCount<=2?0:1))"
node -e "const {ESLint}=require('eslint');new ESLint().lintFiles(['src/api/orderDetails.ts']).then(r=>process.exit(r[0].errorCount<=1?0:1))"
```
```sh
rg -q "getLinkOrderState\(path\)" src/navigation/linking.js
rg -q "name=\{LINK_ORDER_ROUTES.LINK_ORDER\}" src/navigation/SearchStack.tsx
rg -q "linkOrderToUser\(contentId\)" src/screens/LinkOrder/useLinkOrder.ts
rg -qF 'android:pathPattern="/_api/orders/.*/link-order.*"' android/app/src/main/AndroidManifest.xml
rg -q "/_api/orders/\$\{encodeURIComponent\(contentId\)\}/link-user" src/api/orderDetails.ts
test -s assets/images/payment_3d.png
rg -q "payment_3d\.png" src/screens/LinkOrder
```

## Left out, and references
- Transifex push and Greek copy are your step (`yarn tx-push` needs the TX token and secret); see `## Out of scope`.
- The AASA path for iOS universal links belongs to the web team.
- Deferred deep links (app not installed, or first run) are not covered.
- Backend error codes for "already linked" or "expired" are not mapped; they show the generic error toast.

<!-- approver-page-end -->

## Phase 1 — Implementation

### Baseline (observed at 4b397576)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| tsc, whole repo | `node_modules/.bin/tsc --noEmit -p tsconfig.json` | main checkout, Windows Git Bash | exit 2, 526 `error TS` lines |
| tsc, touched files | same, filtered by the Acceptance pattern | same | 0 lines (`SearchStack.tsx`, `routes.ts`, `orderDetails.ts`, `index.ts`) |
| eslint, touched files | `node_modules/.bin/eslint <file>` | same | `SearchStack.tsx` 2 errors; `orderDetails.ts` 1 error; `linking.js`, `routes.ts`, `index.ts` 0 errors, 0 warnings |
| jest on `linking.js` | scratch test, `jest --rootDir . --roots <scratch>` | same | PASS: `linking.js` loads under the react-native preset; the default parser returns `undefined` for `/_api/orders/../link-order`; the order-details handler returns EventDetails |
| criteria dry runs | Acceptance counts against fixtures | same | jest count: good fixture 0, `1 failed, 5 passed` fixture 1. eslint `<=2` on SearchStack 0, `<=1` 1, missing file 1. tsc file pattern: HEAD 0 matches, fixture `src/screens/LinkOrder/...: error TS2322` matches |
| jest, whole repo | `yarn test` | — | red at HEAD (`__tests__/App.test.tsx`, netinfo mock, see concerns.md). Excluded: the gate runs only `__tests__/linking.test.js`, so a red App smoke test is not graded |

Whole-repo tsc and eslint are replaced by per-file counts. Coverage given up: defects in files this plan does not touch.

### Foundation (main agent, before spawning)
1. `src/constants/routes.ts`: after `RESERVATION_ROUTES`, add
   `export const LINK_ORDER_ROUTES = { LINK_ORDER: 'LinkOrderScreen' };` in the file's multi-line object style.
2. `src/api/orderDetails.ts` (351 lines; about 370 after the change): after `getOrderStatus`, add `linkOrderToUser`. It
   mirrors `getOrderProducts`: reads `accessToken` from `useAuthStore`, then
   `httpClient.post(\`${Config.BASE_URL_HOME_API}/_api/orders/${encodeURIComponent(contentId)}/link-user\`, undefined,
   { headers: { Authorization: \`Bearer ${accessToken}\` } })`, returns `Promise<void>`, and has the same
   `console.error('[OrderDetails API] Error linking order to user:', …)` + rethrow catch. JSDoc
   `Endpoint: POST /_api/orders/{contentId}/link-user`.
3. `src/api/index.ts`: add `linkOrderToUser` to the `./orderDetails` import list and to the export list.
4. Asset: call Figma `get_design_context` on node `7729:56461`, then download the image for node `7734:56551`
   ("Icons 3d-4 1") with `curl -f -L -o assets/images/payment_3d.png <url>`. Read the file to confirm it is the purple
   card icon and non-empty. Leave no Figma URL in the code.
5. `__tests__/linking.test.js`: the six contract tests named in S2's brief, `## Tests`. Run them before spawning:
   expect the three `resolves`/`accepts` tests red and the other three green. Record it.

### Workers
- S1 builds the screen: `docs/plans/briefs/vending-order-link/phase-1/s1-screen.md`.
- S2 wires the link, the stack and Android: `docs/plans/briefs/vending-order-link/phase-1/s2-wiring.md`.

## Phase 2 — Verification
1. Run every Acceptance block. All must exit 0. That includes the Wiring legs W1-W4 (`rg -q "getLinkOrderState\(path\)"
   src/navigation/linking.js` and the other three), which prove the handler, the stack screen, the API call and the
   Android filter are reachable.
2. Spawn a read-only `code-reviewer` over the diff. Focus: contentId validation and encoding, the auth header, effect
   loops in the hooks, and the 50-line function and 400-line file caps. Fix every finding, re-run step 1, and run a
   final review round.
3. Device smoke test (O2), on device `192.168.106.146:5555` (Android 13; the app is not installed yet):
   `yarn start`, then `yarn android --deviceId 192.168.106.146:5555`. Finish onboarding as a guest. Then:
   - `adb -s 192.168.106.146:5555 shell am start -W -a android.intent.action.VIEW -d "morecom://link-order/<id>" com.more.morecom`
     → the confirm screen with the drawer. Take a screenshot (`adb exec-out screencap -p`) into the scratchpad.
   - Dismiss the drawer, press Confirm, and see the drawer again. Press Not mine and land on Home. Re-open the link.
   - Sign in: the user types the credentials. The drawer closes and the order reloads.
   - Confirm → "You're almost done"; `adb logcat` shows no link-user error. Done → Home; the Search tab shows its root.
   - `adb … shell am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d "https://www.more.com/_api/orders/<id>/link-order" com.more.morecom`
     → the screen opens.
4. Knowledge: in `entry-points.md`, add the link-order handler. In `patterns.md`, record the decision to put the screen
   in SearchStack rather than OrdersStack, and why. In `concerns.md`, record that `linking.js` is 737 lines, over the
   cap and missing from the oversize list. Add one `log.md` entry.
5. Render-verify this plan's sequence diagram. It was not rendered at approval: the planning session was not allowed
   to download a Mermaid renderer. Fix any syntax error in place.
6. Commits on `release/1.5`, grouped at the end: API + route constant; the screen + asset; wiring + manifest + contract
   test; knowledge.

## Coverage

| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| O1: `node_modules/.bin/jest __tests__/linking.test.js` reports `Tests: 6 passed, 6 total`. | Phase 1 / main (tests) + S2 (handler) | `__tests__/linking.test.js`, `src/navigation/linkOrderDeepLink.ts` |
| O2: On the attached Android device, the `morecom://` and `https://` link-order links open `LinkOrderScreen`; a guest sees the sign-in drawer; after sign-in, Confirm shows "You're almost done"; Done lands on Home. | Phase 1 / S1 + S2; checked in Phase 2 | `src/screens/LinkOrder/*`, `AndroidManifest.xml`; Phase 2 step 3 |
| O3: tsc reports no errors in new or touched files and no more than 526 in total; eslint reports no new errors in touched files and none in new files. | Phase 1 / all owners | Acceptance tsc and eslint blocks |
| A1: `src/screens/LinkOrder/` holds the screen, content view, tile, sign-in drawer and two hooks. | Phase 1 / S1 | `src/screens/LinkOrder/*` |
| A2: `src/navigation/linkOrderDeepLink.ts` exports `getLinkOrderState`. | Phase 1 / S2 | `src/navigation/linkOrderDeepLink.ts` |
| A3: `linkOrderToUser` in `src/api/orderDetails.ts` posts to `/_api/orders/{contentId}/link-user`. | Phase 1 / main | `src/api/orderDetails.ts` |
| A4: `assets/images/payment_3d.png` is the Figma card icon, used by the success state. | Phase 1 / main (asset) + S1 (use) | foundation step 4; `LinkOrderContent.tsx` |
| W1: `rg -q "getLinkOrderState\(path\)" src/navigation/linking.js` | Phase 1 / S2 | `src/navigation/linking.js` |
| W2: `rg -q "name=\{LINK_ORDER_ROUTES.LINK_ORDER\}" src/navigation/SearchStack.tsx` | Phase 1 / S2 | `src/navigation/SearchStack.tsx` |
| W3: `rg -q "linkOrderToUser\(contentId\)" src/screens/LinkOrder/useLinkOrder.ts` | Phase 1 / S1 | `src/screens/LinkOrder/useLinkOrder.ts` |
| W4: `rg -qF 'android:pathPattern="/_api/orders/.*/link-order.*"' android/app/src/main/AndroidManifest.xml` | Phase 1 / S2 | `android/app/src/main/AndroidManifest.xml` |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- Transifex push and translation entry. Greek copy from Figma, for the translator:
  "Τα εισιτήριά σου σε περιμένουν" · "Επιβεβαίωσε ότι εσύ έκανες την παραγγελία για να προσθέσουμε τα εισιτήρια στον
  λογαριασμό σου." · "Επιβεβαίωση" · "Άκυρο" (Not mine) · "Πρόσθεσε την παραγγελία στον λογαριασμό σου" · "Συνδέσου ή
  δημιούργησε λογαριασμό για να συνδέσεις την παραγγελία σου με τον λογαριασμό σου." · "Σύνδεση" · "Ολοκλήρωσε την
  αγορά σου" · "Επίστρεψε στο μηχάνημα για να ολοκληρώσεις την πληρωμή σου. Τα εισιτήριά σου θα εμφανιστούν στις
  παραγγελίες σου αμέσως μετά." · "Τέλος".
- The iOS AASA file, deferred deep linking, a first-run link resume, and mapping backend error codes.
- Hardware-back handling beyond React Navigation's default, and analytics events beyond failure logging.
- Registering the screen in Home, Orders or Favourites stacks; reverse `config.screens` path mapping.
