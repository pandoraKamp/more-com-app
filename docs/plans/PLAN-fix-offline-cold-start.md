# Fix: offline cold start never shows the No Internet screen

> status: in-progress
> scope: confirmed 2026-11-12 — "Yes" (reply to: write the plan for both fixes, the netinfo patch and the splash fade)
> scope: amended 2026-11-13 — "Update the plan" (reply to: add the react-native-app-auth latch patch and a `.catch` on the prefetch call; the `.catch` is dropped, see Amendments A1)

## Problem
Opening the app with no connection never shows `NoInternetScreen`. The two platforms fail differently. Fixing
the root cause exposes a third problem that has to ship in the same change. The device run on 2026-11-13 found a
fourth, which only affects Android.

| # | What is wrong | Evidence | Who notices |
| --- | --- | --- | --- |
| 1 | netinfo 9.5.0 copies its native module with an object spread. Under the New Architecture the module reaches JS as an empty object whose prototype holds the methods, so `getCurrentState` is lost and JS never gets the launch state. | netinfo `src/internal/nativeInterface.ts:31-32`; RN `TurboModuleBinding.cpp:178-193`; jest repro: `getCurrentState` undefined | iOS, airplane-mode launch: Home from cache, then Home's error screen |
| 2 | The splash overlay fades only after `onNavReady`, which only `NavigationContainer`'s `onReady` calls. Offline, `App.tsx:65` renders `NoInternetScreen` instead, so the overlay, which ends on a white frame, never fades. | `InitializationWrapper.tsx:100-111`, `src/navigation/RootNavigation.tsx:77-86` | Android, airplane-mode launch: white screen (one of two white layers; see row 4) |
| 3 | Fixing 1 makes netinfo's launch callbacks reach JS. `useAppLifecycle` skips only the first one, so later ones refetch all Home data on every online launch. Android can also answer `type: 'unknown'`, reported as offline, before its first update. | `src/hooks/useAppLifecycle.ts:58-66`; netinfo `ConnectivityReceiver.java:45,89-91,156-159`; jest repro: 1 refetch on an online launch | Both: Home refresh spinner and duplicate requests on every launch; Android: a hidden offline flicker |
| 4 | `src/api/auth.ts:18-20` calls react-native-app-auth's `prefetchConfiguration` at startup on Android. Offline, its discovery fetch fails and the error branch rejects without releasing `fetchConfigurationLatch`, so `await()` parks the shared native-modules thread for the life of the process. `RNBootSplash.hide()` queues behind it and never runs, so the white BootSplash dialog stays on top. | app-auth 8.1.0 `RNAppAuthModule.java:129-135,149` (unfixed in 9.0.0, the latest release); `jdb` dump: `mqt_v_native` parked at `:149`; `dumpsys window`: BootSplash dialog over `MainActivity`; offline launch with the prefetch skipped shows No Internet | Android, airplane-mode launch: white screen even with rows 1–3 fixed, and it lasts after reconnecting |

Android hits 2 today only because its native side sends an initial offline event; fixing 1 alone would put iOS
on the same white screen. Row 4 is Android-only: the prefetch call is guarded by `Platform.OS === 'android'`.
All four ship together. Cost of doing nothing: every offline launch shows a broken app. Evidence and probes:
`docs/plans/NOTES-fix-offline-cold-start.md` ("Device legs").

## Goal
- **Observables**
  - Four regression suites pass: `npx jest --ci` on `__tests__/netinfoNativeInterface.test.ts`,
    `__tests__/NoInternetScreen.test.tsx`, `__tests__/networkState.test.ts`, `__tests__/useAppLifecycle.test.tsx`.
    BEFORE (probe at 1f6e2322): bridgeless test `Received: "undefined"`; 0 `onNavReady` calls; helper module
    missing; online and unknown launches each make 1 refetch.
  - The rest of the suite stays green: `npx jest --ci --testPathIgnorePatterns "App\.test\.tsx"`.
  - The patch applies to a clean package: after `npx patch-package --reverse` the spread is back, and
    `npx patch-package --error-on-fail` re-applies it.
  - The app-auth patch releases the latch on both error branches: `fetchConfigurationLatch.countDown();` occurs
    5 times in `RNAppAuthModule.java` when patched and 3 times after `npx patch-package --reverse`.
  - The Android debug build compiles with the app-auth patch applied (`gradlew.bat app:assembleDebug`, Phase 2).
  - Android debug build on the Samsung (Phase 2 device steps, not in the mechanical Acceptance block):
    - An airplane-mode cold start shows the No Internet screen, and airplane mode off brings up Home.
      BEFORE: white screen. With rows 1–3 only (2026-11-13): still white.
    - On that offline cold start, `dumpsys window windows` lists one `MainActivity` window, not the BootSplash
      dialog on top. BEFORE: two.
    - The JS log (`adb logcat | rg ReactNativeJS`) no longer shows `getCurrentState is not a function`.
      BEFORE: present on every launch (jest repro; the release build used for Step 0 does not log it).
    - An online launch shows no Home refresh spinner.
