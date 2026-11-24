# Stack & Dependencies

> Project technology stack, frameworks, and key dependencies.
> Guarded, not frozen — add discoveries as new sections; correct a wrong claim in place with knowledge-replace.py; never hand-delete.

Write one self-contained `##` section per finding, naming concrete symbols and paths inline — the injected digest quotes only each heading's first content line, so a finding split across sections may never surface.

## Runtime: React Native 0.81.6 (New Architecture, Hermes) with React 19.1.4 and TypeScript 5.0.4
<!-- meta: status=current confidence=verified scope=stack last-verified=2026-09-18 -->
`package.json` pins `react` 19.1.4 and `react-native` 0.81.6; Hermes and the New Architecture are enabled on Android via `BuildConfig.IS_HERMES_ENABLED` / `IS_NEW_ARCHITECTURE_ENABLED` (`android/app/src/main/java/com/more/morecom/MainApplication.kt:50-51`) and on iOS via the `pod-install` script `RCT_NEW_ARCH_ENABLED=1 bundle exec pod install` (`package.json` scripts).
- TypeScript extends `@react-native/typescript-config`; `tsconfig.json` sets `baseUrl: ./src` with path aliases `@components/*`, `@navigation/*`, `@screens/*`, `@theme`, `@types`, `@auth`, `@api`, `@store`, `@utils/*`. The same aliases are duplicated by hand in `babel.config.js:17-31` (`module-resolver`); the comment there says they must be mirrored.
- `@auth` → `./src/auth` points at a directory that does not exist in the tree (`git ls-files src/auth` is empty) — a dead alias.
- Package manager is yarn 1.22.22 (`packageManager` field), Node >=20.19.4; `postinstall` runs `patch-package`.

