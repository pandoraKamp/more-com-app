# Brief: S0 — foundation — PLAN-share-tickets

Plan `docs/plans/PLAN-share-tickets.md`, row S0, agent `software-engineer`. Design ids refer to
`docs/plans/DESIGN-share-tickets.md`.

## Why
Three workers (S1 owner flow, S2 recipient view, S3 accept screen) call one share API, share one set of rules and read
one flag. This row builds that shared layer against the contract tests the main agent has already written red:
- the share API client (D1-D3);
- the response parsers (D2);
- the flow and label rules (D5-D7, D11-D12);
- the flag (D4), the in-memory invite store (D12), the recipient context (D8) and the route names.

There is no share code in `src/` today: `rg -n "ticket-shares|shareId" src` finds nothing at `4dd29485`.

## Files Owned
- `src/types/ticketShares.ts`
- `src/mappings/getTicketShares.ts`
- `src/api/ticketShares.ts`
- `src/api/index.ts`
- `src/helpers/ticketShareRules.ts`
- `src/helpers/shareTicketsFlag.ts`
- `src/store/useShareInviteStore.ts`
- `src/store/index.ts`
- `src/screens/OrderDetails/SharedOrderContext.tsx`
- `src/constants/routes.ts`
- `src/hooks/useRemoteConfig.ts`

## Files Read-Only
- `__tests__/ticketSharesApi.test.ts`, `__tests__/ticketSharesMapping.test.ts`, `__tests__/shareRules.test.ts`: the
  contracts you turn green. Read them first; they decide every name below.
- `__tests__/orderHistoryShared.test.ts`, `__tests__/linking.test.js`: these import your `getSharedShareId` and
  `useShareInviteStore`, but S2 and S3 turn them green.
- `src/api/httpClient.ts:69-150`: the expiry check and the refresh flow to mirror, minus the cookie step.
- `src/api/tokenRefreshManager.ts:9-28`, `src/store/useAuthStore.ts:41,81-128` (`refresh()`).
- `src/mappings/getOrderDetails.ts`: `mapOrderDetails`, `mapOrderTickets`, which you reuse.
- `src/api/ticketHolder.ts` does not exist on this base. The error-shape pattern to mirror is
  `error?.response?.status`, `error?.response?.data`.
- The web contract: `C:\Users\GeorgeMatikas\Desktop\Ticketing.Web-share-ticket\docs\plans\HANDOFF-share-tickets-app.md`
  §5, and `NOTES-share-tickets.md` "Web contract facts".
- Do not edit: `src/api/httpClient.ts`, `src/api/authInterceptor.ts`, `src/api/orders.ts` (S2), any screen.

## What exists today
- `httpClient` attaches the bearer itself and, on Android, re-sends every failed call through axios
  (`src/api/httpClient.ts:211,231-232,276-277`). The share client must not use it (D1).
- The axios global request interceptor returns early when the config has `skipAuthInterceptor`
  (`src/api/authInterceptor.ts:35-38`). Set it on every share request.
- `isTokenExpired` (one-minute buffer) is a private function in `src/api/httpClient.ts:69-77`. Copy its rule; do not
  export it from `httpClient.ts`.
- The language lives in `useUserStore.getState().selectedLanguage.code` (`src/store/useUserStore.ts:37`).
- Remote Config defaults and accessors: `REMOTE_CONFIG_DEFAULTS` (`src/hooks/useRemoteConfig.ts:7-14`) and the
  `isInAppReviewCommentEnabled` accessor pattern (`:106-108`, returned at `:110-118`). The import is
  `import remoteConfig from '@react-native-firebase/remote-config'` (`:3`).
- Routes: `src/constants/routes.ts` exports `ROOT_ROUTES`, `TAB_ROUTES`, `COMMON_ROUTES`, `HOME_ROUTES`,
  `LINK_ORDER_ROUTES` (`:1,6,14,19,53`).