- **Artifacts**
  - `patches/@react-native-community+netinfo+9.5.0.patch`: exactly the three `nativeInterface` files.
  - `src/helpers/networkState.ts` exporting `getOnlineState`; the four test files above.
  - `patches/react-native-app-auth+8.1.0.patch`: exactly `RNAppAuthModule.java`.
- **Wiring**
  - Metro's copy is fixed: `rg -q "Object\.assign\(RNCNetInfo"` on netinfo `src/internal/nativeInterface.ts`.
  - `NoInternetScreen` reports ready: `rg -q "onNavReady\(\)" src/screens/NoInternetScreen.tsx`.
  - All three NetInfo listeners use the helper: `rg -q "getOnlineState\(state\)"` in `App.tsx`,
    `src/hooks/useNetworkMonitor.ts` and `src/hooks/useAppLifecycle.ts`.
  - Fresh installs apply both patches: `package.json:14` runs `patch-package` on `postinstall` (already true), and
    `npx patch-package --error-on-fail` lists `react-native-app-auth@8.1.0 ✔`. The device leg is the consumer
    proof: Gradle compiles the patched copy from `node_modules` through autolinking.

## What you are approving
- **A patch-package patch for netinfo 9.5.0.** The native interface keeps the native module object
  (`Object.assign(RNCNetInfo, {...})`), the change upstream shipped in 11.3.1. JS then gets the launch state,
  and TanStack's `onlineManager` pauses startup requests while offline.
- **`NoInternetScreen` reports ready.** It calls `SplashContext.onNavReady` on mount, as `RootNavigator` does
  from `onReady`. `startFade` runs once, so `RootNavigator`'s later call after a reconnect does nothing.
- **One online/offline rule, `getOnlineState`.** It returns `null` (not known yet) for `type: 'unknown'` or
  `isConnected: null`, so Android's pre-update state no longer counts as offline. `useNetworkMonitor`, the
  `onlineManager` feed and `useAppLifecycle` ignore `null`.
- **`useAppLifecycle` acts only on a real reconnect.** It refreshes the token and refetches Home only on an
  offline→online change. A Wi-Fi↔cellular handover while online no longer refetches.
- **A patch-package patch for react-native-app-auth 8.1.0 (Android Java).** In `prefetchConfiguration`, both
  error branches call `fetchConfigurationLatch.countDown()` after `promise.reject(...)`, so a failed discovery
  fetch frees the native-modules thread instead of parking it. The method's trailing `promise.resolve(...)` is
  then a no-op, because RN's `PromiseImpl.reject` clears `resolve` (`PromiseImpl.kt:205-206`). Sign-in after
  reconnecting still works: `authorize` re-fetches discovery when nothing is cached (`RNAppAuthModule.java:266,288`).
  This needs a native rebuild. No JS change: the `.catch` proposed on 2026-11-13 would catch nothing, because the
  library's JS wrapper discards the native promise (`react-native-app-auth/index.js:127`).
- **Four regression test files.** No user-facing text changes.
- **One behaviour change on iOS.** netinfo's JS reachability check now runs from launch, not only after the
  first network change. It sends a HEAD to `https://clients3.google.com/generate_204` every 60 s while
  reachable, and every 5 s after a failure. Android uses the OS's validated-network flag instead.

`Yours to decide:` keep netinfo's default reachability URL (recommended: no extra code, the library default),
or point it at a More endpoint with `NetInfo.configure` (adds an `App.tsx` edit and needs an endpoint that
answers 204). The plan below assumes the default.

The fixed offline cold start, end to end:

