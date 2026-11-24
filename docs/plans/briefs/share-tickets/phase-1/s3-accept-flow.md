# Brief: S3 — accept screen and links — PLAN-share-tickets

Plan `docs/plans/PLAN-share-tickets.md`, row S3, agent `senior-software-engineer`. Design ids refer to
`docs/plans/DESIGN-share-tickets.md`.

## Why
A share link `https://more.com[/en]/share/<64 hex>` matches no handler in `getStateFromPath`
(`src/navigation/linking.js:24-633`) and no Android intent filter (`android/app/src/main/AndroidManifest.xml:180-200`).
So there is no native way to accept a share. This row adds:
- the link handler (D12, D4);
- the accept screen, with its five states, sign-in, sign-out and accept (D12, handoff rule 12);
- the key-preserving exit to the shared order, `buildOpenSharedOrderState` (D12);
- the Android filter (D13).

## Files Owned
- `src/screens/ShareInvite/ShareInviteScreen.tsx`
- `src/screens/ShareInvite/ShareInviteCard.tsx`
- `src/screens/ShareInvite/ShareInviteNotice.tsx`
- `src/screens/ShareInvite/useShareInvite.ts`
- `src/navigation/shareInviteDeepLink.ts`
- `src/navigation/sharedOrderState.ts`
- `src/navigation/linking.js`
- `src/navigation/HomeStack.tsx`
- `android/app/src/main/AndroidManifest.xml`

## Files Read-Only
- S0's files (pinned in `s0-foundation.md`, block "Interfaces you produce, verbatim"):
  - `getInvite`, `acceptInvite`, `ShareApiError` (`src/api/ticketShares.ts`);
  - `acceptFailureAction` (`src/helpers/ticketShareRules.ts`);
  - `useShareInviteStore`;
  - `isShareTicketsEnabled` (`src/helpers/shareTicketsFlag.ts`);
  - `SHARE_ROUTES`.
- `__tests__/linking.test.js`: the `share invite links` block, written red by the main agent; turn it green.
- `__tests__/sharedOrderState.test.ts`: the exit builder's contract, written red by the main agent; turn it green.
- Patterns to mirror:
  - `src/navigation/linkOrderDeepLink.ts:1-32` (handler shape);
  - `linking.js:24-29` (where it is called), `:108-132` (the in-app-browser branch);
  - `src/screens/LinkOrder/useLinkOrderLogin.ts` (sign-in drawer);
  - `src/screens/LinkOrder/LinkOrderBackground.tsx` (static Figma gradient);
  - `LinkOrderScreen.tsx` (error state over `ErrorScreen`);
  - `src/components/BottomSheet.tsx` (props and the `{show, hide}` ref);
  - `src/screens/Profile/SignOutButton.tsx:37-59` (the sign-out sequence, through `clearUserData()` at `:58`);
  - `src/hooks/useLeaveToHomeTab.ts` (the dispatch: navigate to the tab, then reset the root, `:12-18`);
  - `src/navigation/leaveToHomeState.ts` (the pure, key-preserving builder and its typing, `:5-11,47-70`).
- `docs/knowledge/patterns/link-order-screen-in-search-stack.md`, `docs/knowledge/patterns/leave-to-home-tab.md`,
  `docs/knowledge/concerns/root-reset-remounts-tabs.md`, `docs/knowledge/concerns/linking-js-oversize.md`.
- Do not edit: `src/helpers/navigationTracking.ts`, `MainNavigator.tsx`, `RootNavigation.tsx`, `SearchStack.tsx`,
  `OrdersStack.tsx` (S2), `leaveToHomeState.ts`, `useLeaveToHomeTab.ts`, `App.tsx`, every S0 file.

## What exists today
- **Handler order:** `getStateFromPath` calls `getLinkOrderState(path)` first (`linking.js:26-29`), then the
  order-details handler (`:31-70`), then the excluded-patterns branch. That branch opens `https://www.more.com${path}`
  in `react-native-inappbrowser-reborn` and returns the Home state (`:108-132`).
- **Language prefixes:** handlers match `[a-z]{2}-[a-z]{2}` (for example `:199`); nothing matches `/en/`.
- **Size:** `linking.js` is 740 lines, over the cap; new handlers live in their own module
  (→ knowledge:concerns/linking-js-oversize.md).
- **HomeStack:** its root screen is `HOME_ROUTES.HOME` (`src/navigation/HomeStack.tsx:57`). It is not inside
  `AuthenticatedNavigator`, so it survives sign-in.