- Store barrel: `src/store/index.ts:1-8`. API barrel: `src/api/index.ts` (named re-exports).
- **Mocked import specifiers, fixed** (the contract files mock exactly these, plan Phase 1 Step 1): in
  `ticketShares.ts`, `useAuthStore` and `useUserStore` from `'@store'`; `waitForRefresh`, `isCurrentlyRefreshing`,
  `getRefreshPromise`, `setRefreshing`, `setRefreshPromise` from `'./tokenRefreshManager'` (all five are exported,
  `src/api/tokenRefreshManager.ts:9-28`); `Config` from `'react-native-config'`; `logEvent` from
  `'../helpers/analyticsHelper'` (it loads Firebase analytics, ESM that jest does not transform). Besides these,
  `ticketShares.ts` imports only `axios`, the parsers and `toShareErrorCode` from `'../mappings/getTicketShares'`,
  `toShareLang` from `'../helpers/ticketShareRules'` and the types. `mapOrderDetails` and `mapOrderTickets` are imported
  by `getTicketShares.ts` (step 2), never by `ticketShares.ts`: an unused import is an
  `@typescript-eslint/no-unused-vars` error (`node_modules/@react-native/eslint-config/index.js:68-74`).
- `AxiosRequestConfig` has no index signature (`node_modules/axios/index.d.ts:418`), so an object literal that carries
  `skipAuthInterceptor` or `_retry` straight into `axios.request` is TS2353. Existing code casts
  (`src/api/httpClient.ts:255`, `src/api/authInterceptor.ts:124`).

**Interfaces you produce, verbatim** (S1-S3 compile against these):
```ts
// src/types/ticketShares.ts
import { OrderDetails } from './orderDetails';
export type ShareTicketState = 'available' | 'pending' | 'accepted';
export type ShareBlockReason = 'notCompleted' | 'govWallet' | 'ended' | 'streaming' | 'guest' | 'notOwner' | 'noTickets';
export interface ShareStatusTicket { id: string; state: ShareTicketState; recipientName: string | null }
export interface ShareStatus { canShare: boolean; reason: ShareBlockReason | null; isSignedIn: boolean; tickets: ShareStatusTicket[] }
export type InviteState = 'guest' | 'canAccept' | 'otherAccount' | 'owner' | 'inactive';
export interface ShareInviteEvent { title: string; dateTime: string; venue: string; imageUrl: string }
export interface ShareInvite { state: InviteState; senderName: string; event: ShareInviteEvent | null; ticketCount: number; inviteKey: string | null; me: string | null; maskedEmail: string | null }
export interface SharedOrder { orderDetails: OrderDetails; sharedBy: string; shareId: string }
export const SHARE_ERROR = { NOT_SIGNED_IN: 32000, NOT_OWNER: 32001, ORDER_NOT_SHAREABLE: 32002, TICKET_NOT_SHAREABLE: 32003, EMAIL_EMPTY: 32004, EMAIL_INVALID: 32005, OWN_EMAIL: 32006, INVITATION_INACTIVE: 32007, OTHER_ACCOUNT: 32008, RATE_LIMITED: 32009, SHARE_NOT_FOUND: 32010, INVITATION_CHANGED: 32011 } as const;
export type ShareErrorCode = (typeof SHARE_ERROR)[keyof typeof SHARE_ERROR];

// src/api/ticketShares.ts
export class ShareApiError extends Error { readonly status: number | null; readonly code: ShareErrorCode | null }
export const getShareStatus: (contentId: string) => Promise<ShareStatus>;
export const createEmailShare: (contentId: string, ticketIds: string[], email: string) => Promise<void>;
export const createLinkShare: (contentId: string, ticketIds: string[]) => Promise<string>;   // the link url
export const cancelTicketShare: (contentId: string, ticketId: string) => Promise<void>;
export const getInvite: (token: string) => Promise<ShareInvite>;
export const acceptInvite: (token: string, inviteKey: string) => Promise<string>;           // shareId
export const getSharedOrder: (shareId: string) => Promise<SharedOrder>;
export const getSharedTickets: (shareId: string) => Promise<OrderTicket[]>;
export const getSharedGoogleWalletUrl: (shareId: string, ticketId: string) => Promise<string>;
export const getShareFileRequest: (shareId: string, kind: 'apple' | 'download', ticketIds: string[]) => Promise<{ url: string; headers: Record<string, string> }>;
export const forceShareTokenRefresh: () => Promise<void>;

// src/helpers/ticketShareRules.ts
export const checkShareEmail: (raw: string) => { email: string; result: 'ok' | 'empty' | 'invalid' };
export const canOfferSendTickets: (status: ShareStatus | null) => boolean;
export interface ShareRow { ticket: OrderTicket; state: ShareTicketState; recipientName: string | null }
export const buildShareRows: (tickets: OrderTicket[], status: ShareStatus) => ShareRow[];
export type FlowStep = 'guest' | 'method' | 'select' | 'share' | 'confirmCancel';
export const getFlowStart: (isSignedIn: boolean, rows: ShareRow[]) => { step: 'guest' | 'method'; skipSelect: boolean };
export const getStepCounter: (step: FlowStep, skipSelect: boolean) => { current: number; total: number };
export const emailErrorFor: (code: ShareErrorCode | null) => 'empty' | 'invalid' | 'own' | 'generic';
export const acceptFailureAction: (status: number | null, code: ShareErrorCode | null) => 'inactive' | 'reload' | 'error';
export type OwnerLabel = { kind: 'pending' } | { kind: 'accepted'; name: string } | null;
export const getOwnerLabel: (ticket: OrderTicket | undefined, status: ShareStatus | null) => OwnerLabel;
export const getSharedShareId: (path: string | undefined) => string | null;
export const toShareLang: (code: string | undefined) => 'el' | 'en';

// src/helpers/shareTicketsFlag.ts
export const SHARE_TICKETS_FLAG = 'share_tickets_enabled';
export const isShareTicketsEnabled: () => boolean;

// src/store/useShareInviteStore.ts (zustand, NO persist)
export const useShareInviteStore: UseBoundStore<StoreApi<{ token: string | null; setToken: (token: string) => void; clearToken: () => void }>>;

// src/screens/OrderDetails/SharedOrderContext.tsx
export interface SharedOrderValue { shareId: string; sharedBy: string }
export const SharedOrderProvider: (props: { value: SharedOrderValue; children: React.ReactNode }) => React.JSX.Element;
export const useSharedOrder: () => SharedOrderValue | null;

// src/constants/routes.ts
export const SHARE_ROUTES = { SHARED_ORDER: 'SharedOrderScreen', SHARE_INVITE: 'ShareInviteScreen' } as const;
```