```mermaid
sequenceDiagram
    participant N as RNCNetInfo native
    participant J as netinfo JS state
    participant A as App and useNetworkMonitor
    participant W as InitializationWrapper overlay
    participant S as NoInternetScreen
    participant R as RootNavigator
    participant B as BootSplash dialog
    Note over B: app-auth prefetch fails offline and now releases the native-modules thread
    W->>B: RNBootSplash.hide() runs instead of queueing forever
    A->>J: NetInfo.fetch() and addEventListener at launch
    J->>N: getCurrentState() now reachable after the Object.assign patch
    N-->>J: type none, isConnected false
    J-->>A: getOnlineState gives false
    A->>S: render NoInternetScreen instead of RootNavigator
    S->>W: onNavReady() on mount, new in this plan
    W->>W: Lottie finished, so the overlay fades
    Note over S: user sees the No Internet screen
    N-->>J: change event, connected
    J-->>A: getOnlineState gives true, one refetch on reconnect
    A->>R: mount RootNavigator and Home
    R->>W: onNavReady() from onReady, fade already done so no-op
```

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| -------- | ----- | ------------------- | --------------- | ----- |
| Main agent | — | `__tests__/netinfoNativeInterface.test.ts`, `__tests__/NoInternetScreen.test.tsx`, `__tests__/networkState.test.ts`, `__tests__/useAppLifecycle.test.tsx`, `node_modules/react-native-app-auth/android/src/main/java/com/rnappauth/RNAppAuthModule.java`, `patches/react-native-app-auth+8.1.0.patch`, `docs/knowledge/**`, this plan, its notes file and brief; after Subagent 1 returned, for F-1 (A2): `InitializationWrapper.tsx`, `src/screens/NoInternetScreen.tsx`, `__tests__/InitializationWrapper.test.tsx` | everything | — |
| Subagent 1 — offline fixes | `software-engineer` | netinfo `src/internal/nativeInterface.ts`, `lib/commonjs/internal/nativeInterface.js`, `lib/module/internal/nativeInterface.js` (under `node_modules/@react-native-community/netinfo/`), `patches/@react-native-community+netinfo+9.5.0.patch`, `src/helpers/networkState.ts`, `src/screens/NoInternetScreen.tsx`, `src/hooks/useNetworkMonitor.ts`, `src/hooks/useAppLifecycle.ts`, `App.tsx` | `InitializationWrapper.tsx`, `src/navigation/RootNavigation.tsx`, the four test files | `docs/plans/briefs/fix-offline-cold-start/phase-1/s1-offline-fixes.md` |

NO FILE OVERLAP between subagents confirmed.

Order: the main agent records the Android BEFORE leg, writes the four contract tests and runs them red, then
spawns Subagent 1. After it reports, the main agent makes the app-auth edit and its patch (Step 3: two lines in
one file, too small for a subagent), then runs the Acceptance block, the Android AFTER legs and one code review,
updates `docs/knowledge/`, and commits. One implementation phase: the changes are small, and the JS ones share
the helper, so one worker owns those. Phase 2 is verification only. Steps 0–2 are done (2026-11-12); Step 3 is new.

## Risks and stop conditions
- **No Android device.** `RFGL517Q14Y` is not attached: stop before Phase 1 and ask. A cold debug build takes
  25–50 min. If `cmd connectivity airplane-mode` is refused, ask the user to toggle airplane mode on the phone.
- **Registry fetch fails.** `npx patch-package` must fetch 9.5.0 from the registry: on failure, stop and report.
- **Patch has the wrong files.** If the netinfo patch lists anything other than the three files, or the app-auth
  patch anything other than `RNAppAuthModule.java`, stop and report.
- **iOS can't be built on Windows.** The iOS half rests on the bridgeless test, the RN binding source and the
  upstream fix. The owner checks an iOS build before release: offline launch shows No Internet, reconnect
  shows Home, online launch shows Home with no refresh spinner. If iOS still shows Home's error screen, record
  it in `docs/knowledge/` and re-plan.
- **False offline on iOS.** If `clients3.google.com` is blocked or slower than 15 s, iOS shows No Internet while
  other traffic works. Each swap also unmounts the navigator (pre-existing; Left out).
- **Double requests on reconnect.** After a reconnect, paused startup mutations resume and the reconnect
  refetch also runs, so Home's requests go out twice once. Accepted; this happens only on reconnect.
- **netinfo upgrade.** Versions 11.3.1 and later contain the fix: delete the patch when upgrading.
- **app-auth upgrade.** 9.0.0 still has the bug. Re-check the error branches before deleting the patch on an
  upgrade. If patch-package fails to apply after an upgrade, stop and report.
- **Slow network still delays the splash.** On a connected but slow or captive network, the discovery fetch
  holds the native-modules thread until it succeeds or AppAuth's connection timeout fires. The splash waits
  that long. This is pre-existing and not fixed here (Left out).
- **No network for the online legs.** On 2026-11-13 the phone had no Wi-Fi network it could join and no SIM. If
  `dumpsys connectivity` shows `Active default network: none` with airplane mode off, stop before the
  reconnect, online and mid-session legs and ask.
- **Native rebuild.** The app-auth patch is Java, so Metro alone does not pick it up. Rebuild with
  `assembleDebug`: 2 m 24 s incremental, observed 2026-11-12. Then `adb install -r` the APK. The debug build
  is already installed, so no uninstall is needed.

## Proof
Reviews: one read-only `code-reviewer` over the diff once the gate is green, then one confirming review of the
fixes. Device legs: Phase 2, steps 2 and 3. The Acceptance block runs top to bottom: the reverse/forward lines
come first and leave the tree patched.