- **Leaks:** `src/helpers/navigationTracking.ts:28-38` sends every route's params to Crashlytics and Clarity, so the
  token must never be a param (D12).
- **Android filters:** the link-order filter (`AndroidManifest.xml:193-200`) is the template: `autoVerify="true"`, VIEW,
  DEFAULT and BROWSABLE, one `<data>` per host and pattern. The `morecom` scheme filter (`:53-58`) already delivers
  `morecom://share/<token>` as the path `share/<token>`.

## Steps
1. **`shareInviteDeepLink.ts`** exports
   `getShareInviteState(path: string, isEnabled = isShareTicketsEnabled, openInBrowser = openInAppBrowser)`.
   - **Match:** `/^\/?(?:[a-z]{2}(?:-[a-z]{2})?\/)?share\/([0-9a-f]{64})\/?(?:\?.*)?$/i`. No match returns `undefined`.
   - **Flag off:** `openInBrowser('https://www.more.com' + leading-slash path)` on both platforms, then return the same
     Home state as `linking.js:122-131`.
   - **Flag on:** `useShareInviteStore.getState().setToken(match[1].toLowerCase())`, then return
     `{ routes: [{ name: ROOT_ROUTES.APP, state: { routes: [{ name: TAB_ROUTES.HOME_STACK, state: { routes: [{ name: HOME_ROUTES.HOME }, { name: SHARE_ROUTES.SHARE_INVITE }] } }] } }] }`
     with no params anywhere.
   - **Lazy requires:** `openInAppBrowser` requires `react-native-inappbrowser-reborn` inside the function, as
     `linking.js:113` does. No native module is imported at the top of the file.
   - **Imports:** import the store from `'../store/useShareInviteStore'`, never the `@store` barrel. The barrel loads
     `useAuthStore`, MMKV and `@api`, which `linking.test.js` does not mock. Import `isShareTicketsEnabled` from
     `'../helpers/shareTicketsFlag'`: the contract file mocks that exact module (plan Phase 1 Step 1).
2. **`linking.js`:**
   - Right after the link-order lines (`:26-29`), add the `require` and
     `const shareInviteState = getShareInviteState(path); if (shareInviteState) { return shareInviteState; }`.
   - Add `initialRouteName: 'Home'` to `HomeStack` in `config` (`:640-645`; the value of `HOME_ROUTES.HOME`). Without
     it, a warm link's two-route HomeStack state becomes `params.state` and resets HomeStack (D12).
   - Net growth is 6 lines or fewer.
3. **`HomeStack.tsx`:** register
   `<Stack.Screen name={SHARE_ROUTES.SHARE_INVITE} component={ShareInviteScreen} options={{ presentation: 'transparentModal', animation: 'fade', gestureEnabled: false, headerShown: false }} />`.
   Check that `MainNavigator`'s tab-bar rule hides the tab bar for this route, as it does for LinkOrder. If the rule is
   keyed by route names in `MainNavigator.tsx`, report it instead of editing that file.
4. **`useShareInvite.ts`.** It reads `token` from `useShareInviteStore` and keeps
   `{ phase: 'loading' | 'ready' | 'error'; invite: ShareInvite | null; accepting: boolean; acceptError: boolean }`.
   - **Loading:** with no token, the invite is `{ state: 'inactive', … }`. It reloads when the token changes and when
     `useAuthStore` `isAuthenticated` changes.
   - **Stale answers:** each load sets a cancelled flag in its effect cleanup and drops its answer once cancelled, so an
     earlier token's invite never replaces a later one.
   - **A second link while the screen is open** reuses the same route with unchanged params (a NAVIGATE to a route name
     already in the stack goes to that route); only the store's token changes. On a token change, reset the phase,
     the frozen flag and the exit intent, and hide any presented sheet with a flag that keeps its `onClose` from leaving
     the screen. `accept()` captures the token when it starts and runs the success sequence (step 7) only if the store
     still holds that token; otherwise it drops the answer and the new token's invite shows.
   - **`accept()`:** calls `acceptInvite(token, invite.inviteKey)`. On success it returns the `shareId`. The store's
     `token` and `invite.inviteKey` are nullable while `acceptInvite` takes strings; when either is null, take the
     `reload` path instead of calling.
   - **Failures:** `acceptFailureAction(status, code)` decides:
     - `inactive` sets the inactive invite;
     - `reload` re-reads;
     - `error` sets `acceptError`.