## Steps
1. `src/types/ticketShares.ts`: the types and `SHARE_ERROR` above.
2. `src/mappings/getTicketShares.ts`, one exported parser per response, each taking `unknown`:
   - `parseShareStatus`: ids become `String(id)`; unknown states read `available`; a missing `tickets` list reads `[]`;
     a `reason` outside `ShareBlockReason` (for example `otherSite`) reads `null`. The handoff §3 rule 2 says to treat
     `reason` as an open string and to hide Send tickets for any value but `guest`, which `null` already does.
   - `parseShareLinkUrl`: throws when `url` is not a string.
   - `parseInvite`: an unknown `state` reads `inactive`; `event` is `null` when absent; `ticketCount` defaults to 0;
     strings are kept verbatim (an empty `senderName` stays `''`, D15); a `null` or missing `senderName` or event
     string reads `''`.
   - `parseAcceptShareId`: throws unless `shareId` is a GUID.
   - `parseSharedOrder`: `mapOrderDetails(data)`, plus `sharedBy` (string, `''` when absent) and `shareId`.
   - `parseSharedTickets`: `mapOrderTickets(data)`, then `contentId: ''` on every ticket.
   - `parseGoogleWalletUrl`: throws unless the value starts with `https://`.
   - `toShareErrorCode(body: unknown)`: the `errorCode` when it is one of the 12 values, else `null`; `undefined` (a
     network error has no `response.data`) reads `null`.