### Acceptance
```sh
test "$(rg -c '^diff --git' patches/@react-native-community+netinfo+9.5.0.patch)" -eq 3
test "$(rg -c '^diff --git' patches/react-native-app-auth+8.1.0.patch)" -eq 1
npx patch-package --reverse
rg -q "\.\.\.RNCNetInfo" node_modules/@react-native-community/netinfo/src/internal/nativeInterface.ts
test "$(rg -c 'fetchConfigurationLatch\.countDown\(\);' node_modules/react-native-app-auth/android/src/main/java/com/rnappauth/RNAppAuthModule.java)" -eq 3
npx patch-package --error-on-fail
test "$(rg -c 'fetchConfigurationLatch\.countDown\(\);' node_modules/react-native-app-auth/android/src/main/java/com/rnappauth/RNAppAuthModule.java)" -eq 5
npx patch-package --error-on-fail | rg -q "react-native-app-auth@8\.1\.0 ✔"
rg -q "Object\.assign\(RNCNetInfo" node_modules/@react-native-community/netinfo/src/internal/nativeInterface.ts
rg -q "Object\.assign\(_nativeModule\.default" node_modules/@react-native-community/netinfo/lib/commonjs/internal/nativeInterface.js
rg -q "Object\.assign\(RNCNetInfo" node_modules/@react-native-community/netinfo/lib/module/internal/nativeInterface.js
rc=0; rg -q "\.\.\.RNCNetInfo" node_modules/@react-native-community/netinfo/src/internal/nativeInterface.ts || rc=$?; test "$rc" -eq 1
rg -q "onNavReady\(\)" src/screens/NoInternetScreen.tsx
rg -q "getOnlineState\(state\)" App.tsx
rg -q "getOnlineState\(state\)" src/hooks/useNetworkMonitor.ts
rg -q "getOnlineState\(state\)" src/hooks/useAppLifecycle.ts
rc=0; rg -q "isInitialMount" src/hooks/useAppLifecycle.ts || rc=$?; test "$rc" -eq 1
npx jest --ci __tests__/netinfoNativeInterface.test.ts __tests__/NoInternetScreen.test.tsx __tests__/networkState.test.ts __tests__/useAppLifecycle.test.tsx __tests__/InitializationWrapper.test.tsx
npx jest --ci --testPathIgnorePatterns "App\.test\.tsx"
npx eslint --max-warnings 0 src/helpers/networkState.ts src/screens/NoInternetScreen.tsx src/hooks/useNetworkMonitor.ts __tests__/netinfoNativeInterface.test.ts __tests__/NoInternetScreen.test.tsx __tests__/networkState.test.ts __tests__/useAppLifecycle.test.tsx __tests__/InitializationWrapper.test.tsx
test "$(npx eslint -f compact App.tsx src/hooks/useAppLifecycle.ts | rg -c '(Warning|Error) - ')" -eq 2
test "$(npx eslint -f compact InitializationWrapper.tsx | rg -c '(Warning|Error) - ')" -eq 1
npx prettier --check --end-of-line auto App.tsx InitializationWrapper.tsx src/helpers/networkState.ts src/screens/NoInternetScreen.tsx src/hooks/useNetworkMonitor.ts src/hooks/useAppLifecycle.ts __tests__/netinfoNativeInterface.test.ts __tests__/NoInternetScreen.test.tsx __tests__/networkState.test.ts __tests__/useAppLifecycle.test.tsx __tests__/InitializationWrapper.test.tsx
npx tsc --noEmit --listFiles | rg -q "src/helpers/networkState\.ts"
rc=0; npx tsc --noEmit | rg "^(App\.tsx|InitializationWrapper\.tsx|src/helpers/networkState\.ts|src/screens/NoInternetScreen\.tsx|src/hooks/(useNetworkMonitor|useAppLifecycle)\.ts|__tests__/(netinfoNativeInterface|NoInternetScreen|networkState|useAppLifecycle|InitializationWrapper)\.test\.tsx?)\(" | rg -v "error TS2307: Cannot find module '@api/" | rg -q -v "^InitializationWrapper\.tsx\([0-9]+,[0-9]+\): error TS2322: Type 'string \| Readonly<\{ languageCode" || rc=$?; test "$rc" -eq 1
```

## Left out, and references
- Upgrading netinfo to 11.4.1: a bigger jump than a release branch needs; the patch is the same change.
- Showing No Internet as an overlay so the navigator keeps its place: a separate UX change.
- Repairing `__tests__/App.test.tsx` and the repo-wide tsc and eslint errors: pre-existing, owned by the app team.
- Silencing app-auth's offline "Possible unhandled promise rejection": it comes from the library's JS wrapper,
  which discards the native promise (`index.js:127`). It is dev-only (LogBox) and happens today as well.
- Bounding the discovery fetch on slow networks (a `connectionTimeoutSeconds` in `src/api/auth.ts`, or moving
  the prefetch off startup): a separate change with its own trade-off for sign-in latency.
- Upgrading react-native-app-auth: 9.0.0 has the same bug, and the patch is two lines.