## Build toolchain: Metro + SVG transformer, Babel with Reanimated plugin, ESLint `@react-native`, Prettier 2.8.8
<!-- meta: status=current confidence=verified scope=tooling last-verified=2026-11-23 -->
`metro.config.js:17-28` sets `react-native-svg-transformer` as `babelTransformerPath` and moves `svg` from `assetExts` to `sourceExts`, so `.svg` files import as React components; `inlineRequires: true` is on.
- `babel.config.js`: `@react-native/babel-preset` with `useTransformReactJSXExperimental`, `@babel/plugin-transform-react-jsx` automatic runtime, `react-native-reanimated/plugin` (`:15`), then `module-resolver` aliases (`:17-31`).
- Lint: `.eslintrc.js` extends only `@react-native`. Format: `.prettierrc.js` = singleQuote, semi, trailingComma `all`, printWidth 120.
- Tests: `jest.config.js` is `preset: 'react-native'` only. Tests live in `__tests__/` (nine files at `4dd29485`, among them `App.test.tsx`, `linking.test.js`, `mapOrderDetails.test.ts`, `leaveToHomeState.test.ts`); `src/` holds none. Corrected 2026-11-23: the earlier text called `App.test.tsx` the sole test.
- `commitlint` with `@commitlint/config-conventional` is declared in `package.json`, but `lefthook.yml` is the untouched upstream example (all commented out) — no git hook enforces lint or commit format.
- Scripts (`package.json`): `yarn start | android | ios | lint | test`, `yarn pod-install`, `yarn config-clear` (deletes react-native-config's generated `GeneratedDotEnv.m`), `yarn tx-push` (pushes Transifex strings from `src/`, needs `TX_TOKEN_MORE` / `TX_SECRET_MORE` in the shell env).

## Key runtime libraries grouped by concern
<!-- meta: status=current confidence=verified scope=stack last-verified=2026-11-12 -->
Client state is zustand 4 with persist (`useUserStore.persist` in `src/navigation/RootNavigation.tsx:24-31`) backed by `react-native-mmkv` 3; server state is `@tanstack/react-query` 5 (`QueryClient` at `App.tsx:37`, `onlineManager` wired to NetInfo at `App.tsx:46-50`; App.tsx refs re-verified 2026-11-12).
- HTTP: `axios` 1.x via `src/api/httpClient.ts` with interceptors (`src/api/authInterceptor.ts`, `src/api/tokenRefreshManager.ts`); a native HMS-compatible client `src/api/NativeHttpClient.ts` backed by `android/app/src/main/java/com/more/morecom/HttpModule.kt`.
- Auth: `react-native-app-auth` 8 (OIDC; `ios/More/AppDelegate.swift` conforms to `RNAppAuthAuthorizationFlowManager`), `@react-native-cookies/cookies`.
- Navigation: `@react-navigation/native` 6 + `native-stack` + `bottom-tabs`.
- i18n: `@transifex/native` + `@transifex/react` (`tx.init` at `App.tsx:32-35` with a custom `src/utils/MemoryCache.ts`), `react-native-localize`, `dayjs` with locales (`src/config/dayjsConfig.ts`).
- Firebase 23.8.8: app, analytics, crashlytics, messaging, remote-config. `firebase.json` turns analytics/perf auto-collection off and crashlytics auto-collection on.
- Marketing/analytics SDKs: Intercom (`@intercom/intercom-react-native` 9.1.1), Microsoft Clarity (`@microsoft/react-native-clarity`), Facebook (`react-native-fbsdk-next`; Android autolinking disabled in `react-native.config.js:7-11`), TikTok events (`src/utils/TikTokEventsLogger.ts`), Google Ads (`src/utils/GoogleAdsTracking.ts`), `src/utils/CampaignAttribution.ts`. Init sequencing lives in `src/helpers/sdkInitializers.ts`.
- Maps: `react-native-maps` 1.27.1 + `react-native-map-clustering`; Huawei `@hmscore/react-native-hms-map` is installed and `isHuaweiDevice` is detected (`src/hooks/useSdkInit.ts:52`) but the HMS map component is unreferenced (→ knowledge:architecture.md#huaweimaptsx-is-fully-dead-code-ishuaweidevice-reaches-custommap-as-an-unused-prop).
- UI: `react-native-reanimated` 4.0.3 + `react-native-worklets`, `react-native-gesture-handler`, `@gorhom/bottom-sheet` 5, `react-native-portalize` (`Host` in `App.tsx:84`), `lottie-react-native`, `react-native-fast-image`, `react-native-svg` 15.15.3, `react-native-render-html`, `react-native-skeleton-content-nonexpo`, `react-native-toast-message`, `react-native-bootsplash`. `react-native-modal` is declared but has zero import sites under `src/`.
- Forms: `react-hook-form` 7. Config: `react-native-config` 1.5.0. Dev only: Reactotron (`src/config/ReactotronConfig.ts`, required before `App` in `index.js:6-8`), `@tanstack/react-query-devtools`.

## Native platform facts: Android com.more.morecom 1.4 (versionCode 95), iOS 15.1+ with static frameworks
<!-- meta: status=current confidence=verified scope=native last-verified=2026-11-05 -->
Android `android/app/build.gradle:93-97` — applicationId `com.more.morecom`, version bumped per release (1.5, versionCode 106 as of 2026-11-05; iOS `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION` in all 4 configs of `ios/More.xcodeproj/project.pbxproj` move in lockstep); `android/build.gradle:13-17` — minSdk 24, compile/target 35, NDK 27.1.12297006, Kotlin 2.0.21; AGP 8.7.0 and firebase-crashlytics-gradle 3.0.2 (`android/build.gradle:27-30`).
- 64-bit only: `ndk.abiFilters "arm64-v8a", "x86_64"` (`android/app/build.gradle:104`) and matching `splits.abi.include` (`:148`) — the CRASH-002/CRASH-005 fix; do not re-add armeabi-v7a.
- Custom native modules under `android/app/src/main/java/com/more/morecom/`: `HttpModule.kt`/`HttpPackage.kt`, `LocationPermissionModule.kt`/`LocationPermissionPackage.kt` (ticket EVP-12453), `MarkerImageView.java`/`MarkerImageViewManager.java`/`MarkerImagePackage.kt`. `android/gradle.properties` is gitignored because it holds signing credentials.
- iOS `ios/Podfile:17,42` — platform 15.1, `use_frameworks! :linkage => :static` (needed for Firebase Swift pods); explicit Firebase Messaging/Crashlytics/Analytics pods with `modular_headers`. Swift `ios/More/AppDelegate.swift`; two Xcode schemes `More` and `More Preview`; the version comes from `MARKETING_VERSION` / `CURRENT_PROJECT_VERSION` build settings, not Info.plist literals. CocoaPods via `Gemfile` + `.ruby-version`.

## patch-package patches applied on postinstall
<!-- meta: status=current confidence=verified scope=deps last-verified=2026-11-13 -->
`patches/` holds patches for:
- react-native-animated-dots-carousel 2.0.1;
- react-native-fast-image 8.6.3 (the CRASH-001 concurrent-modification fix; see `CRASH_REPORT.md`);
- react-native-in-app-review 4.4.2;
- react-native-maps 1.27.1;
- react-native-skeleton-content-nonexpo 1.0.4;
- react-native-svg 15.15.3;
- @react-native-community/netinfo 9.5.0: `Object.assign` keeps the bridgeless native module, the upstream 11.3.1 fix. Delete it on upgrade (→ knowledge:concerns/netinfo-bridgeless-no-initial-state.md).
- react-native-app-auth 8.1.0: Android `prefetchConfiguration` releases its latch on error. 9.0.0 still needs it (→ knowledge:concerns/app-auth-prefetch-offline-deadlock.md). It is Java, so it needs a native rebuild.

A stray `react-native-fast-image+8.6.3.patch.backup` is ignored by patch-package. Bumping any of these packages requires re-validating its patch. On Windows, generate patches with a separator-agnostic `--include` (→ knowledge:concerns/patch-package-include-windows.md).

## Android manifest: permissions, universal-link intent filters, and disabled Firebase init providers
<!-- meta: status=current confidence=verified scope=android last-verified=2026-09-18 -->
`android/app/src/main/AndroidManifest.xml:4-19` declares INTERNET/VIBRATE/CALENDAR(r+w)/CAMERA/scoped-storage(maxSdk 32)/FINE+COARSE_LOCATION/POST_NOTIFICATIONS/`AD_ID`; a `<queries>` block only allowlists `mailto:` SENDTO.
- `MainActivity` is `singleTask`, `exported="true"`, portrait-only, with 8 separate `autoVerify="true"` intent-filters for the 4 marketing hosts (tickets categories, tags, venues, artists, order-details, user/account, homescreen) plus one non-verified filter for the `morecom://` scheme (`:36-226`).
- Meta-data embeds a literal Google Maps API key and a Huawei HMS app id in plaintext (`:229-236`, → knowledge:concerns.md#third-party-keys-duplicated-as-literals-in-native-code); Facebook app id/client token come from `@string` resources instead (`:244-250`).
- Two Firebase content providers are explicitly force-removed via `tools:node="remove"` — `FirebaseInitProvider` and the Crashlytics init provider (`:277-287`) — which is why `MainApplication.kt` initialises Firebase manually with inline `FirebaseOptions`, consistent with `firebase.json` turning off analytics/perf auto-collection.

## iOS Info.plist and entitlements: two entitlement files exist but neither build config uses them
<!-- meta: status=current confidence=verified scope=ios last-verified=2026-09-18 -->
`ios/More/Info.plist:78-130` declares 8 `NS*UsageDescription` keys (Calendar x2, Camera, FaceID, Location x3, PhotoLibrary x2, UserNotification, UserTracking); `CFBundleURLTypes` registers `morecom` and the `fb<app-id>` scheme (`:23-43`); `LSApplicationQueriesSchemes` is Facebook-only (`fbapi`, `fb-messenger-share-api`, `fbauth2`, `fbshareextension`, `:62-68`); `UIBackgroundModes` = `remote-notification`+`fetch` (`:241-245`); `NSAppTransportSecurity` sets `NSAllowsArbitraryLoads=false` / `NSAllowsLocalNetworking=true` (`:71-77`).
- `ios/More/More.entitlements`, `MoreDebug.entitlements`, and `MoreRelease.entitlements` are byte-identical: `aps-environment=development`, 4 `applinks:` associated domains, and pass-type-identifier `pass.com.more.moreapp` (all three files, lines 5-17).
- Verified via `project.pbxproj:359,395,680,796` — all four build configs (Debug/Release/Staging/Preview) set `CODE_SIGN_ENTITLEMENTS = More/More.entitlements`; `MoreDebug.entitlements`/`MoreRelease.entitlements` are listed as project files (`project.pbxproj:48-49`) but referenced by zero build settings — dead files. Because only `More.entitlements` is used and it hardcodes `aps-environment=development`, release/staging/preview builds carry the development APNs entitlement unless Xcode's archive/export re-signing rewrites it from the distribution profile (→ knowledge:concerns.md#open-questions).

## .env file selection: Android switches on Gradle task name; iOS has no equivalent mechanism at all
<!-- meta: status=current confidence=verified scope=config last-verified=2026-09-18 -->
Android picks the env file automatically from the Gradle task name; iOS does not, on either scheme — the invoking shell must set `ENVFILE`.
- `android/app/build.gradle:78-83` — `if (gradle.startParameter.taskNames.any { it.toLowerCase().contains('staging') }) System.setProperty('ENVFILE', '.env.staging')`, same pattern for `'preview'` → `.env.preview`; `project.ext.envConfigFiles = [staging: ".env.staging", preview: ".env.preview", release: ".env", debug: ".env"]` is then consumed by `react-native-config`'s `dotenv.gradle` (`:84`).
- iOS: neither `ios/More.xcodeproj/xcshareddata/xcschemes/More.xcscheme` nor `"More Preview.xcscheme"` set an `ENVFILE` environment variable or run a pre-action script (both only add the `-FIRDebugEnabled` launch argument). `project.pbxproj` has no react-native-config `BuildDotenvConfig` shell-script build phase (grepped for `ENVFILE`/`react-native-config`/`shellScript` — only RN's own bundle script and RNFB CocoaPods scripts exist, `project.pbxproj:240,264-293`). So on iOS, `.env.staging`/`.env.preview` selection must happen in the shell (e.g. `ENVFILE=.env.staging yarn ios`), otherwise react-native-config silently falls back to `.env`.

## Reactotron: dev-only, wired to all six zustand stores plus axios/native HTTP logging
<!-- meta: status=current confidence=verified scope=devtools last-verified=2026-09-18 -->
`src/config/ReactotronConfig.ts:34-111` configures Reactotron only inside `if (__DEV__)`, connecting to `localhost:9090` on both platforms (Android needs `adb reverse tcp:9090 tcp:9090` per the inline comment, `:19-24`) and registering `reactronZustand` against all six stores by name (`auth/user/notifications/events/orders/reservation`, `:52-59`).
- Two custom Reactotron commands are defined but `clearAuthStore` has an empty handler body (`:66-73`) — a stub, not wired to anything.
- `setupReactotronAxiosTracking()` (`:114-163`) attaches axios request/response interceptors for Reactotron logging; `src/api/httpClient.ts:8-45` additionally has its own `logNativeRequest/Response/Error` helpers that call `console.tron` directly for the Android `NativeHttpClient` path, since that path never touches axios interceptors.

## Fonts: AvertaPE family + custom icon font, linked via react-native.config.js
<!-- meta: status=current confidence=verified scope=assets last-verified=2026-09-18 -->
`assets/fonts/` contains 5 AvertaPE weights (Regular, Italic, Light, Semibold, Extrabold) plus `MoreIcons.ttf`; `react-native.config.js:13` links the whole `./assets/fonts` folder as a native asset. `src/theme/index.ts:129-134` maps all 5 weights to `Theme.fonts.fontFamily.{normal,italic,light,semibold,extrabold}`; only `MoreIcons.ttf` is unmapped in the theme (it is consumed directly by icon components). iOS additionally lists all 6 files under `UIAppFonts` in `Info.plist:232-240`; Android autolinking handles font registration without an explicit manifest entry.

## Firebase config: the Xcode project embeds ios/GoogleService-Info.plist (project root), not the copy inside ios/More/
<!-- meta: status=current confidence=verified scope=firebase last-verified=2026-09-18 -->
Two copies exist on disk — `ios/GoogleService-Info.plist` and `ios/More/GoogleService-Info.plist` — but only one is wired into the build.
- The file reference in `project.pbxproj:42` sets `path = "GoogleService-Info.plist"` with no `More/` prefix, sitting inside the `13B07FAE.../* More */` `PBXGroup` (`:65-82`) which itself carries `name = More` but **no `path` key** — unlike sibling entries in the same group such as `AppDelegate.swift` (`path = More/AppDelegate.swift`, `:34`) and the two dead entitlements files (`path = More/MoreDebug.entitlements`, `:48-49`), which carry the `More/` prefix explicitly. Because the group has no path of its own, Xcode resolves the bare-named child against the project directory (`ios/`), not `ios/More/` — so the file actually bundled into `Resources` (`project.pbxproj:209`) is `ios/GoogleService-Info.plist`, despite appearing under a "More"-labeled folder in Xcode's navigator. Edit that one when rotating Firebase config; the `ios/More/` copy is inert.
- Android has a single, unambiguous file: `android/app/google-services.json`.
