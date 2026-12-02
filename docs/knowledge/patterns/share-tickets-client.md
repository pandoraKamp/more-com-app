# Share tickets client and token
> The share client calls axios directly (no httpClient) and the invite token lives in memory only.

## Share API client bypasses httpClient
<!-- meta: status=current confidence=verified scope=api last-verified=2026-12-02 -->
`src/api/ticketShares.ts` calls `axios.request` directly and never goes through `httpClient`. The reason: on Android every `httpClient` verb sends natively first, then re-sends any non-401 failure through axios (→ knowledge:concerns/android-post-double-send.md). For a share call, that second send could mean a second email or a second link counted against the limits; for the recipient's holder save, a second POST.
- `buildConfig` (`src/api/ticketShares.ts:93-105`) sets: an explicit `Authorization: Bearer`, re-read from `useAuthStore` on every send; `withCredentials: false`, so no www cookie; `skipAuthInterceptor: true`, which skips the request interceptor; `_retry: true`, so the global response interceptor does not re-send on an HTML 200; and `lang` (`el`|`en`) in `params` only.
- `request` (`:125-141`) first waits for any running refresh and refreshes early when the token has under a minute left. On a 403 with `errorCode` 32000 it forces one shared refresh (`forceShareTokenRefresh`, `:63-75`, through `tokenRefreshManager`) and retries once.
- A 2xx answer that is not an object throws `ShareApiError` (`:117`), because an HTML login page would otherwise parse as an empty answer. The one exception: a request marked `noContent` (`ShareRequest.noContent`, `:52`) takes a 204 as success and returns null (`:115`); a 200 HTML page is still refused, and a 204 to a call without `noContent` is refused too.
- `ShareApiError` (`:31-44`) carries `status`, the mapped `code` (only the share codes in `SHARE_ERROR`) and `data`, the refused answer's body (`:35`), which the holder sheet maps (310xx field errors, 31003). `data` is never logged.
- Failures are logged as `ticket_share_failed` with the status and `errorCode` only, never a request body or the token. The holder calls `getSharedHolderForm`/`saveSharedHolder` (`:186-210`, `{shareId}/tickets/{ticketId}/holder`) also log `ticket_holder_load_failed`/`ticket_holder_save_failed` with `holderFailureParams` (status and errorCode, `src/mappings/getTicketHolder.ts`), so a refused holder request logs both events.
- Contract: `__tests__/ticketSharesApi.test.ts`. Rejected alternative: fixing `httpClient` for every caller, which would change behaviour for the whole release.

## Share invite token lives in memory only
<!-- meta: status=current confidence=verified scope=deeplinks last-verified=2026-11-23 -->
The share invite token (64 hex characters from `/share/<token>` or `/<xx>/share/<token>`) is kept only in `useShareInviteStore` (`src/store/useShareInviteStore.ts:9-14`), a plain zustand store with no `persist` and no Reactotron wrapper. It is never a route param: `src/helpers/navigationTracking.ts` sends route params to Crashlytics and Clarity.
- `getShareInviteState` (`src/navigation/shareInviteDeepLink.ts:44`) lower-cases the token into the store and returns a state with no params: App → HomeStack → [Home, ShareInvite].
- `useShareInvite` reads the token from the store and sends it only as the `X-Share-Token` header on `invite/current` and `invite/current/accept`. `ShareInviteScreen` clears it only after a successful accept, when it opens the recipient view (`openSharedOrder`, `src/screens/ShareInvite/ShareInviteScreen.tsx:166-176`). Other exits leave it in memory until the next link replaces it or the app process ends.
- When the flag is off, `linking.js` opens `https://www.more.com/share/<token>` in an in-app browser and does not store the token.
- Warm links work because the HomeStack linking config has `initialRouteName: 'Home'`, which turns the two-route state into a NAVIGATE with `initial: false` instead of a HomeStack reset. `__tests__/linking.test.js` ("share invite links") pins this action shape.
- Rule: do not add the token to params, logs, analytics or a persisted store. Recipient code (`src/screens/SharedOrder/`, `src/screens/ShareInvite/`) never names the owner's `contentId`.