<!-- approver-page-end -->

## Phase 1 — Implementation
Line numbers are advisory; anchor edits by symbol.

### Baseline (observed at 1f6e2322, Git Bash on Windows, repo root)
| Gate | Command | Observed |
| --- | --- | --- |
| jest, whole repo | `npx jest --ci` | red: `App.test.tsx` cannot parse `react-native-config`. Excluded; coverage given up: the App smoke render, which never runs today |
| jest, scoped | `npx jest --ci --testPathIgnorePatterns "App\.test\.tsx"` | green: 3 suites, 21 tests |
| tsc | `npx tsc --noEmit` | red: 522 errors repo-wide. In touched files only `App.tsx(16,39)` and `src/hooks/useAppLifecycle.ts(7,73)`, both `TS2307 Cannot find module '@api/…'`; the gate filters those two |
| eslint | `npx eslint .` | red: 380 errors, 1927 warnings. `App.tsx` 1 warning, `useAppLifecycle.ts` 1 error (`exhaustive-deps`, another effect): the gate holds that count at 2; `NoInternetScreen.tsx` and `useNetworkMonitor.ts` clean |
| prettier | `npx prettier --check --end-of-line auto <touched>` | `App.tsx`, `useNetworkMonitor.ts` clean; `NoInternetScreen.tsx` (8 lines) and `useAppLifecycle.ts` (5 lines) drift. The plan owns formatting them. Without `--end-of-line auto` every file fails: `core.autocrlf=true` gives CRLF on disk |
| patch-package | `npx patch-package --error-on-fail` | green: six patches `✔` (seven with netinfo, 2026-11-13) |
| app-auth latch | `rg -c 'fetchConfigurationLatch\.countDown\(\);' node_modules/react-native-app-auth/android/src/main/java/com/rnappauth/RNAppAuthModule.java` | `3` at 1f6e2322 (2026-11-13); the file is LF |
| Android build | PowerShell, `android/`: `.\gradlew.bat app:assembleDebug -x lint -PreactNativeDevServerPort=8081` | green at 1f6e2322, 2 m 24 s incremental (2026-11-12) |

### Step 0 — BEFORE leg on Android (main agent, one-shot)
1. Install a debug build of HEAD. In PowerShell, from `android/`:
   `$env:ANDROID_SERIAL='RFGL517Q14Y'; .\gradlew.bat app:installDebug -x lint -PreactNativeDevServerPort=8081`.
2. In a separate terminal at the repo root, start Metro: `npx react-native start`. Then run
   `adb -s RFGL517Q14Y reverse tcp:8081 tcp:8081`.
3. Cold-start offline:
   - `adb -s RFGL517Q14Y shell cmd connectivity airplane-mode enable`
   - `adb -s RFGL517Q14Y shell am force-stop com.more.morecom`
   - `adb -s RFGL517Q14Y shell monkey -p com.more.morecom -c android.intent.category.LAUNCHER 1`
4. After about 10 s, take the screenshot:
   - `adb -s RFGL517Q14Y shell screencap -p /sdcard/before-offline.png`
   - `adb -s RFGL517Q14Y pull /sdcard/before-offline.png <scratchpad>/`
   Use this instead of `exec-out … >`: PowerShell 5.1 corrupts binary redirects.
5. Record two observations in the notes file: the screen is white, and Metro shows
   `Possible unhandled promise rejection … getCurrentState is not a function`.
6. Turn airplane mode off.

### Step 1 — contract tests (main agent, implement nothing)
Write the four files below, run the first jest line of the Acceptance block, and confirm each non-control
test fails as the Goal's BEFORE says. The netinfo control test and the lifecycle "offline launch comes back
online" test pass at HEAD.

- **`__tests__/netinfoNativeInterface.test.ts`**
  - Setup: put a native module on `NativeModules.RNCNetInfo` and load netinfo's
    `lib/commonjs/internal/nativeInterface` inside `jest.isolateModules`. Delete it again in `afterEach`.
  - Tests: "keeps getCurrentState from an own-property native module" (the control) and "keeps getCurrentState
    from a bridgeless-shaped native module" (`Object.create(nativeMethods())`). Each expects `getCurrentState`
    to be a function and `eventEmitter` to be defined.
- **`__tests__/NoInternetScreen.test.tsx`**
  - Mocks: `lottie-react-native` → `'LottieView'`; `react-native-safe-area-context` → zero insets;
    `../InitializationWrapper` → `{ SplashContext: createContext(...) }` via `jest.requireActual('react')`.
  - Test: "reports ready so the splash overlay can fade". Render `NoInternetScreen` in a provider with a
    `jest.fn` `onNavReady` and expect exactly 1 call.
