# Entry Points

> Key files to read first to understand the codebase.
> Guarded, not frozen — add discoveries as new sections; correct a wrong claim in place with knowledge-replace.py; never hand-delete.

Write one self-contained `##` section per finding, naming concrete symbols and paths inline — the injected digest quotes only each heading's first content line, so a finding split across sections may never surface.

## Read in this order to understand the app
<!-- meta: status=current confidence=verified scope=onboarding last-verified=2026-09-18 -->
1. `index.js` (registration, Reactotron gate, FCM background handler) → 2. `App.tsx` (module-scope wiring, provider tree, lifecycle effects) → 3. `InitializationWrapper.tsx` + `src/hooks/useInitialize.ts` (startup data/auth flow, splash gating) → 4. `src/navigation/RootNavigation.tsx` → `MainNavigator.tsx` → per-tab stacks, with `src/constants/routes.ts` as the route-name registry and `src/navigation/linking.js` for deep links → 5. `src/api/index.ts`, `httpClient.ts`, `authInterceptor.ts`, `tokenRefreshManager.ts` → 6. `src/store/index.ts` and the six stores → 7. `src/mappings/` + `src/types/` → 8. `CRASH_REPORT.md` before touching native init, carousels, date pickers or loaders.

## Developer commands
<!-- meta: status=current confidence=verified scope=commands last-verified=2026-09-18 -->
`yarn start` (Metro), `yarn android` / `yarn ios` (build + run via RN CLI), `yarn lint` (`eslint .`), `yarn test` (jest), `yarn pod-install` (`RCT_NEW_ARCH_ENABLED=1 bundle exec pod install`; run `bundle install` once first), `yarn config-clear` (purge react-native-config's cached `GeneratedDotEnv.m` after editing `.env`), `yarn tx-push` (Transifex push, needs `TX_TOKEN_MORE`/`TX_SECRET_MORE`). `.env.staging` sits alongside `.env`: Android picks it automatically when the Gradle task name contains `staging` (`android/app/build.gradle:78-84`), while iOS has no Xcode-side hook and needs `ENVFILE=.env.staging` in the invoking shell — see → knowledge:stack.md#env-file-selection-android-switches-on-gradle-task-name-ios-has-no-equivalent-mechanism-at-all.

## Route-to-screen map across the six navigators reachable from App/Onboarding
<!-- meta: status=current confidence=verified scope=navigation last-verified=2026-11-24 -->
Every screen name is a constant from `src/constants/routes.ts`; four "detail" routes (EventDetails, ReservationScreen, SmartCheckoutScreen, OrderDetailsScreen) are duplicated verbatim into HomeStack, SearchStack, OrdersStack and FavouritesStack so each tab keeps its own back-stack.

| Route | Component | Navigator(s) |
|---|---|---|
| Home | `screens/Home/HomeScreen` | HomeStack (`src/navigation/HomeStack.tsx:57`) |
| EventDetails | `screens/Home/EventDetailsScreen` | Home/Search/Orders/Favourites stacks |
| ReservationScreen | `screens/Reservation/ReservationScreen` | Home/Search/Orders/Favourites stacks |
| SmartCheckoutScreen | `screens/SmartCheckout/SmartCheckoutScreen` | Home/Search/Orders/Favourites stacks |
| OrderDetailsScreen | `screens/OrderDetails/OrderDetailsScreen` | Home/Search/Orders/Favourites stacks + `AuthenticatedNavigator` unauth branch (`src/navigation/MainNavigator.tsx:102`) |
| ExploreScreen, MapScreen, FiltersScreen, LocationSearchScreen, RegionScreen, VenueScreen | `screens/Search/*` | HomeStack (`src/navigation/HomeStack.tsx:64-70`) and SearchStack (`src/navigation/SearchStack.tsx:100-153`) |
| Search / SearchScreen | `SearchScreenHOC` / `SearchScreen` | SearchStack only (`src/navigation/SearchStack.tsx:87-99`); SearchScreen is also in HomeStack (`HomeStack.tsx:70`) |
| Orders | `screens/Orders/OrderHistory` | OrdersStack, wrapped in `AuthenticatedNavigator` (`src/navigation/OrdersStack.tsx:23-30`) |
| Favourites | `screens/Favourites/FavouritesScreen` | FavouritesStack (`src/navigation/FavouritesStack.tsx:20-27`) |
| Profile, LoginErrorScreen, MyProfile, AccountSettings→`SettingsLandingScreen`, ChangePassword, OTP→`OTPScreen`, DeleteScreen, CountriesListScreen, CitiesListScreen | `screens/Profile/*` | ProfileStack (`src/navigation/ProfileStack.tsx:45-93`) |
| Login→`LoginPromptScreen`, SelectLanguage, SelectCountry, NotificationSettings, Notifications, NotificationDetailsScreen, HelpCenter | shared screens | rendered by `AuthenticatedNavigator` for the unauthenticated branch of Orders/Favourites/Profile tabs, and duplicated into ProfileStack/HomeStack for the authenticated branch (`src/navigation/MainNavigator.tsx:75-102`) |
| OnboardingScreen, LoginScreen→`SignIn` | `screens/Onboarding/*` | OnboardingStack (`src/navigation/OnboardingStack.tsx:18-31`), reached when `useUserStore().hasCompletedOnboarding` is false (`src/navigation/RootNavigation.tsx:97-101`) |

## Deep links resolve through a fully custom getStateFromPath, not the static config.screens tree
<!-- meta: status=current confidence=verified scope=navigation last-verified=2026-11-02 -->
`src/navigation/linking.js:24-634` implements ~13 sequential regex handlers that each return a full navigation state and short-circuit before React Navigation's default path parser ever runs; `config.screens` (`linking.js:636-725`) is only consulted for the reverse direction (`getPathFromState`) and for paths none of the regexes match.
- Handler order (first match wins): vending-machine link-order (`linking.js:25-29`, delegating to `getLinkOrderState` in `src/navigation/linkOrderDeepLink.ts`, below); order-details under `search/event/` → OrdersStack (`linking.js:33-70`); "bouncer" excluded paths (`/tickets/basket`, `/tickets/order`, `/tickets/streaming`, `/tickets/subscription`, `/tickets/sports/football`, etc., listed `linking.js:75-103`, substring match) open in `react-native-inappbrowser-reborn` on Android and fall back to Home on every platform (`linking.js:108-132`); `user/account` → ProfileStack (`:137-160`); `artists/{slug}` and top-level `order-details/{id}` and `venues/{slug}` → SearchStack/EventDetails with different params (`:164-266`); `tickets/city/{name}` and `tickets/?tags=` and 4 hardcoded special-category mappings (child, stand-up-comedy, offers, techno-house-parties) → SearchStack/ExploreScreen (`:269-399`); generic `tickets/{category}/{...}` → EventDetails or ExploreScreen depending on segment count (`:401-501`); `search/reservation/{id}` → SearchStack/ReservationScreen (`:504-529`); `search/event/{...}` → EventDetails (`:535-601`); root/locale-only path → HomeStack (`:605-628`).
- Link-order: `getLinkOrderState(path)` (`src/navigation/linkOrderDeepLink.ts:9-32`) accepts `/_api/orders/{guid}/link-order` (https, three more.com hosts) and `link-order/{guid}` (`morecom://`), each with an optional trailing slash and query string; the id must be GUID-shaped (`linkOrderDeepLink.ts:3-7`), anything else returns `undefined` and falls through. It routes App → SearchStack → `LinkOrderScreen` (`src/navigation/SearchStack.tsx:125`) with `params.contentId`; contract tests in `__tests__/linking.test.js`.
- `linking.js:40-42` reads `useAuthStore.getState().isAuthenticated` synchronously inside the resolver to decide whether the OrdersStack back-route is `Orders` or `Login`.
- Native allow-lists: iOS associated domains `applinks:more.com|www.more.com|preview.more.com|preview-moreapp.more.com` (`ios/More/More.entitlements:7-13`, identical in `MoreDebug.entitlements` and `MoreRelease.entitlements`); iOS path scoping lives in the server-side AASA file, which is not in this repo (it does not list `/_api/orders/*/link-order` yet, so iOS opens https link-order links only once the web team adds it). Android has 9 `autoVerify="true"` https intent-filters keyed by `pathPrefix`/`pathPattern` for tickets (non-localized + localized category allow-list), `/tickets?tags`, venues, artists, order-details, link-order (`/_api/orders/.*/link-order.*`, `AndroidManifest.xml:192-200`), user-account, homescreen (`android/app/src/main/AndroidManifest.xml:61-231`); only the two tickets-category filters (`:61-132`) list `preview-moreapp.more.com` — the other seven list just `more.com`, `www.more.com`, `preview.more.com`. Android has no https filter for `search/event/*` or `search/reservation/*`; those reach the app only via `morecom://`, FCM `data.deeplink`, or in-app `Linking.openURL`. Custom scheme `morecom://` is registered on both platforms (`AndroidManifest.xml:53-58`, `ios/More/Info.plist:23-34`).

## API endpoint inventory across src/api/*.ts
<!-- meta: status=current confidence=verified scope=api last-verified=2026-09-18 -->
Every function below reads its Config base URL via `react-native-config` and every call except `auth.ts`'s login/logout/refresh (which call `react-native-app-auth`'s native module directly) goes through `httpClient` (`src/api/httpClient.ts`), which itself dispatches to `NativeHttpClient`/OkHttp on Android and `axios` on iOS with a shared 401-refresh queue.