3. `src/helpers/ticketShareRules.ts`: implement the signatures. Rules:
   - **Email:** trim; empty → `empty`; `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/` fails → `invalid`.
   - **`canOfferSendTickets`:** `canShare || reason === 'guest'`; `false` for `null`.
   - **`buildShareRows`:** the tickets whose status is not `CN` and whose `String(ticket.id)` appears in
     `status.tickets`, in the tickets' own order.
   - **`getFlowStart`:** `guest` when not signed in, else `method`. `skipSelect` = exactly one row and it is
     `available`.
   - **`getStepCounter`:** total is 2 when `skipSelect`, else 3. `method` is 1; `select` and `confirmCancel` are 2;
     `share` equals total. `guest` has no counter; S1 renders the title and counter only on `method`, `select` and
     `share`.
   - **`emailErrorFor`:** 32004 → `empty`, 32005 → `invalid`, 32006 → `own`, anything else → `generic`.
   - **`acceptFailureAction`:** status 404 or code 32007/32010 → `inactive`; codes 32000/32001/32008/32011 → `reload`;
     anything else → `error`.
   - **`getOwnerLabel`:** `null` for a missing ticket (checked first, before reading `ticket.status`), a `CN` ticket, a
     missing status, or state `available`. `accepted` gives the name `recipientName ?? ''`.
   - **`getSharedShareId`:** `/shared-tickets\/([0-9a-f-]{36})/i`, else `null`.
   - **`toShareLang`:** `'el'` only for `'el'`.