- **`__tests__/networkState.test.ts`**
  - One `it.each` over `getOnlineState` from `../src/helpers/networkState`:
    - `unknown` (`isConnected: false`) → `null`
    - `isConnected: null` → `null`
    - `none` → `false`
    - Wi-Fi, reachability `null` → `true`
    - Wi-Fi, reachability `false` → `false`
    - cellular, reachability `true` → `true`
  - Each case title states the rule.
- **`__tests__/useAppLifecycle.test.tsx`**
  - Mocks: netinfo's default `addEventListener` pushes listeners into `mockListeners`. Also mocked:
    `react-native-device-info` (`getFontScale` resolves 1), `../src/store` (auth signed out; `useEventStore`
    exposes a `mockRefetchAllData` jest.fn; `useUserStore()` returns `setFontScale`),
    `../src/api/tokenRefreshManager`, `../src/helpers/appHelpers` and `../src/helpers/breadcrumbs`.
  - Rendering: a `Host` component calls the hook; `act` feeds each state to every listener.
  - Tests:
    - "does not refetch on an online launch": `[wifi(null), wifi(null), wifi(true)]` → 0 calls.
    - "does not treat an unknown launch state as offline": `[unknown, wifi(null), wifi(true)]` → 0 calls.
    - "refetches once when an offline launch comes back online": `[offline, offline, wifi(null), wifi(true)]`
      → 1 call.

The exact text of all four, as probed, is in the notes file under "Contract test text".

### Step 2 — Subagent 1
Spawn `software-engineer` with the Rule 5 preamble and its brief,
`docs/plans/briefs/fix-offline-cold-start/phase-1/s1-offline-fixes.md`.

### Step 3 — app-auth latch (main agent)
The red reproducer is already on record: an offline cold start with Steps 1–2 applied stays white
(notes, "Device legs").
1. In `node_modules/react-native-app-auth/android/src/main/java/com/rnappauth/RNAppAuthModule.java`,
   `prefetchConfiguration`, add `fetchConfigurationLatch.countDown();` in two places:
   - the `serviceConfiguration` catch, directly after its `promise.reject("configuration_error", ...)`
     (`:121-123`);
   - the `onFetchConfigurationCompleted` error branch, after `promise.reject("service_configuration_fetch_error",
     ...)` and before its `return;` (`:133-135`).
   Keep LF line endings and the file's 4-space indent. Touch no other method.
2. Generate the patch with a separator-agnostic include, because patch-package matches backslash paths on Windows
   (→ knowledge:concerns/patch-package-include-windows.md):
   `npx patch-package react-native-app-auth --include "rnappauth.RNAppAuthModule[.]java$"`.
   Check that `rg -c '^diff --git' patches/react-native-app-auth+8.1.0.patch` prints `1`. If it doesn't, stop.
3. Run the new Acceptance lines for app-auth. They also prove the patch reverses and re-applies.

There is no JVM test harness in the repo (`android/app/src` has only `debug`, `main` and `release`), so the
regression proof for row 4 is the Phase 2 device leg plus the latch count line. On the device, the leg fails
before Step 3 (white screen, two `MainActivity` windows) and passes after it.

## Phase 2 — Verification
1. **Acceptance block.** Run it: `bash ~/.claude/skills/plan-verify/scripts/acceptance.sh` on this plan. Its
   Wiring legs are the `rg -q "Object\.assign\(RNCNetInfo"`, `rg -q "onNavReady\(\)"` and three
   `rg -q "getOnlineState\(state\)"` lines. The tsc lines settle the open probe: whether the test files
   typecheck in the repo.
2. **Android AFTER legs.**
   - Rebuild and reinstall:
     - from `android/` in PowerShell, `$env:ANDROID_SERIAL='RFGL517Q14Y'; .\gradlew.bat app:assembleDebug -x lint -PreactNativeDevServerPort=8081`;
     - then `adb -s RFGL517Q14Y install -r android/app/build/outputs/apk/debug/app-debug.apk`.
   - Restart Metro with `npx react-native start --reset-cache`, because netinfo changed under `node_modules`.
   - Offline means airplane mode plus `adb shell cmd wifi set-wifi-enabled disabled`, because this Samsung keeps
     Wi-Fi on in airplane mode.
   - JS logs come from `adb logcat | rg ReactNativeJS`; Metro no longer prints them.
   - In Git Bash, set `MSYS_NO_PATHCONV=1` before any `adb shell` path argument.
   - Screenshot each leg with Step 0's `screencap`/`pull` commands and record the results in the notes file.
   - Offline cold start: the No Internet screen, no `getCurrentState is not a function` in logcat, and
     `adb shell dumpsys window windows | rg -c "Window\{.*com.more.morecom/"` prints `1`.
   - Airplane mode off: Home with fresh data.
   - Online cold start: Home with no refresh spinner.
   - Airplane mode on mid-session: the No Internet screen.
3. **Android online-launch probe (Finding 3).** Over three online cold starts, Home never flashes or remounts
   after the splash, and Metro shows no `NoInternetScreen` render.
