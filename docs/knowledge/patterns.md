# Patterns

> Architectural patterns and design decisions found in the codebase.
> Guarded, not frozen — add discoveries as new sections; correct a wrong claim in place with knowledge-replace.py; never hand-delete.

Write one self-contained `##` section per finding, naming concrete symbols and paths inline — the injected digest quotes only each heading's first content line, so a finding split across sections may never surface.

## Two divergent Error UI components with the same export name and no shared usage rule
<!-- meta: status=current confidence=verified scope=error-handling last-verified=2026-09-18 -->
`src/components/errorHandling/Error.tsx` and `src/components/errorHandling/ErrorScreen.tsx` both default-export a component literally named `Error`, both render the same `errorImage_3d.png` + title/subtitle/`PrimaryButton` layout, but differ in a Lottie gradient background and optional vs required `onPressTryAgain` — `src/components/errorHandling/Error.tsx:12-46` vs `src/components/errorHandling/ErrorScreen.tsx:11-41`. No shared base component; callers pick one file by import path, not by a prop flag.

## API-error-to-toast path: axios error → formatApiErrorParams → logEvent, toast text is hardcoded per screen
<!-- meta: status=current confidence=verified scope=error-handling last-verified=2026-09-18 -->
Catch blocks across `src/api/*.ts` call `logEvent(<event>_failed, formatApiErrorParams(error, payload))` (e.g. `src/api/auth.ts:121-124`, `src/api/orders.ts:29-31`, `src/api/home.ts:73-80`) which sanitizes/truncates `error.message`, `error.response.status`, and response/request bodies to ≤100 chars (`src/helpers/analyticsHelper.ts:36-62`) before sending to Firebase Analytics — never rethrown user-facing text. Toasts shown to the user come from static, per-screen-scoped constant objects in `src/constants/toast.ts` (`ProfileToastTypes`, `SettingsToastTypes`, `HomeToastTypes`, `SearchToastTypes`, `OrderDetailsToastTypes`), all sharing the literal string `'Something went wrong. Please try again.'` for the error toast (`src/constants/toast.ts:12-70`) — API error detail never reaches the toast text.