4. `src/api/ticketShares.ts`:
   - **Base URL:** `${Config.BASE_URL_HOME_API}/_api/ticket-shares` (`react-native-config`).
   - **One private `request<T>(config, opts)`** that:
     - awaits `waitForRefresh()`;
     - refreshes first (through `forceShareTokenRefresh()`) only when `useAuthStore.getState().tokens` exists and its
       `accessTokenExpirationDate` is within a minute, as `httpClient.ts:91` gates on `tokens &&`
       (`isTokenExpired(undefined)` is `true`, `:70`, so an ungated check refreshes on every signed-out call);
     - reads the token from `useAuthStore.getState().tokens` after those awaits, at the moment it builds `cfg`;
     - calls `axios.request` with `withCredentials: false`, `skipAuthInterceptor: true`, `_retry: true` (stops the
       global response interceptor's HTML re-send, `src/api/authInterceptor.ts:123-125`), built as a typed local
       `const cfg: AxiosRequestConfig & { skipAuthInterceptor: boolean; _retry: boolean } = { … }`, then
       `axios.request(cfg)`,
       `params: { ...params, lang: toShareLang(useUserStore.getState().selectedLanguage?.code) }`, and
       `headers.Authorization = 'Bearer <token>'` only when a token exists;
     - on a 403 whose body has `errorCode` 32000 (the first time only), awaits `forceShareTokenRefresh()` and repeats
       the request once with `cfg` rebuilt: the `Authorization` header re-read from `useAuthStore.getState().tokens`,
       and left out when the refresh signed the user out. `refresh()` never rejects: a network failure keeps the old
       tokens and `invalid_grant` sets `tokens: undefined` (`src/store/useAuthStore.ts:81-128`), so re-sending the first
       `cfg` would repeat the stale bearer;
     - turns any other axios error into `new ShareApiError(status ?? null, toShareErrorCode(data))`;
     - throws `new ShareApiError(status, null)` when a 2xx `data` is neither a plain object nor an array. With
       `_retry: true` an HTML login page comes back as 200 data (`authInterceptor.ts:123`), and the order-details
       mappers default instead of throwing (`getOrderDetails.ts:29-30,90`), so without this an HTML answer would read
       as a sent email or an empty order.
   - **`forceShareTokenRefresh`:** if `isCurrentlyRefreshing()`, await `getRefreshPromise()`. Otherwise
     `setRefreshing(true)`, build `p = useAuthStore.getState().refresh().finally(() => setRefreshing(false))`, call
     `setRefreshPromise(p)`, and await `p`. That is the shape the existing callers store (`httpClient.ts:96-125`), so two
     concurrent 32000 answers share one refresh.
   - **Routes:**

| Function | Method and path | Body or header |
| --- | --- | --- |
| `getShareStatus` | GET `order/{contentId}` | — |
| `createEmailShare` | POST `order/{contentId}` | `{ ticketIds: ticketIds.map(Number), channel: 'email', email }` |
| `createLinkShare` | POST `order/{contentId}` | `{ ticketIds: …, channel: 'link', email: null }`; returns `parseShareLinkUrl` |
| `cancelTicketShare` | POST `order/{contentId}/tickets/{ticketId}/cancel` | no body |
| `getInvite` | GET `invite/current` | header `X-Share-Token: token` |
| `acceptInvite` | POST `invite/current/accept` | `{ inviteKey }`, header `X-Share-Token` |
| `getSharedOrder` | GET `{shareId}/order` | — |
| `getSharedTickets` | POST `{shareId}/tickets` | no body |
| `getSharedGoogleWalletUrl` | GET `{shareId}/wallet/google/{ticketId}` | returns `parseGoogleWalletUrl(data.url)` |
| `getShareFileRequest` | builds `{shareId}/wallet/apple/{id}?lang=…`, or `{shareId}/download?ticketIds=a,b&lang=…` | returns `{ url, headers }`; no request. "Fresh" means the same `waitForRefresh()` and expiry pre-check as `request`, then the current token; `headers` is `{}` when signed out |

   - **Failure logging:** `logEvent('ticket_share_failed', { status, error_code })` only. Never pass a body, header,
     token or URL to `logEvent`, and never call or name `formatApiErrorParams` anywhere in `ticketShares.ts`, comments
     included: block 5's negative grep matches comments too.
5. `src/helpers/shareTicketsFlag.ts`: `isShareTicketsEnabled` requires `@react-native-firebase/remote-config` inside the
   function body (lazy, so jest can import `linking.js`). The package's entry is an ESM `export default`
   (`lib/index.js:382`), so the bare `require(...)` is not callable (precedent `linking.js:113`). The flag defaults to
   on (D4), and until a native Remote Config call has resolved in this JS runtime every value is empty
   (`lib/index.js:57`) and reads source `static` (`:100-105`), whose `asBoolean()` is `false`
   (`lib/RemoteConfigValue.js:24-27`). So the body is:
   ```ts
   const value = require('@react-native-firebase/remote-config').default().getValue(SHARE_TICKETS_FLAG);
   return value.getSource() === 'static' ? true : value.asBoolean();
   ```
   (`getValue`, `lib/index.js:95`; `getSource`, `RemoteConfigValue.js:48-50`). The `shareRules` contract test runs this
   body against a factory mock of the package. Prototyped in a scratch clone: eslint `--max-warnings 0`, prettier and
   tsc are clean on it.
6. `src/hooks/useRemoteConfig.ts`: add `share_tickets_enabled: true` to `REMOTE_CONFIG_DEFAULTS` only. Add no
   accessor: every caller uses step 5's helper, because each `useRemoteConfig()` mount runs its own fetch (D4).
7. `src/store/useShareInviteStore.ts`: plain `create()` with no `persist` and no `reactotronZustand`, so the token
   never reaches MMKV or Reactotron. Export it from `src/store/index.ts`.
8. `src/screens/OrderDetails/SharedOrderContext.tsx`: `createContext<SharedOrderValue | null>(null)`, the provider and
   the hook.
9. `src/constants/routes.ts`: `SHARE_ROUTES`. `src/api/index.ts`: re-export every `ticketShares` function and
   `ShareApiError`, in the file's existing named style. Block 5 greps `ShareApiError` in `src/api/index.ts` and
   `useShareInviteStore` in `src/store/index.ts`, and requires `share_tickets_enabled: true` in `useRemoteConfig.ts`.

## Tests (binding names)
Turn these green; never rename or edit them.
- `__tests__/ticketSharesApi.test.ts`, 11 tests:
  - `sends the bearer token, no x-csrf and no cookie on an owner call`
  - `sends lang el for Greek and en for every other app language`
  - `sends X-Share-Token only on the invite routes` (it calls every request function and also asserts each one's
    method, path and body against the routes table in step 4)
  - `rejects a 2xx answer that is not an object`
  - `omits Authorization when signed out`
  - `posts ticket ids as numbers with the channel and email`
  - `refreshes the token once and retries once on 403 32000`
  - `gives up after a second 403 32000 with code 32000`
  - `maps a 422 errorCode to ShareApiError.code and errorCode 0 to null`
  - `reads the Google wallet url from a bearer call`
  - `never routes through NativeHttpClient on Android`
- `__tests__/ticketSharesMapping.test.ts`, 8 tests:
  - `parses share status with string ticket ids`
  - `treats a missing tickets list as empty`
  - `parses an inactive invite with no event`
  - `parses a live invite with the masked email for otherAccount`
  - `blanks contentId on every shared ticket`
  - `maps the shared order through the order-details mapper and keeps sharedBy`
  - `rejects a Google wallet url that is not https`
  - `keeps only share error codes 32000-32011`
- `__tests__/shareRules.test.ts`, 9 tests:
  - `validates email: trims, empty, format, ok`
  - `offers Send tickets when canShare or reason guest only`
  - `skips step 2 for one available ticket and counts steps`
  - `starts at guest when not signed in`
  - `maps email errors 32004-32006 to the field and the rest to generic`
  - `maps accept failures to inactive, reload or error`
  - `builds owner labels only for pending and accepted, never on a cancelled ticket`
  - `reads the shareId from a shared order path`
  - `reads the flag as on until Remote Config has a value` (it factory-mocks `@react-native-firebase/remote-config`:
    source `static` must read on, source `remote` with `false` must read off)

**Red proof** — the mutations that must turn a test red:
- remove `withCredentials: false`;
- send the raw language code;
- retry without the "first time only" guard;
- retry with the pre-refresh `Authorization` header;
- drop the 2xx object guard;
- route through `httpClient`;
- keep the zero GUID;
- keep `errorCode` 0;
- skip step 2 for one pending row;
- label a `CN` ticket;
- return `value.asBoolean()` alone in `isShareTicketsEnabled`.

## Done when
- `node_modules/.bin/jest __tests__/ticketSharesApi.test.ts __tests__/ticketSharesMapping.test.ts __tests__/shareRules.test.ts`
  exits 0 with `Tests: 28 passed, 28 total`.
- `node_modules/.bin/tsc --noEmit -p tsconfig.json | rg "^src/(types/ticketShares|mappings/getTicketShares|api/(ticketShares|index)|helpers/(ticketShareRules|shareTicketsFlag)|store/(useShareInviteStore|index)|screens/OrderDetails/SharedOrderContext|constants/routes|hooks/useRemoteConfig)\.tsx?\("`
  prints nothing (all 11 files are at 0 in block 2's map).
- `node_modules/.bin/eslint --max-warnings 0` and `node_modules/.bin/prettier --check --end-of-line auto` pass on the
  seven new files; the four modified files keep 0 eslint errors.

## Constraints and traps
- **Size:** no new file over 400 lines and no function over 50; split `request` helpers if needed. `routes.ts` (86
  lines) and `useRemoteConfig.ts` (121) stay well under the cap.
- **Jest:** `react-native-config` and `@react-native-firebase/*` are native. Your modules may import
  `react-native-config` at the top, since the tests mock it. Remote Config must stay lazy (step 5).
- **Token hygiene (D14):** the token appears only in the `X-Share-Token` header. Never log it or put it in a URL; that
  includes the `__DEV__` `console.log`s. Note that the
  `src/api/authInterceptor.ts:110-149` response interceptor still runs, and it ignores JSON answers.
- **No `skipAuth` or `httpClient`** import in `ticketShares.ts`.
- **No error handling for impossible cases.** A parse failure throws `Error`, and callers show the generic line.
- Knowledge: → knowledge:concerns/android-post-double-send.md;
  → knowledge:patterns.md#oauth-401-handling-is-duplicated-near-verbatim-between-axios-interceptors-and-the-native-http-client-wrapper.

## Report
Files changed with line counts; the Done-when output verbatim; one `Red proof` line per mutation above (the red line,
then the green line after the revert); assumptions; mistakes and their fixes; anything unresolved.