4. **Review.** One read-only `code-reviewer` over both patches, the five source files and the four tests. Fix
   every finding, re-run the gate, then one confirming review.
5. **Regression tests by name:**
   - netinfo › "keeps getCurrentState from a bridgeless-shaped native module"
   - NoInternetScreen › "reports ready so the splash overlay can fade"
   - every `getOnlineState` case
   - useAppLifecycle › "does not refetch on an online launch" and "does not treat an unknown launch state as
     offline"
   - app-auth: the device's offline cold-start leg (one `MainActivity` window) plus the latch-count lines
     (3 → 5)
6. **Knowledge updates.**
   - Rewrite the netinfo concern to "patched in `patches/…9.5.0.patch`; iOS device check pending (owner)", and
     remove it only after the owner confirms.
   - Remove the splash concern once the Android AFTER leg passes.
   - Rewrite the app-auth concern (→ knowledge:concerns/app-auth-prefetch-offline-deadlock.md) to "patched in
     `patches/react-native-app-auth+8.1.0.patch`". Keep the slow-network delay as its open remainder.
   - Add both patches to the patch list in `stack.md`.
   - In `architecture.md` (bootstrap section), change the overlay sentence to "navigator or NoInternetScreen".
   - Add one `log.md` fix entry.
   No README change: the only visible difference is that the screen now appears.
7. **Commit on the checked-out branch (`fix/no-internet-screen`), and only when the owner says to commit.**
   - the plan, notes and brief at the first status flip;
   - both patches, the helper and the four source edits;
   - the tests;
   - the knowledge files.
8. **iOS handoff.** Give the owner the iOS check from Risks.

## Coverage
| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| Four regression suites pass: `npx jest --ci` on `__tests__/netinfoNativeInterface.test.ts`, | Phase 1 / main agent (tests), Subagent 1 (fixes) | Step 1; brief steps 1–8 |
| The rest of the suite stays green: `npx jest --ci --testPathIgnorePatterns "App\.test\.tsx"`. | Phase 2 / main agent | Acceptance block |
| The patch applies to a clean package: after `npx patch-package --reverse` the spread is back, and | Phase 1 / Subagent 1 | brief step 4 |
| An airplane-mode cold start shows the No Internet screen, and airplane mode off brings up Home. | Phase 2 / main agent | Phase 2 step 2 |
| The JS log (`adb logcat \| rg ReactNativeJS`) no longer shows `getCurrentState is not a function`. | Phase 2 / main agent | Phase 2 step 2 |
| An online launch shows no Home refresh spinner. | Phase 2 / main agent | Phase 2 steps 2–3 |
| `patches/@react-native-community+netinfo+9.5.0.patch`: exactly the three `nativeInterface` files. | Phase 1 / Subagent 1 | brief steps 1–4 |
| `src/helpers/networkState.ts` exporting `getOnlineState`; the four test files above. | Phase 1 / Subagent 1 (helper), main agent (tests) | brief step 5; Step 1 |
| Metro's copy is fixed: `rg -q "Object\.assign\(RNCNetInfo"` on netinfo `src/internal/nativeInterface.ts`. | Phase 1 / Subagent 1 | brief step 1 |
| `NoInternetScreen` reports ready: `rg -q "onNavReady\(\)" src/screens/NoInternetScreen.tsx`. | Phase 1 / Subagent 1 | brief step 6 |
| All three NetInfo listeners use the helper: `rg -q "getOnlineState\(state\)"` in `App.tsx`, | Phase 1 / Subagent 1 | brief step 7 |
| The app-auth patch releases the latch on both error branches: `fetchConfigurationLatch.countDown();` occurs | Phase 1 / main agent | Step 3 |
| The Android debug build compiles with the app-auth patch applied (`gradlew.bat app:assembleDebug`, Phase 2). | Phase 2 / main agent | Phase 2 step 2 |
| On that offline cold start, `dumpsys window windows` lists one `MainActivity` window, not the BootSplash | Phase 2 / main agent | Phase 2 step 2 |
| `patches/react-native-app-auth+8.1.0.patch`: exactly `RNAppAuthModule.java`. | Phase 1 / main agent | Step 3 |
| Fresh installs apply both patches: `package.json:14` runs `patch-package` on `postinstall` (already true), and | Phase 1 / main agent | Step 3; Acceptance block |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- Upgrading `@react-native-community/netinfo` past 9.5.0.
- Rendering `NoInternetScreen` as an overlay so navigation state survives going offline.
- A custom reachability URL, unless the owner picks it on the `Yours to decide:` line.
- De-duplicating the reconnect requests (paused mutations resuming plus the reconnect refetch).
- The pre-existing `exhaustive-deps` error and inline-style warning in the touched files, and the `@api/*` tsc
  alias errors.