| File | Function(s) | Method | Path | Config key |
|---|---|---|---|---|
| home.ts | fetchHomeEvents / fetchCarouselEvents / fetchEventGroups / fetchEventSettings / fetchHomeVenues / fetchVenues / fetchKeywords / fetchSearchTiles | GET | `/_api/home/events`, `/_api/home/carousel-eventgroups`, `/_api/events/eventgroups`, `/_api/events/settings`, `/_api/home/venues`, `/_api/venues`, `/_api/home/keywords`, `/_api/home/tiles` | BASE_URL_HOME_API |
| auth.ts:22-125 | login/logout/refreshUserToken (native OIDC) + getUserCookie | n/a / POST | — / `/_api/onboarding/token-signin` | AUTH_ISSUER family / BASE_URL_HOME_API |
| orders.ts | linkUnregistered, getOrders | POST, GET | `/api/Orders/Orders/link-unregistered`, `/api/Orders/Orders/v2/page` | BASE_URL_LOGIN |
| orderDetails.ts:230-259 | cancelTickets | POST | `/_api/ticket-management/cancel` | BASE_URL_HOME_API |
| orderDetails.ts | getOrderDetails, getOrderStatus | GET | `/_api/orders/get-order-details`, `/_api/orders/get-order-status` | BASE_URL_HOME_API |
| orderDetails.ts | getOrderTickets, getOrderProducts, getOrderPayment, getStreamingInfo, getProducers, getEventProperties | POST | `/_api/orders/get-order-tickets` (skipAuth), `-get-order-products`, `-get-order-payment/`, `-get-StreamingInfo`, `/_api/playdetails/getProducers`, `/getEventProperties` | BASE_URL_HOME_API |
| reservation.ts | getReservation / deleteReservation, finalizeReservation, getCountryCodes, getGsisCompany | GET/DELETE, POST, GET, GET | `/_api/reservations/{id}`, `/{id}/finalize`, `/_api/country/all`, `/_api/gsis/company/` | BASE_URL_HOME_API |
| search.ts | fetchSearchResults | GET | `/_api/search` | BASE_URL_HOME_API |
| user.ts | fetchUser/updateUser/deleteUser, fetchCities | GET/PUT/DELETE, GET | `/api/Users`, `/site/data/common/cities.ashx` | BASE_URL_LOGIN / BASE_URL_HOME_API |
| favourites.ts | getFavourites/addFavourite/deleteFavourite | GET/POST/DELETE | `/_api/favourites`, `/_api/favourites/{cmsNodeId}` | BASE_URL_HOME_API |
| favourites.ts:79-203 | getFavouriteArtist/addFavouriteArtist/deleteFavouriteArtist | GET/POST/DELETE | `/_api/artists/{nodeId}/follow` | BASE_URL_HOME_API (+ `@react-native-cookies/cookies` session cookie header) |
| notifications.ts | getCount, getAll, getById | GET | `/api/notifications/notification/count`, `/page`, `` | BASE_URL_LOGIN |
| notifications.ts | sendFcmToken/deleteFcmToken | PUT/DELETE | `/api/notifications/token` | BASE_URL_LOGIN |
| security.ts | otpIssue, renewPassword | POST | `/api/Otp/Issue`, `/api/Users/Password` | BASE_URL_LOGIN |