5. **`ShareInviteCard.tsx`:** the event tile.
   - The image appears only when `imageUrl` is non-empty, then the title, the date (with the app's existing event date
     formatter, chosen by grep), the venue, and the ticket count with the `ticket` icon.
6. **`ShareInviteNotice.tsx`:** a `BottomSheet` notice, with the `warning-sign` icon in orange, a title, a text and one
   `PrimaryButton`.
7. **`ShareInviteScreen.tsx`.** The Figma "Share Flow / Recipient" frames:
   - **Own sheet host** (D12, owner's "Own sheet host"): wrap the screen's whole tree in a `BottomSheetModalProvider`
     from `@gorhom/bottom-sheet` and a `Host` from `react-native-portalize`, inside this file, so every sheet and any
     `LoaderOverlay` of this screen portal into the modal and not into the app's pair above the navigator
     (`App.tsx:87-88`). Do not edit `App.tsx`. You cannot run iOS from this machine: report the iOS check as open
     (Phase 3 runs it). Only if that check shows the sheets still hidden does the `FullWindowOverlay`
     `containerComponent` fallback of D12 apply, as a separate, reported change.
   - **`canAccept`, `guest`, `otherAccount`:** a full-screen page on `LinkOrderBackground` (use a sibling only if
     Figma's gradient clearly differs).
     - Title: `Tickets shared with you`, or `Tickets waiting for you` for `otherAccount`.
     - Text: `{name} shared these tickets with you. …` (the guest or the user variant, with `name = senderName`
       verbatim).
     - Then `ShareInviteCard`.
     - `canAccept`: `PrimaryButton` `Accept` (`isLoading` while accepting; generic line under it on `acceptError`) and
       `SecondaryButton outline` `Back to homepage` (`navigation.goBack()`).
     - `guest`: the page button reads `Sign in to accept`. Whenever the state becomes `guest` (on load, and again after
       a sign-out, when the screen does not remount), a sheet (the `useLinkOrderLogin` pattern) shows
       `Sign in or create an account to accept the tickets.` with `Sign in`, which calls `useAuthStore().login()`. A
       cancelled sign-in shows the sheet again.
     - `otherAccount`: the "Almost there" sheet with
       `t('You’re signed in as {me}. {name} sent these tickets to {masked}. Sign out, then sign in with that email to accept them.', { me, name, masked })`
       and `Sign out`, which first hides the "Almost there" sheet, then runs the same sign-out sequence as
       `SignOutButton.tsx` without its confirm. Hide it first: gorhom's default stack behaviour minimizes a presented
       sheet when another is presented and restores it when that one closes, so it would come back with the old
       address. The token stays in memory, so the screen re-reads as `guest`.
     - **Back to homepage on every page view** (owner, 2026-11-23): `SecondaryButton outline` `Back to homepage` shows
       on `canAccept`, `guest` and `otherAccount`, while loading, and on the load error, and runs `navigation.goBack()`.
       Figma draws it only on `canAccept`; the route has `gestureEnabled: false` and iOS has no hardware Back, so
       without it the other views are dead ends. The `beforeRemove` guard below keeps a presented sheet's `onClose`
       from navigating a second time.
   - **`owner`, `inactive`:** no page; a dim backdrop with `ShareInviteNotice`, so Home shows behind.
     - `owner`: `This link is for someone else`, its text, `Go to my orders`. The button leaves, then navigates to
       `TAB_ROUTES.ORDERS_STACK` with `{ screen: ORDERS_ROUTES.ORDERS }`, so an Order Details on top of OrdersStack is
       not what the user lands on.
     - `inactive`: `This link is no longer active`, its text, `Browse events`, which leaves.
     - **One exit path:** a button records its intent and calls the sheet's `hide()`; only the sheet's `onClose` runs
       `goBack()` (and then the recorded navigate), once, guarded by a ref. `BottomSheet` calls `onClose` from gorhom's
       `onDismiss` (`src/components/BottomSheet.tsx:104-108`), which also fires when the sheet unmounts with the
       screen (`BottomSheetModal.tsx:106-133`), so a button that also ran `goBack()` would go back twice and, from
       HomeStack's root, switch the user's tab. Dismissing the sheet by gesture goes through the same `onClose`. Render
       the sheets unconditionally and drive them with `show`/`hide`, as `src/screens/LinkOrder/useLinkOrderLogin.ts:14-30` does.
     - **Removed means done:** a `beforeRemove` listener sets the same guard ref. Android's hardware Back pops the
       route without calling `onClose` first; the sheet then unmounts with the screen and fires `onDismiss` → `onClose`
       (`src/components/BottomSheet.tsx:104-108`), and a `goBack()` from the removed screen pops whatever route is now
       on top. So `onClose`, and an `accept()` that resolves after Back, navigate only while the guard is unset.
   - **Load error:** `ErrorScreen` over `LinkOrderBackground` with `Try again`, as `LinkOrderError` does, plus Back to
     homepage.
   - **Accept success** (D12, owner's "Key-preserving reset"):
     1. Freeze the screen's phase so nothing re-renders into a notice.
     2. `navigation.goBack()`, which pops this route off HomeStack. Keep it on the screen's own `navigation`: a
        `GO_BACK` sent through `navigationRef` reaches the tab router before HomeStack (each navigator tries its own
        router before its children, `@react-navigation/core/src/useOnAction.tsx:78,129-131`).
     3. Leave as `useLeaveToHomeTab.ts:12-18` does, only while `navigationRef.isReady()` (`navigationRef` from
        `src/helpers/navigationTracking.ts`):
        `navigationRef.dispatch(CommonActions.navigate({ name: TAB_ROUTES.ORDERS_STACK }))`, then
        `navigationRef.dispatch(CommonActions.reset(buildOpenSharedOrderState(navigationRef.getRootState(), shareId)))`.
        The container state is synchronous, so the second call reads the first two
        (→ knowledge:patterns/leave-to-home-tab.md).
     4. Only then `useShareInviteStore.getState().clearToken()`.
     On a device, check that Back from the recipient view lands on Orders and that the Home tab then shows Home, not
     this screen; report both.
8. **`AndroidManifest.xml`:** after the link-order filter, add one `autoVerify="true"` filter with four `<data>` lines:
   `https` × {`more.com`, `www.more.com`} × `pathPattern` {`/share/.*`, `/../share/.*`} (D13).
9. **`src/navigation/sharedOrderState.ts`** exports
   `buildOpenSharedOrderState(rootState: NavigationState, shareId: string): NavigationState`, a pure function shaped
   like `buildLeaveToHomeState` (`src/navigation/leaveToHomeState.ts:57-70`):
   - find the `ROOT_ROUTES.APP` route and return `rootState` unchanged when it or its tab state is missing;
   - map the tab routes: the `TAB_ROUTES.ORDERS_STACK` route becomes `{ ...tabRoute, params: undefined, state }` with
     `state = { index: 1, routes: [{ name: ORDERS_ROUTES.ORDERS }, { name: SHARE_ROUTES.SHARED_ORDER, params: { shareId,
     justAccepted: true } }] }` (fresh route objects, no keys), whether or not the stack was mounted; every other
     route object is returned as is;
   - keep the root, App and tab state objects' keys and indexes (spread, as `leaveToHomeState.ts:68-69` does).
   Type it as `leaveToHomeState.ts:5-11` and `:47-51` do (`PartialState`, the `stale` narrowing); that file is not
   yours, so copy the four-line narrowing rather than export it. Import only `src/constants/routes.ts`. A prototype of
   this function passed both contract tests, eslint `--max-warnings 0`, prettier and tsc in a scratch clone.

## Tests (binding names)
`__tests__/linking.test.js`, `describe('share invite links')`; never rename:
- `routes /share/<token> to the invite screen with no token in params`
- `routes the /en/ prefixed link`
- `stores the lower-cased token for the invite screen`
- `ignores a token that is not 64 hex characters`
- `opens the browser and routes to Home when the flag is off`
- `opens the invite over the existing Home without resetting HomeStack`: `getActionFromState(state, linking.config)`
  for `/share/<token>` is a `NAVIGATE` whose `payload.params.params` has `screen: 'ShareInviteScreen'`,
  `initial: false` and `state` undefined (the plan's Step 1 pins the assertions)

The contract file mocks `'../src/helpers/shareTicketsFlag'` and `react-native-inappbrowser-reborn`; neither real module
loads under jest (ESM the preset does not transform).

`__tests__/sharedOrderState.test.ts`; never rename:
- `puts a fresh Orders under the shared order in OrdersStack`
- `keeps every other tab route and key`

Red proof:
- pass the token as a param, and linking test 1 turns red;
- drop the `isEnabled()` check, and linking test 5 turns red;
- remove the HomeStack `initialRouteName`, and linking test 6 turns red;
- reuse the old Orders route in the builder, and `puts a fresh Orders…` turns red;
- rebuild a sibling tab route (`{ ...tabRoute }`), and `keeps every other tab route and key` turns red.
Restore all five and the tests turn green.

## Done when
- `node_modules/.bin/jest __tests__/linking.test.js __tests__/sharedOrderState.test.ts` exits 0 with no failed test,
  and the eight names above appear as passed in `--verbose` output.
- `node_modules/.bin/tsc --noEmit -p tsconfig.json | rg "^src/(screens/ShareInvite/|navigation/(shareInviteDeepLink|sharedOrderState|HomeStack))"`
  prints nothing (`HomeStack.tsx` is at 0 in block 2's map).
- `node_modules/.bin/eslint --max-warnings 0 src/screens/ShareInvite src/navigation/shareInviteDeepLink.ts src/navigation/sharedOrderState.ts`
  exits 0, `linking.js`, `HomeStack.tsx` and `__tests__/linking.test.js` keep 0 eslint errors, and
  `node_modules/.bin/prettier --check --end-of-line auto "src/screens/ShareInvite/**/*.{ts,tsx}" src/navigation/shareInviteDeepLink.ts src/navigation/sharedOrderState.ts`
  passes.

## Constraints and traps
- **The gate greps, quoted exactly:**
  - `rg -q "name=\{SHARE_ROUTES\.SHARE_INVITE\}" src/navigation/HomeStack.tsx`
  - `rg -q "getShareInviteState\(path" src/navigation/linking.js`
  - `rg -q 'android:pathPattern="/share/\.\*"' android/app/src/main/AndroidManifest.xml`
  - `rg -q 'android:pathPattern="/\.\./share/\.\*"' android/app/src/main/AndroidManifest.xml`
  - `rg -q "acceptInvite\(" src/screens/ShareInvite`
  - `rg -q "buildOpenSharedOrderState\(" src/screens/ShareInvite`
  - the negative `rg -q -i "contentid" src/screens/ShareInvite`, which must find nothing.
  - `rg -q "useShareInvite\(" src/screens/ShareInvite/ShareInviteScreen.tsx`, and the same file renders
    `<ShareInviteNotice` and `<ShareInviteCard`.
  - the negative `rg -q "@react-navigation" src/screens/ShareInvite/ShareInviteNotice.tsx`, which must find nothing.
  - `linking.js` at most 746 lines (block 5 runs `wc -l`).
- **Token (D12, D14):** never in params, `logEvent`, `console.*`, breadcrumbs, or a URL other than the browser fallback.
  `useShareInviteStore` is in-memory; do not add `persist`.
- **No root-level route, and no `CommonActions.reset` of the root except step 7's key-preserving one** built by
  `buildOpenSharedOrderState` (→ knowledge:concerns/root-reset-remounts-tabs.md). To leave otherwise, use `goBack()`
  or the `useLeaveToHomeTab` pattern.
- **Stop and report** if a warm link visibly remounts Home under the notice (plan Risks), or if the tab bar shows over
  the screen.
- **Gorhom:** a sheet that hosts nothing interactive needs no keyboard handling. Set `enableDynamicSizing` as
  `BottomSheet.tsx` expects.
- **No navigation hooks inside sheet content (convention).** `ShareInviteScreen` owns all navigation, and sheet bodies
  (`ShareInviteNotice` and the sign-in and "Almost there" sheets) take callbacks. This screen's own
  `BottomSheetModalProvider` sits inside the navigator, so a hook there would not throw today. But the app's root
  provider portals above `NavigationContainer` (`App.tsx:87-90`; D5), and the iOS fallback (`containerComponent`)
  could move the host again. The rule keeps the sheets safe under either host. Block 5 greps `ShareInviteNotice.tsx`
  for `@react-navigation`.
- **Sizes:** new files under 400 lines, functions under 50; `linking.js` grows by 6 lines or fewer.
- **iOS:** universal links for `/share` wait on www (U4). `morecom://share/<token>` is the test path.

## Report
- Files changed, with line counts.
- The Done-when output, verbatim.
- All five Red proof lines.
- What the tab-bar check found.
- Device notes, if you ran one, including step 7's two exit checks; the iOS sheet-host check stays open for Phase 3.
- Every Figma deviation, assumptions, mistakes and their fixes, anything unresolved.