- Repairing `__tests__/App.test.tsx` (the `react-native-config` transform) and the repo-wide tsc and eslint errors.
- iOS device verification on this machine: there is no macOS here. The owner runs it.
- Any JS change in `src/api/auth.ts` (a `.catch`, a timeout, deferring the prefetch).
- Other methods in `RNAppAuthModule.java`: none of them use a latch.

## Amendments
### A1 — 2026-11-13: add the react-native-app-auth latch patch (Problem row 4)
- **Why.** The Android AFTER leg with Steps 1–2 applied was still a white screen. Probes found the BootSplash
  dialog never dismissed, because `RNAppAuthModule.prefetchConfiguration` parks the native-modules thread
  offline. Skipping the prefetch made the same launch show No Internet. Evidence: notes, "Device legs";
  → knowledge:concerns/app-auth-prefetch-offline-deadlock.md.
- **Approval.** The owner replied "Update the plan" to the proposal (latch patch plus a `.catch`). The work this
  entry authorizes waits for the owner's approval of the updated plan.
- **Changed from the proposal.** The `.catch` is dropped. The library's JS wrapper never returns the native promise
  (`node_modules/react-native-app-auth/index.js:127`), so a `.catch` on `prefetchConfiguration(config)` would
  not see the offline rejection.
- **Added:** Problem row 4; Goal bullets for the latch count, the build, the window count, the patch artifact and
  the postinstall wiring; Step 3; Acceptance lines (diff count 1, latch count 3 after reverse and 5 after
  forward, `react-native-app-auth@8.1.0 ✔`); risks; the Coverage rows.
- **Changed criteria:** none of the approved lines were loosened.
  - Goal: "The Metro log no longer shows `getCurrentState is not a function`" now reads "The JS log
    (`adb logcat | rg ReactNativeJS`) no longer shows …". It cannot be run as written: RN 0.81 sends JS logs to
    DevTools, and Metro prints "JavaScript logs have moved!". Logcat carries the same `ReactNativeJS` lines,
    observed 2026-11-13.
  - The commit step now names the checked-out
  branch `fix/no-internet-screen` instead of `release/1.5`, per the owner's standing rule (commit on the
  checked-out branch), and waits for the owner's word.
- **Record of execution drift (Steps 0–2):**
  - Step 0 used the Play Store 1.5 (106) release build, not a fresh debug build.
  - Brief s1 step 4's `--include "internal/nativeInterface\.(ts|js)$"` matched nothing on Windows. The worker used
    `internal.nativeInterface[.](ts|js)$` and got the same 3-file patch. The brief is unchanged and this entry
    records the deviation.

### A2 — 2026-11-13: review finding F-1, withdraw splash readiness when NoInternetScreen unmounts
- **Finding** (code review, Phase 2 step 4).
  - `NoInternetScreen`'s `onNavReady()` sets `isNavReadyRef` for good (`InitializationWrapper.tsx:107-111`).
  - Scenario: an offline launch, then a reconnect while the Lottie is still playing. `RootNavigator` mounts, the Lottie finishes before `RootNavigator` is hydrated or ready, and `onSplashDone` fades onto its `null` render or white fallback for a few frames.
- **Approval.** The owner chose "Fix it now" on 2026-11-13.
- **Change** (main agent; this adds `InitializationWrapper.tsx` to the main agent's owned files).
  - `SplashContext` gains `onNavUnready()`, which sets `isNavReadyRef.current = false`. No `hasFaded` guard is needed, because `startFade` returns early once it has run (`InitializationWrapper.tsx:85`).
  - `NoInternetScreen`'s mount effect returns `onNavUnready` as its cleanup.
- **Tests added.**
  - `__tests__/NoInternetScreen.test.tsx` › "withdraws ready when it unmounts".
  - `__tests__/InitializationWrapper.test.tsx` › "does not fade when the content that reported ready has gone" and "fades once the splash has finished and the content is ready".
- **Baseline at 1f6e2322, observed 2026-11-13.**
  - `InitializationWrapper.tsx` has 1 eslint warning (inline style, `:127`).
  - Prettier drift: an empty `catch` and the `SplashScreen` props line. Formatting it is owned here, as for the other touched files.
  - 1 tsc error, `InitializationWrapper.tsx(40,9)` `TS2322`, from `getUserLocale`'s return type. This is pre-existing.
- **Acceptance additions.**
  - The jest line gains `__tests__/InitializationWrapper.test.tsx`.
  - The `--max-warnings 0` eslint line gains that test.
  - A new count line holds `InitializationWrapper.tsx` at its 1 pre-existing eslint warning.
  - The prettier line gains both files.
  - The tsc filter gains both files, and filters the pre-existing `TS2322` in `InitializationWrapper.tsx` (line 40 at HEAD, 42 after the edit) by its message, not its line, as it already does for `@api/`.
- **No approved line is loosened.**
