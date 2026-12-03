# Concerns & Technical Debt

> Technical debt, warnings, issues, and improvements needed.
> Guarded, not frozen — add discoveries as new sections; correct a wrong claim in place with knowledge-replace.py; never hand-delete.

Write one self-contained `##` section per finding, naming concrete symbols and paths inline — the injected digest quotes only each heading's first content line, so a finding split across sections may never surface.

## Open Questions
<!-- meta: status=current confidence=speculative scope=meta -->
<!-- Append unresolved decisions here. When resolved, promote the answer to patterns.md
     as a new `## Decision — X` section, and leave a pointer here. -->

Format each as a `### Question — short title` paragraph that names the
ambiguity, the options considered, and what evidence would resolve it.

### Question — how does the iOS `More Preview` scheme select `.env.staging`?
`.env.staging` sits next to `.env` and `ios/More.xcodeproj/xcshareddata/xcschemes/More Preview.xcscheme` exists, but no `ENVFILE` wiring was read during bootstrap. Resolve by reading the scheme's pre-actions / build settings and `android/app/build.gradle` `project.ext.envConfigFiles`.
Resolved 2026-09-18: Android switches on the Gradle task name (`android/app/build.gradle:78-84`); iOS has no hook at all and needs `ENVFILE=.env.staging` in the invoking shell — → knowledge:stack.md#env-file-selection-android-switches-on-gradle-task-name-ios-has-no-equivalent-mechanism-at-all.

### Question — Is the MMKV `encryptionKey: 'to_be_replaced'` literal intentional for this release or a known-pending fix?
`src/store/useAuthStore.ts:16` (and four sibling stores) reads as a placeholder that was never wired to a real per-device secret (e.g. Keychain/Keystore-backed key). Resolve by checking whether a follow-up ticket/PR already replaces this before `release/1.4` ships, or whether it has shipped this way in prior releases too (`git log -p -S to_be_replaced -- src/store`). Changing the key invalidates every existing user's persisted auth, so the fix needs a migration path.

### Question — Does anything consume WebView console output in release builds?
`src/screens/Home/helpers/webViewHelpers.ts:56-58` logs the cookie string inside the WebView's own JS console. If `react-native-webview`'s `onMessage`/console-forwarding is not wired up, this is inert noise only reachable via physical remote debugging; if some crash/log-forwarding SDK (Crashlytics breadcrumbs, Clarity) captures WebView console output, it becomes a remote leak. Check WebView `onMessage` handlers and the Clarity WebView config for console bridging.

### Question — Is the commented-out Teller API key in `src/api/orderDetails.ts:287` still live?
Confirm with the backend team whether the key embedded there has been rotated/revoked since the block was commented out; if still valid, treat as an active incident, not just cleanup.