`src/api/orderDetails.ts:261-295` keeps a fully commented-out earlier `cancelTickets` implementation that posts to a hardcoded `teller.more.com` URL with a literal `X-Teller-Api-Key` value inline — dead code, but the key sits in the tree and history in plaintext (→ knowledge:concerns.md#live-looking-third-party-api-key-committed-inside-dead-commented-out-code).

## Six zustand stores' public API
<!-- meta: status=current confidence=verified scope=state last-verified=2026-09-18 -->
All six use MMKV-backed `persist`; three share the physical MMKV instance id `'token-storage'` (auth, user, notifications) despite separate zustand `name`s.
- `useAuthStore` (`src/store/useAuthStore.ts:32-42`): `isAuthenticated`, `isExternalAccount`, `tokens`, `authCookie` + `login/logout/completeLogout/refresh/setAuthCookie`. Persisted (partialize `src/store/useAuthStore.ts:149-154`); triggers `resetUserStore`/`resetFavourites`/`clearUserData` on logout and on rehydrate-with-no-auth.
- `useUserStore` (`useUserStore.ts:33-83`): profile (`user`, `selectedLanguage`, `selectedCountry`, `cities`, `selectedCity`) + ~15 onboarding/permission booleans (`hasCompleted*Step`, `hasAcceptedTerms`, `quickPin`, etc.). Persisted, large explicit partialize list (`:166-200`).
- `useEventStore` (default export, `useEventsStore.ts:39-148`): normalized `{byId,ids}` slices for categories/events/venues/keywords/searchTiles/favourites plus search-filter state (`selectedTags`, `selectedCities`, `selectedKeyWord`…). Persisted; `favourites` and filter selections are excluded from persistence (`:360-378`).
- `useOrdersStore` (`useOrdersStore.ts:36-76`): ticket lists (`seasonTickets/activeTickets/pastTickets`) + a full order-details slice (`orderDetails/orderTickets/orderProducts/orderPayment/orderStreamingVideo/orderStatus/eventProperties`). Only the ticket lists persist (`:169-174`); order-details slice is runtime-only, cleared via `clearOrderDetails`.
- `useReservationStore` (`useReservationStore.ts:23-65`): in-progress checkout state (`products`, `tickets`, `ticketPersonData`, `donationAmount`, `acceptedTerms`, `paymentUrl`…). Only `countryCodes` persists (`:209`); `reconcileProducts`/`refreshReservationData` merge fresh product data while preserving user-entered quantities.
- `useNotificationsStore` (`useNotificationsStore.ts:26-42`): `fcmToken`, `notificationId`, `visitorNotificationId`, `unreadNotifications`, `notifications`, `selectedNotification`. Persists only the three ID/token fields (`:69-73`).

## Hooks catalogue (src/hooks/*)
<!-- meta: status=current confidence=verified scope=hooks last-verified=2026-11-24 -->
Three hooks (`useBannerTracking`, `useRefreshOnFocus` in `useRefreshnFocus.ts`, `useFocusNotifyOnChangeProps`) have zero importers anywhere under `src/` — dead/unused code, verified via repo-wide grep.

| Hook | Purpose | Main consumer |
|---|---|---|
| useInitialize | Kicks off/dedupes all home-data + favourites + FCM-token + auth-cookie fetches on app start (`src/hooks/useInitialize.ts:58-693`) | `InitializationWrapper.tsx` |
| useRemoteConfig | Firebase Remote Config fetch/activate + update-prompt + review-flag helpers | `MainNavigator.tsx:130` |
| useGetNotificationCount | `useMutation` wrapper around `getCount` → `useNotificationsStore.setUnreadNotifications` | `useInitialize.ts:371` |
| useInitializeMap | Map screen lifecycle: geolocation, FastImage memory clear on background, animate-to-user | `screens/Search/MapScreen.tsx` |
| useNearbyEvents | Haversine-distance nearby-event search with incremental radius widening | `screens/Home/NearbyEventsWrapper.tsx`, `Search/ExploreScreen.tsx`, `Search/MapScreen.tsx` |
| useFilterByRegion | Region-based venue filtering for the map | `screens/Search/MapScreen.tsx` |
| useFilterEvents (`useFilteredEvents`) | Category/tag/accessibility filter reducer over event store | `Search/ExploreScreen.tsx`, `Search/MapScreen.tsx` |
| useSortEvents | Sort filtered event ids by `SORTING_VALUES` | `Search/ExploreScreen.tsx` |
| useHeartToggle | Optimistic favourite add/remove with rollback-on-error | `Home/HomeScreen`, `Favourites/FavouritesScreen`, `Search/*` |
| useArtistFollowStatus | `useQuery` around `getFavouriteArtist` | `Search/ArtistItem.tsx` |
| useSubmitReservation | Finalizes a reservation, parses ~30 backend error codes into field-level messages | `Reservation/ReservationPaymentMethods.tsx` |
| useOrderTotal | Derives cart total (tickets+products+donation+shipping) into the reservation store | `Reservation/ReservationOrderSummary.tsx` |
| useOrderSummaryAnimation | Reanimated slide-in/out for the order-summary sheet | `Reservation/ReservationOrderSummary.tsx` |
| usePermissions | Camera/photo-library check+request, Android photo picker short-circuits to GRANTED | `Profile/MyProfile/ImagePicker.tsx` |
| useIsSamsungDevice | `DeviceInfo.getManufacturer()` brand check | `OrderDetails/TicketCard`, `WalletButtons`, `GovBarcode` |
| useBottomTabBarHeight | Static 76 (Android) / 88 (iOS) constant | ~10 screens for bottom padding |
| useBannerTracking | *(unused)* viewability-based banner impression/click logging | none |
| useRefreshOnFocus (useRefreshnFocus.ts) | *(unused)* skip-first-focus refetch-on-focus wrapper | none |
| useFocusNotifyOnChangeProps | *(unused)* react-query focus-tracking ref helper | none |

## Non-obvious helper/util one-liners
<!-- meta: status=current confidence=verified scope=helpers last-verified=2026-09-18 -->
- `src/helpers/sessionCorrelation.ts:59-176` — generates a `session_<ts>_<uuid>` id, cross-links it into both Crashlytics attributes and Clarity custom tags so a crash and its session-replay recording can be found from either dashboard; disabled in `__DEV__` unless `setForceEnableInDev(true)`.
- `src/helpers/performanceMonitoring.ts:179-422` — Firebase Perf traces for API calls/screen renders, plus a `startClarityMemoryGuard` that pauses Clarity recording above 180MB used heap and resumes below 140MB to avoid OOM (thresholds documented at `:331-346`).
- `src/helpers/breadcrumbs.ts:39-121` — single `logBreadcrumb` fans out to Crashlytics `log`/`setAttribute` and Clarity `setCustomTag`; `logScreenView`/`logUserAction`/`logApiCall` are thin wrappers.
- `src/helpers/safeNavigation.ts:27-146` — null/focus/function-existence guards around `navigate`/`goBack`/`reset` to prevent `ScreenStack` NPE crashes, plus a 300ms `debouncedNavigate`.
- `src/helpers/reservationUrlUtils.ts` — two regexes: `isReservationUrl` (contains `/reservation/`) and `extractReservationId` (36-char UUID after `/reservation/`), used to intercept WebView redirects into the native `ReservationScreen`.
- `src/utils/walletPasses.ts:16-26` — lazily `require`s `react-native-wallet-manager`, showing a toast and degrading gracefully if the native module is unavailable.
- `src/utils/pdfHelpers.ts:12-15` — builds the ticket barcode image URL from `Config.BASE_URL_HOME_API` + `/cmstemplates/vivatravelaspx/data/common/barcode.ashx`; `convertImageToPDFAndShare` normalizes the image URI per-platform before calling `react-native-pdf-from-image`.
- `src/utils/MemoryCache.ts` — implements Transifex's `IMemoryCache` on top of `react-native-mmkv` so translations survive app restarts without a network refetch.
- `src/utils/CampaignAttribution.ts` — hand-rolled UTM-param extraction (no `URLSearchParams`, for RN JS-engine compatibility) stored in a dedicated `campaign-attribution-storage` MMKV instance.
- `src/utils/letterMappings.ts` — a large ordered regex table (`greeklishToGreekMap`) transliterating Latin "Greeklish" input to Greek characters, used by search/keyword matching.
- `src/utils/calculateShippingFee.ts:4-30` — maps a country code to one of 3 shipping "locations" (GR / EU / rest-of-world via `EUROPEAN_COUNTRY_CODES`) and sums per-product first-unit + additional-unit fees.
- `src/utils/donationUtils.ts:7-19` — date-only (no time-of-day) comparison to decide if a `DonationCampaign` is currently active, plus min/max donation bounds that can be percent- or flat-amount-based per ticket.

## Native module JS entry points
<!-- meta: status=current confidence=verified scope=native-bridge last-verified=2026-09-18 -->
Only three native surfaces are called from JS, all Android-only or platform-guarded.
- `HttpModule` — `src/api/NativeHttpClient.ts:3,41` (`NativeModules.HttpModule`), wrapped by `src/api/httpClient.ts:214-360` which only invokes it when `Platform.OS === 'android'` and falls back to `axios` on native-call failure.
- `LocationPermissionModule` — `src/helpers/permissions.ts:4,55-56` (`requestIfOneTime()`), called only on Android.
- `MarkerImageView` — `src/components/MarkerImage.tsx:2,9` via `requireNativeComponent<MarkerImageProps>('MarkerImageView')`, the Glide-backed Android map-marker renderer (iOS path uses FastImage instead, per `useInitializeMap.ts:92-97`).

## Remote-config keys read in useRemoteConfig
<!-- meta: status=current confidence=verified scope=remote-config last-verified=2026-11-24 -->
Defaults are seeded in `src/hooks/useRemoteConfig.ts:7-12`; two keys (`update_mandatory`, `minimum_required_version`) have no local default and rely entirely on the Firebase console.
- `in_app_review_enabled` (default `false`) gates `in_app_review_enabled_ios`/`in_app_review_enabled_android` (`ios` default `true`, `android` default `true`) — consumed via `isInAppReviewEnabled()` (`:54-66`).
- `update_mandatory` (boolean, no default) + `minimum_required_version` (string, no default) drive `shouldPromptUpdate()` (`:71-86`), compared against `react-native-device-info`'s `getVersion()`; consumed by `MainNavigator.tsx:130-131,414` to show `screens/Home/UpdateModal`. The comparison is a plain string compare (→ knowledge:concerns.md#localization-gaps-a-missing-keyextractor-and-a-lexicographic-version-compare-bug).

## Push notifications end to end
<!-- meta: status=current confidence=verified scope=notifications last-verified=2026-09-18 -->
Background handler registers before `App` renders; foreground token/count sync is fully owned by `useInitialize`.
1. `index.js:15-22` registers `setBackgroundMessageHandler` on the Firebase messaging instance before `AppRegistry.registerComponent`, wrapped in try/catch so a Firebase init failure doesn't crash startup.
2. `src/hooks/useInitialize.ts:432-488` sends/deletes the FCM token via `src/api/notifications.ts` `sendFcmToken`/`deleteFcmToken` whenever `hasAcceptedNotifications`/system permission/`fcmToken` state disagree, and re-checks on every `AppState` → `active` transition.
3. `useInitialize.ts:641-647` subscribes `onMessage` (foreground) to refresh the unread count via `useGetNotificationCount` → `getCount` (`src/api/notifications.ts:14-36`) → `useNotificationsStore.setUnreadNotifications`.
4. Tap handling lives in `src/navigation/RootNavigation.tsx:34-72`: `onNotificationOpenedApp` (background→foreground) and, iOS-only, `getInitialNotification` (killed-state launch) both call `handleNotificationNavigation` (`src/helpers/deeplinkHelpers.ts:6-48`), which reads `remoteMessage.data.deeplink` and calls `Linking.openURL`, deferred until `navigationRef.current?.isReady()`.
5. `src/helpers/notifications.ts` only contains a `timeAgo()` formatter used by the in-app notification list UI, not by the push pipeline itself.
