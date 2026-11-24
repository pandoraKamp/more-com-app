# Orders tab reset replays share link
> After a warm share link is closed (hardware Back or "Back to homepage"), the first Orders-tab press mounts a new, hidden

## First Orders-tab press after a closed warm share link re-mounts a hidden accept screen and re-sends the stale invite token
<!-- meta: status=current confidence=verified scope=deeplinks last-verified=2026-11-24 -->
After a warm share link is closed with hardware Back, the first Orders-tab press mounts a new, hidden `ShareInviteScreen` in HomeStack. It sends `GET _api/ticket-shares/invite/current` again with the stale `X-Share-Token`, and a hardware Back from Orders shows the accept screen again.

- **Repro (Galaxy A16 `RFGL517Q14Y`, `release/1.6.0` at `7f14b02d`, production, 2026-11-24):** launch normally → `am start -a android.intent.action.VIEW -d https://www.more.com/share/<64 hex>` → wait for the accept screen → hardware Back (Home shows) → tap the Orders tab for the first time. `invite/current` fires 7-14 ms after the Orders `v2/page` call. Seen 4 of 4 runs. Then hardware Back from Orders lands on the accept screen's error state, not on Home.
- **Evidence:** a temporary log (reverted) showed a new `useShareInvite` instance mount at the Orders tap, with `hasToken: true`. At that moment the HomeStack tab route had `params {"initial":false,"screen":"ShareInviteScreen"}` while its stack was `["Home"]`. A Home-tab press unmounts it, because that `tabPress` resets HomeStack to Home (`src/navigation/MainNavigator.tsx:252-280`). This is why it stays hidden in most paths.
- **Mechanism:**
  - The Orders `tabPress` (`src/navigation/MainNavigator.tsx:338-385`) dispatches `CommonActions.reset` on the first press, because OrdersStack has no state yet. The reset passes every other tab route through unchanged, params included.
  - React Navigation 6.4.17 navigates a nested navigator to `route.params.screen` when the route's params object changes (`node_modules/@react-navigation/core/src/useNavigationBuilder.tsx:497-503`).
  - The warm link left `screen: 'ShareInviteScreen'` on the HomeStack tab route (→ knowledge:patterns/share-tickets-client.md#share-invite-token-lives-in-memory-only).
  - The token is still in `useShareInviteStore`, because only `openSharedOrder` clears it (`src/screens/ShareInvite/ShareInviteScreen.tsx:166-176`).
  - Verified: the mount, the params and the request. Inferred, not read: that the reset gives the HomeStack route a new params object.
- **Not run:** "Back to homepage" right before the Orders tap. It leaves through the same `navigation.goBack()` (`src/screens/ShareInvite/ShareInviteScreen.tsx:159-163`), so it probably behaves the same.
- **Likely wider:** any warm link into HomeStack (for example event pages) leaves `params.screen` on the tab route, so the same reset probably replays it. Only the share link was run.
- **Impact:** today, an extra failing request and an accept screen that comes back on Back. Once www serves the share API, a user who left an invite comes back to its Accept card. The token goes only to www, in the header, so it is not a leak outside www.
- **Fix candidates (owner decides):** clear the token on every exit of `ShareInviteScreen`; and/or drop `params` from the untouched tab routes in the Orders reset (the Home `tabPress` already navigates to Home explicitly).