### Question — Does the iOS archive/export step override `aps-environment=development` from `More.entitlements`?
All four build configs sign with `ios/More/More.entitlements`, which hardcodes `aps-environment=development` (→ knowledge:stack.md#ios-infoplist-and-entitlements-two-entitlement-files-exist-but-neither-build-config-uses-them). Xcode normally rewrites this from the distribution provisioning profile at export, so production pushes may work regardless; confirm from a release IPA's embedded entitlements (`codesign -d --entitlements :- <app>`) before treating it as a live defect.

## Committed secrets in .env files
<!-- meta: status=current confidence=verified scope=security last-verified=2026-09-18 -->
`.env` and `.env.staging` are tracked (`git ls-files .env .env.staging` lists both) even though `.gitignore` ends with `*.env` — the ignore rule was added after the files were committed, so it has no effect on them. They hold TX_TOKEN, INTERCOM_*_API_KEY, CLARITY_APP_ID, GOOGLE_MAPS_API_KEY_*, AUTH_TOKEN, AUTH_COOKIE and the OIDC client config. Rotation needs `git rm --cached` plus history scrubbing; until then treat every value in them as exposed to anyone with repo read access.

## Android OkHttp trusts all certificates and skips hostname verification in every build
<!-- meta: status=current confidence=verified scope=security last-verified=2026-09-18 -->
`android/app/src/main/java/com/more/morecom/MainApplication.kt` `configureOkHttp()` installs a `trustAllCerts` `X509TrustManager` and `.hostnameVerifier { _, _ -> true }` unconditionally; only the logging level is gated on `BuildConfig.DEBUG`, despite the "DEBUG ONLY" comment. Every React Native `fetch`/axios call on Android therefore accepts any TLS certificate (MITM exposure for auth tokens and order data). Fix: gate the `sslSocketFactory`/`hostnameVerifier` on `BuildConfig.DEBUG` or remove them.

## Third-party keys duplicated as literals in native code
<!-- meta: status=current confidence=verified scope=security last-verified=2026-09-18 -->
`MainApplication.kt` hardcodes the Firebase `FirebaseOptions` (api key, app id, sender id), the Intercom Android SDK key, and the Huawei Maps API key; `ios/More/AppDelegate.swift` hardcodes the Intercom iOS key. `.env` carries INTERCOM_ANDROID_API_KEY / INTERCOM_IOS_API_KEY / INTERCOM_APP_ID as well, so the two copies can drift silently. `GoogleService-Info.plist` is committed twice (`ios/` and `ios/More/`) alongside `android/app/google-services.json`.

## Placeholder Google Maps key in orderDetailsHelpers
<!-- meta: status=current confidence=verified scope=orders last-verified=2026-09-18 -->
`src/utils/orderDetailsHelpers.ts:268` sets `const apiKey = 'YOUR_GOOGLE_MAPS_API_KEY'; // TODO: Add to environment config`. Whatever consumes it is broken or silently degraded in production; it should read `Config.GOOGLE_MAPS_API_KEY_IOS/ANDROID`, which already exist in `.env` (and need adding to `src/types/react-native-config.d.ts`).

## Test coverage is one smoke test and no hooks enforce lint or commit format
<!-- meta: status=current confidence=verified scope=quality last-verified=2026-11-23 -->
Tests live only in `__tests__/` (nine files at `4dd29485`: `App.test.tsx`, `InitializationWrapper.test.tsx`, `NoInternetScreen.test.tsx`, `leaveToHomeState.test.ts`, `linking.test.js`, `mapOrderDetails.test.ts`, `netinfoNativeInterface.test.ts`, `networkState.test.ts`, `useAppLifecycle.test.tsx`); `src/` has zero `*.test.*` files. `jest.config.js` is `preset: 'react-native'` with no native-module mocks, so each test mocks what it imports and `App.test.tsx` fails (→ knowledge:concerns.md#all-three-repo-gates-tsc-eslint-jest-are-red-at-head-264e9d80--scope-any-plans-gate-to-the-files-it-writes). `lefthook.yml` is the unmodified upstream example, so the declared `commitlint` config and `yarn lint` run only by hand. No CI configuration is in the repo. Corrected 2026-11-23: the earlier text called `App.test.tsx` the only test.

## Thirteen source files exceed the 400-line limit
<!-- meta: status=current confidence=verified scope=size last-verified=2026-11-24 -->
`src/screens/Profile/MyProfile/components/CountriesList/countriesData.ts` 1450 (data), `src/screens/Home/EventDetailsScreen.tsx` 1398, `src/api/mockData.ts` 1344, `src/screens/Search/ExploreScreen.tsx` 741, `src/hooks/useInitialize.ts` 695, `src/mappings/getEvents.ts` 567, `src/utils/pdfHelpers.ts` 500, `src/screens/Search/hooks/useVisibleEvents.ts` 500, `src/navigation/MainNavigator.tsx` 437, `src/screens/Search/RecentlySearched.tsx` 431, `src/screens/Orders/OrderHistory.tsx` 424, `src/helpers/performanceMonitoring.ts` 422, `src/screens/Home/HomeScreen.tsx` 403. `EventDetailsScreen.tsx` and `useInitialize.ts` are the riskiest to touch — logic-dense, not data.

## Suspicious or stale dependency declarations
<!-- meta: status=current confidence=inferred scope=deps last-verified=2026-09-18 -->
`package.json` lists `react-native-skia` ^0.0.1 (not the real `@shopify/react-native-skia`), `@microsoft/clarity-mcp-server` ^2.0.1 (an MCP server in a mobile app's runtime deps), `react-native-codegen` ^0.70.7 (superseded by RN's bundled `@react-native/codegen`), and `metro-react-native-babel-preset` 0.76.8 next to `@react-native/babel-preset` 0.81.6. The `@auth` alias in `tsconfig.json`/`babel.config.js` targets a non-existent `src/auth`. `patches/react-native-fast-image+8.6.3.patch.backup` is dead clutter. Verify each is unused before removing (`yarn remove`, never a manifest hand-edit).

## Production crash history and its load-bearing fixes live in CRASH_REPORT.md
<!-- meta: status=current confidence=verified scope=stability last-verified=2026-09-18 -->
Root-level `CRASH_REPORT.md` catalogues CRASH-001..006 (Android) and iOS-001..003 with Crashlytics IDs, root causes and files changed. Constraints it records: `MainApplication.kt` SoLoader-before-OkHttp order (CRASH-003); 64-bit-only ABI filters + splits (CRASH-002/005); ref guards in `src/screens/Home/HomeCarousel.tsx` and `CarouselItem.tsx` `onLoadEnd` (CRASH-004); 1940–2026 date range and `@react-native-community/datetimepicker` on iOS in `src/screens/Profile/MyProfile/DatePickerModal.tsx` (CRASH-006/iOS-003); Portal instead of RN `Modal` in `src/components/LoaderOverlay.tsx` (iOS-001). Read it before editing any of those files.

## MMKV auth-token store uses a hardcoded, never-rotated encryption key shipped in the JS bundle
<!-- meta: status=current confidence=verified scope=security last-verified=2026-09-18 -->
The MMKV instance backing `useAuthStore`'s persisted access/refresh tokens is "encrypted" with a static literal key that was never replaced, making the encryption reversible by anyone reading the bundle.
- `src/store/useAuthStore.ts:14-16` — `new MMKV({ id: 'token-storage', encryptionKey: 'to_be_replaced' })`; the same literal is used by `useUserStore`, `useNotificationsStore`, `useOrdersStore`, `useEventsStore` (→ knowledge:patterns.md#zustand-stores-use-mmkv-persist-with-a-literal-placeholder-encryption-key-across-the-whole-app).
- Tokens persisted: `partialize` at `src/store/useAuthStore.ts:149-154` stores `tokens`, `isAuthenticated`, `isExternalAccount`, `authCookie` — i.e. full OAuth tokens plus the mini-site session cookie, all "encrypted" with the same hardcoded string on every install.
- Distinct from the `.env` secret leak — this is an app-logic key, not a config value. A per-device key from Keychain/Keystore is the usual fix.

## Live-looking third-party API key committed inside dead, commented-out code
<!-- meta: status=current confidence=verified scope=security last-verified=2026-09-18 -->
A commented-out `cancelTickets` function still embeds a full bearer-style API key literal in a request header, so it ships in source/git history despite being unreachable code.
- `src/api/orderDetails.ts:261-295` — commented block sets `'X-Teller-Api-Key': '<long alphanumeric literal>'` against a hardcoded `teller.more.com` URL (value deliberately not reproduced here). Delete the block or move the key to config and rotate it — it is a plaintext credential leak independent of the `.env` issue already on file. The live `cancelTickets` is at `orderDetails.ts:230-259`.

## WebView cookie-injection helper logs the live auth-cookie value and issues 30-day cross-site cookies
<!-- meta: status=current confidence=verified scope=security last-verified=2026-09-18 -->
The mini-site WebView bridge prints the raw `document.cookie` string (containing the injected `AUTH_COOKIE`/`AUTH_TOKEN` values) via injected JS `console.log`, unconditionally (no `__DEV__` gate), and sets those cookies with 30-day `max-age`, `SameSite=None`.
- `src/screens/Home/helpers/webViewHelpers.ts:56-58` — `console.log('[WebView] Current cookies:', document.cookie);` runs inside the WebView's JS context on every navigation with valid auth, always injected (no dev check).
- Same pattern duplicated in `src/screens/Home/helpers/cookieHelpers.ts:135-163` (`generateCookieInjectionScript`), and native `CookieManager.set` calls at `cookieHelpers.ts:70-95` also use 30-day expiry, `secure: true`, no `SameSite` restriction on the native side.
- Anyone with WebView remote-debugging access (Safari Web Inspector / Chrome DevTools) to a device running a release build can read the session token straight from this log line.

## Native RN logs the full push-notification payload unconditionally
<!-- meta: status=current confidence=verified scope=logging last-verified=2026-09-18 -->
Deep-link/notification handling logs the entire FCM `remoteMessage` object to console with no `__DEV__` guard, on both cold-start and background-tap paths.
- `src/navigation/RootNavigation.tsx:39` — `console.log('Notification caused app to open from background:', remoteMessage);`
- `src/navigation/RootNavigation.tsx:53` — same for quit-state launch.
- Total `console.log|warn|error` occurrences across `src/`: 235 across 62 files (pattern `console\.(log|warn|error)`); most are ad-hoc, not systematically `__DEV__`-gated — e.g. unconditional `console.log`/`console.error` in `App.tsx:128,173,186,197` and `src/store/useAuthStore.ts:114,125,139` (token-refresh-failure logs, not payload-bearing but always-on in release).
- Reactotron (`src/config/ReactotronConfig.ts:34-111`) is fully gated behind `if (__DEV__)`, including the axios request/response body dumps in `setupReactotronAxiosTracking` (`ReactotronConfig.ts:113-163`) — not reachable in release builds. This part is safe.

## Token-refresh race/staleness across App.tsx, authInterceptor.ts, and hydration gating
<!-- meta: status=current confidence=verified scope=race-condition last-verified=2026-09-18 -->
Two independent staleness issues around bearer-token refresh, on top of the concurrency machinery in `tokenRefreshManager.ts`.
- `src/api/authInterceptor.ts:40` destructures `{ tokens, refresh }` from the store, then `await waitForRefresh()` at line 53, then checks `isTokenExpired(tokens.accessTokenExpirationDate)` at line 56 using the **pre-wait** `tokens` snapshot — after another in-flight refresh completes, this can needlessly re-trigger a refresh (or, if the snapshot looked already-expired, redundantly wait again) instead of re-reading `useAuthStore.getState().tokens` post-wait.
- `src/navigation/RootNavigation.tsx:22-29` gates initial navigation only on `useUserStore.persist.hasHydrated()`/`onFinishHydration`; `useAuthStore` (holding `tokens`/`isAuthenticated`) is rehydrated fire-and-forget at module load (`src/store/useAuthStore.ts:159-162`) with nothing awaiting it — a render can occur before token rehydration finishes.

## Error swallowing in InitializationWrapper risks an unhandled rejection and silently hides Intercom failures
<!-- meta: status=current confidence=verified scope=error-handling last-verified=2026-09-18 -->
The rethrow-only helper is called a second, unguarded time inside its own catch block, and the guest-user path has a fully empty catch.
- `InitializationWrapper.tsx:22-36` — `updateUserParameters` catches and `throw error;` (rethrow-only).
- `InitializationWrapper.tsx:43-55` — on failure of `Intercom.logout()`/`loginUserWithUserAttributes()`, the `catch` block (line 53-55) calls `await updateUserParameters()` again with **no** surrounding try/catch; since that function rethrows, a second failure becomes an unhandled promise rejection inside the fire-and-forget async IIFE at line 41-65 (no `.catch` on the `InteractionManager.runAfterInteractions` callback).
- `InitializationWrapper.tsx:56-63` (guest branch) — fully empty `catch (error) {}` silently swallows `Intercom.logout()`/`loginUnidentifiedUser()`/`updateUserParameters()` failures.
- Repo-wide: 161 `catch (...) {` blocks across 53 files (pattern `catch\s*\(\s*[^)]*\s*\)\s*\{`); only 2 files have a same-line fully-empty catch body (`src/screens/Search/hooks/useEdgeMarkerAdjustment.ts`, `src/screens/Profile/SignOutButton.tsx:49-51` area) — most others log via `console.warn/error` before continuing (best-effort pattern), which is intentional in the auth-refresh paths (`useAuthStore.ts:122-126`) but undocumented elsewhere.

## Type-safety erosion concentrated in a handful of files
<!-- meta: status=current confidence=verified scope=type-safety last-verified=2026-09-18 -->
302 occurrences of `: any` / `as any` / `@ts-ignore` / `@ts-expect-error` across 96 files (pattern `: any|as any|@ts-ignore|@ts-expect-error`); worst 5 files: `src/navigation/MainNavigator.tsx` (21), `src/api/httpClient.ts` (15), `src/mappings/getReservation.ts` (13), `src/screens/Reservation/TicketFormField.tsx` (12), `src/api/orderDetails.ts` (10).
- Non-null assertions (`!.`) are rare by comparison — only 7 across 4 files: `src/navigation/navigationEvents.ts:1`, `src/utils/calculateShippingFee.ts`, `src/screens/Search/hooks/useMapPoints.ts` (4), `src/screens/Profile/MyProfile/components/CitiesList/index.tsx`.
- `src/api/authInterceptor.ts:6,36` types the axios queue and `skipAuthInterceptor` flag as `any`, and `src/api/authInterceptor.ts:110` types the HTML-login-page detector's `response` param as `any` — these sit directly on the auth-refresh critical path noted above.

## Accessibility props are almost entirely absent relative to interactive-element usage
<!-- meta: status=current confidence=verified scope=accessibility last-verified=2026-09-18 -->
`TouchableOpacity`/`Pressable` appear 329 times across 85 files, but `accessibilityLabel`/`accessibilityRole` appear only once in the whole `src/` tree.
- Sole hit: `src/screens/Reservation/ReservationContactDetails.tsx:1` (pattern match, single occurrence).
- Every other interactive surface (buttons, chips, carousels, list items) ships with no accessible name/role — screen-reader users cannot navigate the majority of the app.

## Cross-directory duplication is real in one case, absent in three others the bootstrap flagged for review
<!-- meta: status=current confidence=verified scope=duplication last-verified=2026-09-18 -->
Verified `LoginPromptScreen.tsx` vs `ProfileLoginPromptScreen.tsx` share a near-identical `handleLogin` implementation and StyleSheet (`innerContainer`/`image`/`subtitle`) — worth extracting into a shared hook/component.
- `src/screens/LoginPromptScreen.tsx:26-35` vs `src/screens/ProfileLoginPromptScreen.tsx:28-37` — byte-for-byte identical login-loading logic; `LoginPromptScreen.tsx:13,52-54` even renders `ProfileLoginPromptScreen` as a special case, so the duplication is inside a component that already composes the other.
- Checked and found **not** duplicative (correcting the hypothesis): `src/helpers/permissions.ts` (location/biometric/push permission flows) vs `src/utils/trackingPermissions.ts` (ATT/Facebook ad-tracking consent) — disjoint concerns, no overlapping logic.
- `src/helpers/search.ts` (date-range/area/sort label formatting) vs `src/utils/searchUtils.ts` (Greek/Greeklish string normalization via `letterMappings.ts`) — disjoint, no overlap.
- `src/helpers/favourites.ts` (optimistic local Zustand add/remove/rollback) vs `src/api/favourites.ts` (server calls + `CookieManager` cookie-header building) — complementary layers, not duplicates.
- `src/helpers/notifications.ts` contains only a `timeAgo()` formatter (used by `src/screens/Profile/Settings/NotificationsCard.tsx:7,102`), not overlapping with `src/api/notifications.ts` (FCM token registration/deletion calls).

## Confirmed-dead exports beyond the already-known unused dependencies
<!-- meta: status=current confidence=verified scope=dead-code last-verified=2026-09-18 -->
`src/api/mockData.ts` (1344 LOC, already flagged for size) has zero importers anywhere in `src/` — grep for `mockData` across `src/` matches only the file itself.
- `react-native-skia` has zero imports anywhere in `src/` (grep for `react-native-skia` returns no files) — confirms the already-flagged suspicious dependency is fully dead weight, not merely suspicious. `react-native-modal` likewise has zero import sites.
- `src/screens/Search/HuaweiMap.tsx` has no importers, and the hooks `useBannerTracking`, `useRefreshnFocus` (`useRefreshOnFocus`) and `useFocusNotifyOnChangeProps` have none either (→ knowledge:entry-points.md#hooks-catalogue-srchooks).
- `getDisplayName.ts`, `helpers/html.ts`, and `helpers/newGuid.ts` (previously plausible dead-code candidates) are all actually imported and used — `src/screens/Home/HomeHeader.tsx:8` (`toDisplay`), `src/screens/Profile/Settings/NotificationDetailsScreen.tsx:15` + `NotificationSheet.tsx:17` (`inlineEmojiImages`), `src/screens/Onboarding/NotificationsPermissions.tsx:6,23,29` (`newGuid`) — not dead.
- `newGuid.ts` (`src/helpers/newGuid.ts:1-11`, custom UUID-v4-shaped generator with `crypto.randomUUID` + `Math.random` fallback) coexists with `react-native-uuid`, which is used separately in `src/helpers/sessionCorrelation.ts:4` — two ID-generation strategies for the same purpose, not consolidated.

## Localization gaps, a missing keyExtractor, and a lexicographic version-compare bug
<!-- meta: status=current confidence=verified scope=maintainability last-verified=2026-09-18 -->
Assorted maintainer-facing findings from spot checks.
- Hardcoded English strings not wrapped in `t(...)`: `src/screens/Orders/OrderHistory.tsx:311,331` (`<Header title="Orders" .../>` twice), `src/screens/Profile/MyProfile/MobileField.tsx:103` (`"Mobile number"` placeholder text), `src/screens/Profile/helpers/imagePickerUtils.ts:103,127` (`Alert.alert('Error', ...)`).
- `src/screens/Onboarding/CountrySelect.tsx:94-101` — `BottomSheetFlatList` (aliased `FlatList`) has `data`/`renderItem`/`ItemSeparatorComponent`/footer/header but **no `keyExtractor`**, relying on implicit array-index keys.
- `src/hooks/useRemoteConfig.ts:74-75` — `shouldPromptUpdate` compares `currentVersion < minimumRequiredVersion` as **plain strings**, not semver (e.g. `"10.0.0" < "9.0.0"` is `true` lexicographically), so the mandatory-update gate can misfire once the major version reaches double digits.
- FBSDK Android disabling (`react-native.config.js:7-11`) is a deliberately guarded workaround, not a fragile hack: both `src/helpers/sdkInitializers.ts:156-171` and `src/utils/MetaEventsLogger.ts:16-20` check `Platform.OS === 'android'` before touching the JS module, so the native-Kotlin-only path is intentional and functional, not broken.

## Release Seat is scaffolded but disabled — no API, no screen, option commented out
<!-- meta: status=current confidence=verified scope=order-details last-verified=2026-09-20 -->
The backend flag `isReleaseSeatAllowed` (plus `releaseSeatPolicy`, `releaseSeatPolicyDays`, `isReleaseSeatRefundable`) is typed in `src/types/orderDetails.ts:54-57` and mapped in `src/mappings/getOrderDetails.ts:68-71`, but nothing acts on it. The "Release seat" option in `src/screens/OrderDetails/ManageOrder.tsx:70-76` is commented out (since `9d4680b3`, 2026-02-06 "refactor manage order"), the `MODES.RELEASE_SEAT` branch has no render case in the ternary at `ManageOrder.tsx:78-84`, and `src/api/orderDetails.ts` has only `cancelTickets` (`POST /_api/ticket-management/cancel`) with no release endpoint. `ShareTicketCard.tsx:26` accepts `actionMode: 'release'` but no caller passes it. There is no remote-config or feature-flag gate — enabling it is a code change, not a toggle. "Cancel tickets" in the same drawer (`ManageOrder.tsx:63-69`) is likewise commented out even though its API and `CancelTickets` screen exist.

## Android native HttpModule path has no HTML-login-page detection, so cookie-expiry recovery only covers axios traffic
<!-- meta: status=current confidence=verified scope=auth last-verified=2026-09-21 -->
The "session expired → backend returns 200 + HTML login page → re-run `getUserCookie` → retry" recovery lives only in the global axios response interceptor (`isHtmlLoginPage` `src/api/authInterceptor.ts:110-115`, branch `:118-149`). On Android, `httpClient.get/post/put/delete` dispatches first to `NativeHttpClient` (`src/api/httpClient.ts:214-236,262-281,299-320,340-360`), whose Kotlin backend `HttpModule.kt` only raises on non-2xx status (`throwIfErrorStatus`, `android/app/src/main/java/com/more/morecom/HttpModule.kt:14-25`) and returns an HTML body to JS as ordinary `data` (`src/api/NativeHttpClient.ts:66-72,88-94,109-115,125-131`). So a cookie-consuming `www.more.com/_api/*` call on Android that hits an expired session gets HTML as its "result" with no re-fetch; axios interceptors only see Android traffic when the native call throws and the fallback runs. The only Android mitigation is the proactive re-fetch after a bearer refresh (`httpClient.ts:96-115`), which fires only when a bearer refresh actually occurs. Also asymmetric: the axios interceptor excludes `/_api/follow` from bearer injection (`authInterceptor.ts:46`) but `httpClient.ts` has no such exclusion (`:210,251,295,336`); harmless today because `favourites.ts` sets the same header itself. No test references `getUserCookie`, `authCookie`, or `CookieManager`.

## Ticket-holder Phone field: country code is never combined with the number, and the selected prefix leaks out as a synthetic `<attributeId>_prefix` attribute
<!-- meta: status=superseded confidence=verified scope=reservation last-verified=2026-11-22 -->
Resolved in `7beca67c` (2026-09-23): `getTicketPersons` (`src/screens/Reservation/reservationPayloadUtils.ts:71-117`) now drops every `<attributeId>_prefix` key (`:99`) and sends a Phone attribute as `+<prefix> <digits>`, with the prefix read from that key or defaulting to `30` when the dropdown was never touched (`:102-106`). The finalize payload therefore carries the dial code and no synthetic attribute. The UI side is unchanged: the digits live under `field.dynamicAttributeId` and the selection under `` `${field.dynamicAttributeId}_prefix` `` in the per-ticket map (`src/screens/Reservation/ReservationTicketInformation.tsx:237-242`). Whether the server wants the `+30 6912345678` form is still decided by www, not by this repo. The pre-fix description (bare digits, leaked `_prefix` attribute) was written on 2026-09-23 against `474df596` and was corrected in place on 2026-11-22.

## All three repo gates (tsc, eslint, jest) are red at HEAD 264e9d80 — scope any plan's gate to the files it writes
<!-- meta: status=current confidence=verified scope=quality last-verified=2026-11-24 -->
Measured on `release/1.4` at `264e9d80` on 2026-09-25, from the repo root: `node_modules/.bin/tsc --noEmit -p tsconfig.json` exits 2 with 529 `error TS` lines (there is no `typecheck` script in `package.json`; e.g. `src/utils/TikTokEventsLogger.ts:17` cannot resolve `react-native-tiktok-business`); `yarn lint` (`eslint .`) exits 1 with 2290 problems (375 errors, 1915 warnings); `yarn test` exits 1 with "Test Suites: 1 failed, 1 total / Tests: 0 total" because `__tests__/App.test.tsx` imports `App.tsx`, whose `@react-native-community/netinfo` import has no jest mock (`jest.config.js` is `preset: 'react-native'` only). Consequences: a feature plan cannot use the whole-repo gates as its acceptance criteria — it must record per-file baselines for the files it modifies (tsc/eslint error counts must not rise, new files must be clean) and run jest only on tests that do not import `App.tsx`, asserting the number of tests that ran. Repairing the 529 type errors and the missing native-module jest mocks is a separate cleanup task owned by the app team, not by any feature ticket. Per-file tsc baseline for files EVP-13207 touches: `src/screens/OrderDetails/OrderDetailsScreen.tsx` 3, `src/store/useUserStore.ts` 2, `src/helpers/deeplinkHelpers.ts` 2, `src/hooks/useRemoteConfig.ts` 0, `src/components/BottomSheet.tsx` 0, `src/screens/OrderDetails/hooks/useInAppReview.ts` 0.

Corrected 2026-11-24 (measured at `fc4100b0`, `release/1.6.0`): `npx jest --ci` fails only `__tests__/App.test.tsx`, and 19 suites with 108 tests pass. The first failure is now a `SyntaxError` on `react-native-config`'s `import` (`App.tsx:4`, which loads before the netinfo import at `App.tsx:9`), an ES module the preset does not transform (→ knowledge:concerns/jest-untransformed-esm-native-modules.md). `tsc` reports 514 errors and `eslint .` 375 errors with 1923 warnings. The owner statement above covers the type errors and the jest mocks only; it names no owner for lint or Prettier problems.

## Linking js oversize
<!-- meta: status=current confidence=verified scope=linking-js-oversize last-verified=2026-11-02 -->
`src/navigation/linking.js` is 744 lines (737 before the vending link-order handler added its require and 6-line early r
1 sections; last added 2026-11-02.
Moved to → knowledge:concerns/linking-js-oversize.md.

## Android post double send
<!-- meta: status=current confidence=verified scope=android-post-double-send last-verified=2026-11-02 -->
On Android, `httpClient.post` (`src/api/httpClient.ts:239-281`) sends through `NativeHttpClient.post` first. When that r
1 sections; last added 2026-11-02.
Moved to → knowledge:concerns/android-post-double-send.md.

## Firestore missing from lockfile
<!-- meta: status=current confidence=verified scope=firestore-missing-from-lockfile last-verified=2026-11-02 -->
Commit `c7387120` ("configured firestore & added it in reviews flow") added `@react-native-firebase/firestore` 23.8.8 to
1 sections; last added 2026-11-02.
Moved to → knowledge:concerns/firestore-missing-from-lockfile.md.

## Signed in cold start drops deep links
<!-- meta: status=current confidence=verified scope=signed-in-cold-start-drops-deep-links last-verified=2026-11-02 -->
Observed on a Samsung SM-A165F (Android 16), debug build served by Metro, 2026-11-02. With a signed-in user (persisted t
1 sections; last added 2026-11-02.
Moved to → knowledge:concerns/signed-in-cold-start-drops-deep-links.md.

## Web well known deeplink files
<!-- meta: status=current confidence=verified scope=web-well-known-deeplink-files last-verified=2026-12-02 -->
iOS AASA now includes link-order (2026-11-05) but not order-details; bare more.com and preview.more.com fail verification. Web team owns both files.
3 sections; last added 2026-12-02.
Moved to → knowledge:concerns/web-well-known-deeplink-files.md.

## Android push cold start link unverified
<!-- meta: status=current confidence=inferred scope=android-push-cold-start-link-unverified last-verified=2026-11-02 -->
RootNavigation.tsx assumes Android push taps from a killed state reach getInitialURL; unverified, depends on the backend FCM payload.
1 sections; last added 2026-11-02.
Moved to → knowledge:concerns/android-push-cold-start-link-unverified.md.

## Jest preset Linking mocks
<!-- meta: status=current confidence=verified scope=jest-preset-linking-mocks last-verified=2026-11-02 -->
The react-native jest preset Linking methods are shared jest.fns: spyOn returns them unwrapped and mockReset strips their defaults.
1 sections; last added 2026-11-02.
Moved to → knowledge:concerns/jest-preset-linking-mocks.md.

## yarn tx-push needs a secret that is in no file, and may not expand on Windows
<!-- meta: status=current confidence=verified scope=transifex-push-credentials last-verified=2026-11-26 -->
`package.json:12` runs `txjs-cli push src/ --token=$TX_TOKEN_MORE --secret=$TX_SECRET_MORE`. Neither variable is in `.en
2 sections; last added 2026-11-26.
Moved to → knowledge:concerns/transifex-push-credentials.md.

## Debug builds never verify Android App Links
<!-- meta: status=current confidence=verified scope=android-app-links-debug-builds last-verified=2026-11-03 -->
Debug builds carry the RN debug key, which assetlinks.json does not list, so https links open the browser; approve the host with pm set-app-links-user-selection to test.
1 sections; last added 2026-11-03.
Moved to → knowledge:concerns/android-app-links-debug-builds.md.

## Root reset remounts tabs
<!-- meta: status=current confidence=verified scope=root-reset-remounts-tabs last-verified=2026-11-05 -->
`RESET_TO_HOME` (`src/screens/LinkOrder/LinkOrderScreen.tsx:20-31`), dispatched by Done, Not mine and the error state's 
1 sections; last added 2026-11-05.
Moved to → knowledge:concerns/root-reset-remounts-tabs.md.

## Software Lottie gradient
<!-- meta: status=current confidence=verified scope=software-lottie-gradient last-verified=2026-11-05 -->
`assets/animations/in_app_gradient.json` is a 414×896, 60 fps, 15 s loop of three shape layers with gradient fills (`gf`
1 sections; last added 2026-11-05.
Moved to → knowledge:concerns/software-lottie-gradient.md.

## TS 5.0 navigation state unions
<!-- meta: status=current confidence=verified scope=ts50-navigation-state-unions last-verified=2026-11-05 -->
Union route arrays break .find and PartialState assignment under TS 5.0.4.
1 sections; last added 2026-11-05.
Moved to → knowledge:concerns/ts50-navigation-state-unions.md.

## Leave to Home skips beforeRemove
<!-- meta: status=current confidence=verified scope=leave-to-home-skips-before-remove last-verified=2026-11-05 -->
Parent-level reset emits no beforeRemove; Home can show stale favourites after a link-order close.
1 sections; last added 2026-11-05.
Moved to → knowledge:concerns/leave-to-home-skips-before-remove.md.

## Android new intent dropped after process death
<!-- meta: status=current confidence=verified scope=android-new-intent-dropped-after-process-death last-verified=2026-11-05 -->
singleTask MainActivity never calls setIntent; a scan after the camera kills the app is lost or replays an old link.
1 sections; last added 2026-11-05.
Moved to → knowledge:concerns/android-new-intent-dropped-after-process-death.md.

## Netinfo bridgeless no initial state
<!-- meta: status=current confidence=verified scope=netinfo-bridgeless-no-initial-state last-verified=2026-11-13 -->
Patched in `patches/@react-native-community+netinfo+9.5.0.patch`. The iOS device check is still pending (owner).
2 sections; last added 2026-11-13.
Moved to → knowledge:concerns/netinfo-bridgeless-no-initial-state.md.

## App auth prefetch offline deadlock
<!-- meta: status=current confidence=verified scope=app-auth-prefetch-offline-deadlock last-verified=2026-11-13 -->
The offline deadlock is patched in `patches/react-native-app-auth+8.1.0.patch`. A slow network can still hold the thread, and that remainder is open.
3 sections; last added 2026-11-13.
Moved to → knowledge:concerns/app-auth-prefetch-offline-deadlock.md.

## Patch package include windows
<!-- meta: status=current confidence=verified scope=patch-package-include-windows last-verified=2026-11-13 -->
On Windows, patch-package 8.0.1 matches `--include` against backslash paths (`node_modules/patch-package/dist/filterFile
1 sections; last added 2026-11-13.
Moved to → knowledge:concerns/patch-package-include-windows.md.

## Ticket pdf bypasses www gate
<!-- meta: status=current confidence=verified scope=ticket-pdf-bypasses-www-gate last-verified=2026-11-22 -->
The app downloads ticket PDFs straight from the Travel site's `theater-ticket.ashx` (`getTicketPdfUrl`, `src/utils/pdfHe
1 sections; last added 2026-11-22.
Moved to → knowledge:concerns/ticket-pdf-bypasses-www-gate.md.

## Bare jsx namespace ts2503
<!-- meta: status=current confidence=verified scope=bare-jsx-namespace-ts2503 last-verified=2026-11-22 -->
This repo's `@types/react` is 19.2.13 (`node_modules/@types/react/package.json:3`), which declares `JSX` only inside `na
1 sections; last added 2026-11-22.
Moved to → knowledge:concerns/bare-jsx-namespace-ts2503.md.

## Svg css var unpainted
<!-- meta: status=current confidence=verified scope=svg-css-var-unpainted last-verified=2026-11-23 -->
react-native-svg 15.15.3 hands every `fill`/`stroke` string to React Native's `processColor` (`node_modules/react-native
2 sections; last added 2026-11-23.
Moved to → knowledge:concerns/svg-css-var-unpainted.md.

## Gorhom nested modal switch
<!-- meta: status=current confidence=verified scope=gorhom-nested-modal-switch last-verified=2026-11-22 -->
`@gorhom/bottom-sheet` 5.2.14 defaults `stackBehavior` to `'switch'` (`node_modules/@gorhom/bottom-sheet/src/components/
1 sections; last added 2026-11-22.
Moved to → knowledge:concerns/gorhom-nested-modal-switch.md.

## Gorhom sheet keyboard and footer
<!-- meta: status=current confidence=verified scope=gorhom-sheet-keyboard-and-footer last-verified=2026-11-26 -->
Gorhom ignores the keyboard for plain TextInput and Android uses adjustNothing; a sheet footer covers content without enableFooterMarginAdjustment.
7 sections; last added 2026-11-26.
Moved to → knowledge:concerns/gorhom-sheet-keyboard-and-footer.md.

## Order details size
<!-- meta: status=current confidence=verified scope=order-details-size last-verified=2026-11-26 -->
`src/screens/OrderDetails/OrderDetailsScreen.tsx` is 428 lines, over the 400-line file cap; TicketCard (183) and TicketCarousel (88) are over the 50-line function cap.
2 sections; last added 2026-11-26.
Moved to → knowledge:concerns/order-details-size.md.

## Holder sheet reservation store
<!-- meta: status=current confidence=verified scope=holder-sheet-reservation-store last-verified=2026-11-23 -->
The Order Details holder sheet (`src/screens/OrderDetails/holder/TicketHolderSheet.tsx`) renders the Reservation's `Tick
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/holder-sheet-reservation-store.md.

## Prettier crlf windows
<!-- meta: status=current confidence=verified scope=prettier-crlf-windows last-verified=2026-11-23 -->
core.autocrlf=true checks files out CRLF; prettier 2.8.8 defaults endOfLine lf, so gates need --end-of-line auto.
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/prettier-crlf-windows.md.

## Portalize overlay in gorhom sheet
<!-- meta: status=current confidence=verified scope=portalize-overlay-in-gorhom-sheet last-verified=2026-11-23 -->
portalize Portal content inside a gorhom BottomSheetModal has no Host and throws.
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/portalize-overlay-in-gorhom-sheet.md.

## React query v5 usequery callbacks
<!-- meta: status=current confidence=verified scope=react-query-v5-usequery-callbacks last-verified=2026-11-23 -->
react-query 5 ignores useQuery onSuccess; UsefulInformation renders only what OrderDetailsScreen stores.
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/react-query-v5-usequery-callbacks.md.

## Jest untransformed esm native modules
<!-- meta: status=current confidence=verified scope=jest-untransformed-esm-native-modules last-verified=2026-11-23 -->
The RN jest preset leaves ESM native packages untransformed; the @store barrel chain reaches them.
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/jest-untransformed-esm-native-modules.md.

## Remote config cold start defaults
<!-- meta: status=current confidence=verified scope=remote-config-cold-start-defaults last-verified=2026-11-23 -->
`@react-native-firebase/remote-config` 23.8.8 starts every JS runtime with `this._values = {}` (`node_modules/@react-nat
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/remote-config-cold-start-defaults.md.

## Native stack freeze on blur noop
<!-- meta: status=current confidence=verified scope=native-stack-freeze-on-blur-noop last-verified=2026-11-23 -->
`freezeOnBlur: true` on the native stacks (`src/navigation/MainNavigator.tsx:67`, `src/navigation/OrdersStack.tsx:34,42,
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/native-stack-freeze-on-blur-noop.md.

## Orders stack tab bar and auth reset
<!-- meta: status=current confidence=verified scope=orders-stack-tab-bar-and-auth-reset last-verified=2026-11-23 -->
Two navigation-option traps in OrdersStack, both read in the installed sources. (1) `OrderDetailsScreen`'s unmount clean
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/orders-stack-tab-bar-and-auth-reset.md.

## Format event date time arrival time
<!-- meta: status=current confidence=verified scope=format-event-date-time-arrival-time last-verified=2026-11-23 -->
`formatEventDateTime` (`src/utils/orderDetailsHelpers.ts:15-35`) returns the date without the time whenever `arrivalTime
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/format-event-date-time-arrival-time.md.

## Sign out sequence copies
<!-- meta: status=current confidence=verified scope=sign-out-sequence-copies last-verified=2026-11-23 -->
The sign-out sequence (delete the FCM token, `logout()`, clear cookies, `queryClient.clear()`, `resetUserStore()`, `setN
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/sign-out-sequence-copies.md.

## Home stack sticky tab bar
<!-- meta: status=current confidence=verified scope=home-stack-sticky-tab-bar last-verified=2026-11-23 -->
`OrderDetailsScreen` is also registered in HomeStack (`src/navigation/HomeStack.tsx:68`), and its unmount cleanup sets a
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/home-stack-sticky-tab-bar.md.

## Bottom sheet text input ref type
<!-- meta: status=current confidence=verified scope=bottom-sheet-text-input-ref-type last-verified=2026-11-23 -->
`@gorhom/bottom-sheet` 5.2.14 types `BottomSheetTextInput` as `ForwardRefExoticComponent<BottomSheetTextInputProps & Ref
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/bottom-sheet-text-input-ref-type.md.

## Worktree Android build
<!-- meta: status=current confidence=verified scope=worktree-missing-gradle-properties last-verified=2026-11-23 -->
android/gradle.properties is gitignored; copy it into a new worktree before building.
1 sections; last added 2026-11-23.
Moved to → knowledge:concerns/worktree-missing-gradle-properties.md.

## Transparent modal tap-through
<!-- meta: status=current confidence=verified scope=transparent-modal-tap-through last-verified=2026-11-24 -->
Android gesture handler only hit-tests ViewGroups that have a background; give transparent-modal pages an opaque root.
1 sections; last added 2026-11-24.
Moved to → knowledge:concerns/transparent-modal-tap-through.md.

## Order details stale writes
<!-- meta: status=current confidence=verified scope=order-details-stale-writes last-verified=2026-11-30 -->
In `src/screens/OrderDetails/OrderDetailsScreen.tsx`, the details, tickets, status and event-properties mutations drop a
2 sections; last added 2026-11-30.
Moved to → knowledge:concerns/order-details-stale-writes.md.

## Orders tab reset replays share link
<!-- meta: status=current confidence=verified scope=orders-tab-reset-replays-share-link last-verified=2026-11-24 -->
Fixed 2026-11-24 by resetOrdersTab: the Orders tab press resets with the full tab state, so a closed deep link no longer replays.
2 sections; last added 2026-11-24.
Moved to → knowledge:concerns/orders-tab-reset-replays-share-link.md.

## Search tab reset stale history
<!-- meta: status=current confidence=verified scope=search-tab-reset-stale-history last-verified=2026-11-24 -->
The Search tab press reset keeps the previous tab history, so Back from the Search root is not handled by the tab navigator.
1 sections; last added 2026-11-24.
Moved to → knowledge:concerns/search-tab-reset-stale-history.md.

## Knowledge page refs and removal
<!-- meta: status=current confidence=verified scope=knowledge-page-refs-and-removal last-verified=2026-11-24 -->
Index entries copy page descriptions and only knowledge-add rewrites them; --remove on a page's only section strands the page.
1 sections; last added 2026-11-24.
Moved to → knowledge:concerns/knowledge-page-refs-and-removal.md.

## Preview device run 2026 11 25
<!-- meta: status=current confidence=verified scope=preview-device-run-2026-11-25 last-verified=2026-11-30 -->
Seen on the Samsung `RFGL517Q14Y`, preview debug build of `c5a7c8d1`, 2026-11-25:
9 sections; last added 2026-11-30.
Moved to → knowledge:concerns/preview-device-run-2026-11-25.md.

## toastConfig gate debt
<!-- meta: status=current confidence=verified scope=toast-config-gate-debt last-verified=2026-11-25 -->
Pre-existing eslint and tsc failures in src/components/toasts/toastConfig.tsx that plans writing it must fix or hold
1 sections; last added 2026-11-25.
Moved to → knowledge:concerns/toast-config-gate-debt.md.

## Copy confirmations on Android 13+
<!-- meta: status=current confidence=verified scope=copy-confirmation-android13 last-verified=2026-11-25 -->
App copy snackbars that duplicate the system clipboard confirmation on API 33+; systemConfirmsCopy is the guard
1 sections; last added 2026-11-25.
Moved to → knowledge:concerns/copy-confirmation-android13.md.

## Preview share link fallback goes to production
<!-- meta: status=current confidence=verified scope=preview-share-link-flag-off-fallback last-verified=2026-11-25 -->
shareInviteDeepLink kill-switch fallback hard-codes www.more.com, so preview links that now enter the app lose their host
1 sections; last added 2026-11-25.
Moved to → knowledge:concerns/preview-share-link-flag-off-fallback.md.

## Language choice lost on restart
<!-- meta: status=current confidence=verified scope=language-choice-lost-on-restart last-verified=2026-11-25 -->
Profile → Language choice came back as English after activity recreation and force-stop; cause not found
1 sections; last added 2026-11-25.
Moved to → knowledge:concerns/language-choice-lost-on-restart.md.

## Manage sheet late close trap
<!-- meta: status=current confidence=verified scope=manage-sheet-late-close-trap last-verified=2026-11-26 -->
MoreOptionsSection dismisses without a presented check; a child onClose after an await can trap gorhom in DISMISSING
1 sections; last added 2026-11-26.
Moved to → knowledge:concerns/manage-sheet-late-close-trap.md.

## Gorhom modal dismiss on blur
<!-- meta: status=current confidence=verified scope=gorhom-modal-dismiss-on-blur last-verified=2026-11-26 -->
Gorhom sheets stay over the next screen; dismiss on blur only while open, and before the tab freezes
1 sections; last added 2026-11-26.
Moved to → knowledge:concerns/gorhom-modal-dismiss-on-blur.md.

## Manage sheet scroll threshold
<!-- meta: status=current confidence=verified scope=manage-sheet-scroll-threshold last-verified=2026-11-26 -->
MoreOptionsSection enables scrolling at h > screenHeight with a 0.9 cap; the inset can clip up to 48dp of uncapped children
1 sections; last added 2026-11-26.
Moved to → knowledge:concerns/manage-sheet-scroll-threshold.md.

## Sign-in lost after custom tab
<!-- meta: status=current confidence=verified scope=sign-in-lost-after-custom-tab last-verified=2026-11-26 -->
Seen once on a debug build: the custom-tab sign-in returned to a new task, signed out; a retry worked
1 sections; last added 2026-11-26.
Moved to → knowledge:concerns/sign-in-lost-after-custom-tab.md.

## TicketDetails JSX space
<!-- meta: status=current confidence=verified scope=ticket-details-jsx-space last-verified=2026-11-26 -->
TicketDetails rows need the JSX space between label and value; Prettier keeps it as {" "}, an edit can drop it.
1 sections; last added 2026-11-26.
Moved to → knowledge:concerns/ticket-details-jsx-space.md.

## tsc includes build
<!-- meta: status=current confidence=verified scope=tsc-includes-build last-verified=2026-11-26 -->
tsconfig has no include: tsc reads build/ copies; anchor per-file tsc filters at ^src/.
1 sections; last added 2026-11-26.
Moved to → knowledge:concerns/tsc-includes-build.md.

## Ticket carousel remount and start
<!-- meta: status=current confidence=verified scope=ticket-carousel-remount last-verified=2026-11-27 -->
When the ticket carousel remounts on a refetch, and why a start index must be read once at mount
4 sections; last added 2026-11-27.
Moved to → knowledge:concerns/ticket-carousel-remount.md.

## Kiosk Test data
<!-- meta: status=current confidence=verified scope=kiosk-test-data last-verified=2026-12-02 -->
Where Kiosk Test holder rows live, how to find pending tickets, and preview Teller holder-tab failures.
5 sections; last added 2026-12-02.
Moved to → knowledge:concerns/kiosk-test-data.md.

## CustomField Android cursor
<!-- meta: status=current confidence=verified scope=custom-field-android-cursor last-verified=2026-11-27 -->
CustomField resets the Android selection to 0 after keyboardDidHide; re-tapping a still-focused field types in reverse.
1 sections; last added 2026-11-27.
Moved to → knowledge:concerns/custom-field-android-cursor.md.

## Prototype reading
<!-- meta: status=current confidence=verified scope=prototype-reading last-verified=2026-11-30 -->
How to read docs/design/prototype.html: sheet type scale, device-frame rules, and its sign-in image
3 sections; last added 2026-11-30.
Moved to → knowledge:concerns/prototype-reading.md.

## Probe copy alias resolution
<!-- meta: status=current confidence=verified scope=probe-copy-alias-resolution last-verified=2026-11-30 -->
Planning dry runs on a src copy: @-aliases resolve to the repo, relative paths to the copy; mock by alias
2 sections; last added 2026-11-30.
Moved to → knowledge:concerns/probe-copy-alias-resolution.md.

## Share invite page no scroll
<!-- meta: status=current confidence=verified scope=share-invite-page-no-scroll last-verified=2026-11-30 -->
Since batch 5 (`docs/plans/PLAN-preview-fixes-5-accept-screen.md`, I2) the share-invite accept page (`InvitePage`, `src/
1 sections; last added 2026-11-30.
Moved to → knowledge:concerns/share-invite-page-no-scroll.md.

## Stale plan acceptance lines
<!-- meta: status=current confidence=verified scope=stale-plan-acceptance-lines last-verified=2026-12-01 -->
Acceptance lines of retired changes that were never marked superseded.
6 sections; last added 2026-12-01.
Moved to → knowledge:concerns/stale-plan-acceptance-lines.md.

## Git autocrlf and stash
<!-- meta: status=current confidence=verified scope=git-autocrlf-stash last-verified=2026-12-02 -->
core.autocrlf=true rewrites LF working files as CRLF on stash pop; hash and back up before stashing.
1 sections; last added 2026-12-02.
Moved to → knowledge:concerns/git-autocrlf-stash.md.

## Env baked at build
<!-- meta: status=current confidence=verified scope=env-baked-at-build last-verified=2026-12-03 -->
A debug rebuild bakes whatever `.env` names at build time (`android/app/build.gradle:78-84`, react-native-config), and a
1 sections; last added 2026-12-03.
Moved to → knowledge:concerns/env-baked-at-build.md.