## Olympiacos and KOK special-casing is keyed by producer ID and domain codes (FinalizeErrorCode 70001, TicketPersonReasonCode 101-112 / 201-213), not HTTP status
<!-- meta: status=current confidence=verified scope=reservation last-verified=2026-09-18 -->
`src/hooks/useSubmitReservation.ts:12-79` defines `FinalizeErrorCode.OlympiacosAccessDenied = 70001` (checked at `src/screens/Reservation/ReservationPaymentMethods.tsx:148-149` to open `ReservationOlympiacosAccessSheet`), `TicketPersonReasonCode` values 101-108 (coupon/member-card), shared athletic-event codes 109-112/401/403 (fancard), and KOK codes 201-213 (`KOKMissingFancard`..`KOKUseOtherMethod`, `:65-78`); the branches are gated by `PRODUCER_ID_OLYMPIACOS = 2538` / `PRODUCER_ID_KOK = 4420` (`src/types/reservation.ts:316-317`). HTTP 401 in this codebase is generic OAuth bearer-token expiry handling (`src/api/authInterceptor.ts:192`, `src/api/httpClient.ts:152-196`) and unrelated. An earlier bootstrap glossary entry that tied Olympiacos to HTTP 401/402 was corrected in place on 2026-09-18 (→ knowledge:glossary.md#terms).

## OAuth 401 handling is duplicated near-verbatim between axios interceptors and the native HTTP client wrapper
<!-- meta: status=current confidence=verified scope=auth last-verified=2026-09-18 -->
`src/api/authInterceptor.ts` (axios global interceptors, iOS + Android-non-native paths) and `src/api/httpClient.ts` (Android native-OkHttp wrapper, falls back to axios) each independently reimplement: a `failedQueue` array + `processQueue`, an `isTokenExpired` 1-minute-buffer check, and a refresh-then-retry-with-queued-requests flow — `src/api/authInterceptor.ts:5-29,117-245` vs `src/api/httpClient.ts:53-196`. Both funnel through the same singleton `tokenRefreshManager.ts` (`isCurrentlyRefreshing`/`waitForRefresh`/`setRefreshPromise`, `src/api/tokenRefreshManager.ts:1-28`) to avoid concurrent refreshes across the two code paths, but the queue/retry logic itself is copy-pasted, not shared (→ knowledge:architecture.md#httpclientts-and-authinterceptorts-independently-re-implement-the-same-token-refresh401-logic-on-the-same-global-axios-instance).

## Session cookie (www.more.com) is re-established independently of the bearer-token refresh, keyed by URL shape
<!-- meta: status=current confidence=verified scope=auth last-verified=2026-11-23 -->
Many `www.more.com/_api/*` endpoints accept a cookie session; when that session expires the backend returns HTTP 200 with an HTML login page instead of a 401, detected by `isHtmlLoginPage` sniffing `content-type`/`<!DOCTYPE` (`src/api/authInterceptor.ts:110-115`) and re-established by re-calling `getUserCookie` from `src/api/auth.ts:92-125` then retrying the original request (`src/api/authInterceptor.ts:130-149`, mirrored for the native client at `src/api/httpClient.ts:97-114`). Bearer injection is NOT skipped for `www.more.com`: `httpClient` attaches `Authorization: Bearer` to every call whose URL lacks `/token-signin` and `/oauth/` (GET, PUT, DELETE always; POST unless `skipAuth`, `src/api/httpClient.ts:211,246-252,296,337`). The axios request interceptor's skip list is `/token-signin`, `/oauth/`, `/_api/follow` and `config.baseURL?.includes('www.more.com')` (`src/api/authInterceptor.ts:43-47`), and the last test is dead because no caller sets a `baseURL`. Corrected 2026-11-23; the earlier text said `www.more.com` was excluded from bearer injection.

## Zustand stores use MMKV persist with a literal placeholder encryption key across the whole app
<!-- meta: status=current confidence=verified scope=state-management last-verified=2026-09-18 -->
All five persisted-with-encryption stores (`useAuthStore`, `useUserStore`, `useOrdersStore`, `useEventsStore`, `useNotificationsStore`) construct their MMKV instance with `encryptionKey: 'to_be_replaced'` verbatim — `src/store/useAuthStore.ts:16`, `src/store/useUserStore.ts:11`, `src/store/useOrdersStore.ts:20`, `src/store/useNotificationsStore.ts:10`, `src/store/useEventsStore.ts:19`; `useReservationStore` (`src/store/useReservationStore.ts:15`) sets no key at all. `useAuthStore.ts`, `useUserStore.ts` and `useNotificationsStore.ts` additionally share the same MMKV storage `id: 'token-storage'` (`src/store/useAuthStore.ts:14-17`, `src/store/useUserStore.ts:9-12`, `src/store/useNotificationsStore.ts:8-11`) — no collision because zustand's `persist` `name` key differs (`'auth-storage'`, `'user-store'`, `'notification-store'`), but all three stores' persisted JSON lives in the same underlying MMKV file.

## Zustand store shape: create → reactotronZustand wrapper → persist(mmkvStorage adapter), logout cascades across stores
<!-- meta: status=current confidence=verified scope=state-management last-verified=2026-09-18 -->
Every store follows `create<T>()(persist(reactotronZustand((set, get) => ({...}), 'Store Name'), { name, storage: createJSONStorage(() => mmkvStorage), partialize })` — `src/store/useAuthStore.ts:44-156`. `reactotronZustand` is a no-op passthrough in production and only wraps `set` to mirror state to Reactotron when `__DEV__ && console.tron` (`src/config/ReactotronZustand.ts:15-36`). Logout/auth-loss is a fan-out: `useAuthStore.completeLogout`/`onRehydrateStorage` on failed rehydration calls `useUserStore.getState().resetUserStore()`, `useEventStore.getState().resetFavourites()`, `useOrdersStore.getState().clearUserData()` in sequence (`src/store/useAuthStore.ts:75-80,136-148`) — there's no central "on logout" event bus, each store's cleanup is called explicitly by name from `useAuthStore`.

## Store consumption favors whole-store destructuring over per-field selectors
<!-- meta: status=current confidence=inferred scope=state-management last-verified=2026-09-18 -->
Screens typically call `const { a, b, c } = useUserStore();` / `useEventStore();` rather than `useUserStore((s) => s.a)` — e.g. `src/screens/Home/HomeScreen.tsx:53,74-75` destructures `useUserStore()`, `useEventStore()`, and `useAuthStore()` wholesale. Per-field selector usage exists (e.g. `useInitializeMap.ts:52-53`: `useEventStore((state) => state.resetFilters)`) but is the minority pattern, mostly inside hooks rather than screen components.

## Analytics call-site convention is (name, section, position|url) — one hook violates its own helper's signature
<!-- meta: status=current confidence=verified scope=analytics last-verified=2026-09-18 -->
`logBannerView`/`logBannerClick` take `(bannerName, sectionName, bannerPosition|destinationUrl)` (`src/helpers/analyticsHelper.ts:87-106`), and every screen call site follows that 3-arg shape — `src/screens/Home/HomeCarousel.tsx:62,68`, `HomeSection.tsx:34,48`, `HomeArtsSection.tsx:39,55`. `src/hooks/useBannerTracking.ts:30` calls `logBannerView(bannerName, position)` with only 2 arguments — `position` (a number) lands in the `sectionName: string` parameter and `bannerPosition` is `undefined`, so a screen adopting this hook would log a broken banner_view event. The hook currently has zero importers (→ knowledge:entry-points.md#hooks-catalogue-srchooks), so the defect is latent, not live.

## Third-party event SDKs (Meta, TikTok, Google Ads) share a lazy-import + Android-disabled + __DEV__-console-mirror shape
<!-- meta: status=current confidence=verified scope=analytics last-verified=2026-09-18 -->
`src/utils/MetaEventsLogger.ts:14-27` lazy-imports `react-native-fbsdk-next` only on iOS (Android has the SDK disabled in `react-native.config.js`, logging natively instead via `MainApplication.kt`) and mirrors every call to `console.log` when `__DEV__` (`MetaEventsLogger.ts:38-50`). `src/utils/GoogleAdsTracking.ts:16-37` is iOS-only for install/conversion tracking (Android relies on Play Install Referrer) and follows the same `__DEV__`-gated console-mirror convention. `TikTokEventsLogger.ts` follows the same shape (9 `console.log` + 17 `__DEV__` guards). None of the three SDK wrappers share a common interface/base — each reimplements the platform-branch + dev-log convention independently.

## Breadcrumbs fan out to both Crashlytics and Microsoft Clarity from one call
<!-- meta: status=current confidence=verified scope=analytics last-verified=2026-09-18 -->
`logBreadcrumb` in `src/helpers/breadcrumbs.ts:39-80` is the single entry point that writes to `@react-native-firebase/crashlytics` (`log`/`setAttribute`) and `@microsoft/react-native-clarity` (`setCustomTag`) simultaneously, plus an in-memory ring buffer capped at `MAX_BREADCRUMBS_IN_MEMORY = 100` (`breadcrumbs.ts:26-27,71-74`). Category-specific wrappers (`logScreenView`, `logUserAction`, `logApiCall`, `logStateChange`, `logLifecycleEvent`, `logBusinessEvent`) all funnel through this one function rather than calling Crashlytics/Clarity directly.

## Deferred/ANR-avoidance idiom recurs in map and location code beyond App.tsx
<!-- meta: status=current confidence=verified scope=performance last-verified=2026-09-18 -->
`InteractionManager.runAfterInteractions` gates `isScreenReady` on Android only inside `useInitializeMap.ts:115-126` (map screen mount), and a plain `setTimeout(..., 300)` gates `animateToUserLocation` after map-ready (`useInitializeMap.ts:171-177`) to avoid animating before native map layout settles. `useFilterByRegion.ts` and `screens/Search/ExploreScreen.tsx`/`CustomMap.tsx` also import `InteractionManager` (grep-confirmed, not read in full) — the idiom is scoped to the Search/Map feature plus the SDK init in `App.tsx:257-300`, not spread generically across screens.

## Permission flows: react-native-permissions request → RESULTS switch → logEvent + Alert-to-Settings, one-time-grant special case
<!-- meta: status=current confidence=verified scope=permissions last-verified=2026-09-18 -->
`requestLocationPermission` (`src/helpers/permissions.ts:36-169`) and `requestNotificationPermission` (`permissions.ts:194-291`) both switch on `RESULTS.GRANTED/BLOCKED/DENIED` from `react-native-permissions`, log a `location_permission_granted/denied` or equivalent event via `logEvent` on every branch, and on `BLOCKED` show an `Alert.alert` with an "Open Settings" action that re-checks permission via an `AppState.addEventListener('change', ...)` listener once the user returns from Settings. Android-only special case: for one-time location grants, a native `LocationPermissionModule.requestIfOneTime()` call re-prompts because `react-native-permissions` silently reports `GRANTED` for active one-time grants (`permissions.ts:50-71`, ticket `EVP-12453`). `usePermissions.tsx:23-34` treats Android photo-library access as always-granted (system picker handles its own scoping) with no native permission check at all.

## Link order screen in search stack
<!-- meta: status=current confidence=verified scope=link-order-screen-in-search-stack last-verified=2026-11-02 -->
`LinkOrderScreen` (the vending-machine "claim this order" screen, `src/screens/LinkOrder/LinkOrderScreen.tsx`) is regist
1 sections; last added 2026-11-02.
Moved to → knowledge:patterns/link-order-screen-in-search-stack.md.

## Leave to Home tab
<!-- meta: status=current confidence=verified scope=leave-to-home-tab last-verified=2026-11-05 -->
useLeaveToHomeTab + buildLeaveToHomeState close a screen and land on Home without remounting MainNavigator.
1 sections; last added 2026-11-05.
Moved to → knowledge:patterns/leave-to-home-tab.md.

## Ticket holder after purchase
<!-- meta: status=current confidence=verified scope=ticket-holder-after-purchase last-verified=2026-12-03 -->
A ticket is pending only when the server sends `holderDetailsMissing === true` (`isHolderPending`, `src/screens/OrderDet
4 sections; last added 2026-12-03.
Moved to → knowledge:patterns/ticket-holder-after-purchase.md.

## Share tickets client and token
<!-- meta: status=current confidence=verified scope=share-tickets-client last-verified=2026-11-23 -->
The share client calls axios directly (no httpClient) and the invite token lives in memory only.
2 sections; last added 2026-11-23.
Moved to → knowledge:patterns/share-tickets-client.md.

## Tab-level reset
<!-- meta: status=current confidence=verified scope=tab-level-reset last-verified=2026-11-24 -->
resetOrdersTab: navigate to the tab, then reset with the spread tab state (stale: false), so warm deep links do not replay.
1 sections; last added 2026-11-24.
Moved to → knowledge:patterns/tab-level-reset.md.

## Design source precedence: prototype vs Figma and plans
<!-- meta: status=current confidence=verified scope=design-source-precedence last-verified=2026-12-03 -->
Owner rulings on where the HTML prototype overrides Figma or plan decisions for share tickets and ticket holder UI.
11 sections; last added 2026-12-03.
Moved to → knowledge:patterns/design-source-precedence.md.

## Sheet bottom inset
<!-- meta: status=current confidence=verified scope=sheet-bottom-inset last-verified=2026-11-26 -->
useSheetBottomInset: designed padding plus the Android inset under every sheet; caps subtract it
1 sections; last added 2026-11-26.
Moved to → knowledge:patterns/sheet-bottom-inset.md.

## Ticket card label and carousel start
<!-- meta: status=current confidence=verified scope=ticket-card-label-and-carousel-start last-verified=2026-11-27 -->
getTicketLabel and TICKET_LABEL_COLORS drive pill and border; ItemCarousel opens on a start index read once, one page per cell.
2 sections; last added 2026-11-27.
Moved to → knowledge:patterns/ticket-card-label-and-carousel-start.md.
