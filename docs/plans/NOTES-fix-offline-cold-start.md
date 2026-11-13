# Notes: fix offline cold start

Evidence for `docs/plans/PLAN-fix-offline-cold-start.md` that no executor needs to act on. Retires with the plan.

## Reports (2026-11-12, owner)
- iOS, airplane mode, cold start: splash → Home with cached data and a spinner → Home `ErrorScreen`
  ("Oops! Something went wrong while loading the app."). `NoInternetScreen` never appears.
- Android, airplane mode, cold start: a white screen.

## Why iOS and Android differ (read from source, 2026-11-12)
- iOS: `RNCConnectionStateWatcher` sets its first state synchronously in `init`
  (`node_modules/@react-native-community/netinfo/ios/RNCConnectionStateWatcher.m:127-130`) and
  `ios/RNCNetInfo.m:85` emits only on a later change while observing. With `getCurrentState` lost (cause 1),
  JS never receives the launch state, `useNetworkMonitor` stays `null`, and `App.tsx:65` renders `RootNavigator`.
- Android: `NetworkCallbackConnectivityReceiver.register()` posts `asyncUpdateAndSend(0)`
  (`android/.../NetworkCallbackConnectivityReceiver.java:53-62`); `UNKNOWN` → `NONE` is a change and is sent when
  a listener exists (`ConnectivityReceiver.java:45,110-131`). JS learns it is offline before
  `NavigationContainer` is ready, so `NoInternetScreen` replaces `RootNavigator` and the overlay never fades (cause 2).
- Why Home shows an error instead of waiting: TanStack's `onlineManager` (`App.tsx:46-50`) never gets
  `setOnline(false)` on iOS, so the startup mutations in `src/hooks/useInitialize.ts` run, retry 3 times on a
  network error (`shouldRetryApiMutation`, `:50-54`) and call `setError(true)`; `HomeScreen.tsx:265-273` renders
  `ErrorScreen`.
- Side effect on iOS: `useAppLifecycle.ts:58-61` skips the first NetInfo callback as the "initial mount";
  with no initial callback, the first real reconnect is the one skipped, so no token refresh runs then.

## The white frame (2026-11-12)
`assets/animations/splashscreen_idea_4_opt.json`: `op` 74 at 29.97 fps. `morecom_logo.png`, `lime.png` and
`purple.png` go from opacity 100 at frame 70.999 to 0 at 73.999. The only layer left is `Shape Layer 1`,
a 1223.688 × 2054.328 rectangle filled `[1, 1, 1]` at opacity 100, over the white `SplashScreen` container
(`src/screens/SplashScreen.tsx:69-74`).

## Upstream fix
netinfo changelog 11.3.1: "update nativeInterface default export to support bridgeless mode". The 11.4.1
`src/internal/nativeInterface.ts` reads:

```ts
const nativeInterface = Object.assign(RNCNetInfo, {
  get eventEmitter(): NativeEventEmitter { /* unchanged body */ },
});
export default nativeInterface;
```

Sources: https://www.github.com/react-native-netinfo/react-native-netinfo/releases and
https://cdn.jsdelivr.net/npm/@react-native-community/netinfo@11.4.1/src/internal/nativeInterface.ts

## Which netinfo entry each runtime loads
- Metro: netinfo `package.json` has `"react-native": "src/index.ts"`; `metro.config.js` does not override
  `resolverMainFields`, so the app bundles `src/`.
- Jest: a probe printed the stack through `lib/commonjs/internal/state.js`, so jest loads `main`
  (`lib/commonjs`). Both copies must be patched; `lib/module` is patched to keep the package consistent.

## Planning probes (2026-11-12, HEAD 1f6e2322, scratch copies, nothing written to the tree)
- Prototype-backed `NativeModules.RNCNetInfo` through `NetInfo.fetch()`: `TypeError:
  _nativeInterface.default.getCurrentState is not a function`, and the unhandled rejection from the `State`
  constructor crashed the jest worker ("Jest worker encountered 4 child process exceptions"). So the regression
  test asserts at the native-interface layer instead of through `fetch()`.
- Planned `netinfoNativeInterface` test at HEAD: control passes; bridgeless shape fails `Expected: "function"`,
  `Received: "undefined"`. Against a scratch copy of `lib/commonjs/internal/nativeInterface.js` with the
  `Object.assign` change: passes.
- Planned `NoInternetScreen` test at HEAD: renders with the three mocks, `onNavReady` called 0 times (red).
  Against a scratch copy of the screen with the effect added: called once (green).
- tsc filter regex `^(src/screens/NoInternetScreen\.tsx|__tests__/(NoInternetScreen|netinfoNativeInterface)\.test\.tsx?)\(`:
  matched a fabricated error line for `src/screens/NoInternetScreen.tsx` (rc 0) and did not match today's
  `TikTokEventsLogger.ts` / `InitializationWrapper.tsx` lines (rc 1).
- `npx tsc --noEmit --listFiles` lists `src/screens/NoInternetScreen.tsx` and every `__tests__/` file, so the
  typecheck covers the new tests.
- Open: typechecking the two test files from the scratchpad was inconclusive (jest types do not resolve outside
  the repo). The in-repo tsc criterion settles it during Phase 2.
- Both planned test files pass `eslint --max-warnings 0` and `prettier` when piped as `__tests__/<name>`.

## Baseline gate output (2026-11-12, HEAD 1f6e2322, Git Bash on Windows, repo root)
- `npx jest --ci`: exit 1 — `__tests__/App.test.tsx` fails to parse `node_modules/react-native-config/index.js`
  (`Cannot use import statement outside a module`); 3 suites, 21 tests pass.
- `npx jest --ci --testPathIgnorePatterns "App\.test\.tsx"`: exit 0 — 3 suites, 21 tests.
- `npx tsc --noEmit`: exit 2 — 522 `error TS` lines; none in `src/screens/NoInternetScreen.tsx`.
- `npx eslint .`: exit 1 — 2307 problems (380 errors, 1927 warnings);
  `npx eslint src/screens/NoInternetScreen.tsx`: exit 0, no output.
- `npx prettier --check src/screens/NoInternetScreen.tsx`: exit 1 (not formatted at HEAD).
- `npx patch-package --error-on-fail`: exit 0, all six existing patches `✔` (patch-package 8.0.1).
- Touched files added after review: tsc errors only `App.tsx(16,39)` and `src/hooks/useAppLifecycle.ts(7,73)`
  (`TS2307 Cannot find module '@api/…'`); `npx eslint -f compact App.tsx src/hooks/useAppLifecycle.ts` gives
  2 problems (inline-style warning at `App.tsx:82`, `exhaustive-deps` error at `useAppLifecycle.ts:94`);
  `useNetworkMonitor.ts` lint-clean. `core.autocrlf=true` (`git ls-files --eol`: `i/lf w/crlf`), so plain
  `prettier --check` fails every file; with `--end-of-line auto` only `useAppLifecycle.ts` (5 lines) and
  `NoInternetScreen.tsx` (8 lines) drift.

## Draft review fold (2026-11-12)
A read-only `code-reviewer` pass over the first draft raised nine findings; each was re-checked against the
code before folding:
1. `netinfo/android/build/` exists, and patch-package's default exclude is only `^package\.json$`
   (`patch-package/dist/index.js:68`) → generate with `--include "internal/nativeInterface\.(ts|js)$"`, and
   gate the diff count at 3.
2. After the fix, launch callbacks reach `useAppLifecycle`, which skips only the first → `refetchAllData` on
   every online launch (`useInitialize.ts:666-689`; `isRefetching` drives Home's `RefreshControl`,
   `HomeScreen.tsx:338-339,382-383`) → act only on offline→online.
3. Android `getCurrentState` returns the current `mConnectionType` synchronously (`ConnectivityReceiver.java:89-91`),
   `UNKNOWN` until the posted update runs, reported as `isConnected: false` (`:156-159`) → `getOnlineState`
   treats `unknown` as not known yet.
4. The Android offline leg cannot tell whether the netinfo half works → record the Metro
   `getCurrentState is not a function` rejection BEFORE and its absence AFTER.
5. `yarn install --frozen-lockfile` after deleting the package does nothing (`.yarn-integrity`), and
   `patch-package --error-on-fail` on a patched tree succeeds via the reverse dry-run → reverse, check the spread
   is back, forward.
6. `adb exec-out screencap -p >` in PowerShell 5.1 corrupts PNGs → `screencap` to `/sdcard` and `adb pull`.
7. Do not remove the netinfo concern while the iOS check is pending → rewrite it as patched, pending.
8. `stack.md` cited `App.tsx:48` and `:59-65` → corrected in place to `:37` and `:46-50` (plus `tx.init`,
   `Host`, and `isHuaweiDevice`, which lives in `src/hooks/useSdkInit.ts:52`).
9. The brief's gate line used `!` → copied the plan's `rc=` form.
The bridgeless premise is now read from source: `TurboModuleBinding.cpp:178-193` builds an empty
`jsRepresentation` whose `__proto__` is the host object; the knowledge page was upgraded to `verified`.

## Lifecycle contract probe (2026-11-12, HEAD 1f6e2322)
The `useAppLifecycle` test text below, run from a scratch copy with absolute paths: "does not refetch on an
online launch" and "does not treat an unknown launch state as offline" fail with `Expected number of calls: 0`,
`Received number of calls: 1`; "refetches once when an offline launch comes back online" passes. The green side
was not run at planning time (it needs the helper); Phase 1 Step 1 and the worker's red proofs settle it.
All four test texts pass `eslint --max-warnings 0` and `prettier` when piped as `__tests__/<name>`.

## Device legs (Samsung RFGL517Q14Y, 2026-11-12/13)
- **Before (Step 0).** Used the Play Store 1.5 (106) release build, the same version as HEAD, instead of a fresh debug build. An airplane-mode cold start showed a white screen. The release build logs no `getCurrentState` rejection, so that BEFORE line still rests on the jest repro.
- **Trap: Wi-Fi in airplane mode.** This Samsung keeps Wi-Fi on in airplane mode. Each offline leg also needs `adb shell cmd wifi set-wifi-enabled disabled`.
- **Logs.** JS logs no longer reach the Metro terminal (they go to DevTools). Use `adb logcat | rg ReactNativeJS` instead.
- **After, offline cold start (debug build, plan changes applied): still a white screen.**
  - Probes show that JS did its part: netinfo `fetch` returns `type: none` (no `getCurrentState` error), `NoInternetScreen` mounts, `onNavReady` fires, and `startFade` runs. The native-driven fade never completed, though.
  - `RNBootSplash.hide()` and `isVisible()` never resolved. `dumpsys window` showed the BootSplash dialog on top.
  - A `jdb` thread dump showed the native-modules thread parked in `RNAppAuthModule.prefetchConfiguration` on a latch that its error path never releases (→ knowledge:concerns/app-auth-prefetch-offline-deadlock.md).
  - With `prefetchConfiguration` in `src/api/auth.ts` temporarily skipped, the same launch showed the No Internet screen. The probe was reverted afterwards.
- **Not run at first.** The reconnect, online, mid-session and three-launch legs had to wait, because the phone had no reachable network early on 2026-11-13. On 2026-11-12, one online launch of the patched build reached onboarding with no `getCurrentState` error.
- **After, with all four fixes (Step 3 applied; debug build reinstalled 2026-11-13).** `assembleDebug` was green in 4 m 22 s, including `:react-native-app-auth:compileDebugJavaWithJavac`. The phone was on Wi-Fi "Freedom".
  - **Offline cold start:** the No Internet screen, 0 `getCurrentState` hits in logcat, 1 app window.
  - **Airplane mode off:** Home with data, 1 window.
  - **Online cold starts ×3,** each a 16-frame burst at about 1 fps tiled into a contact sheet: white BootSplash while JS loads from Metro, then the splash Lottie, then Home. No `NoInternetScreen` frame, no refresh spinner, 0 `getCurrentState` hits, 1 window each.
  - **Airplane mode on mid-session:** the No Internet screen.
  - **Pre-existing, not from this change:** a dev toast `NativeHttpClient error: Response too large (15MB), max 12MB` appears on online launches. It also appeared on the untouched Play Store build.
  - **Not observable from logs:** the reconnect refetch count, because `useAppLifecycle` logs only skipped refetches. `__tests__/useAppLifecycle.test.tsx` pins it at 1.
- **After the F-1 fix (A2: `onNavUnready`; JS only, served by Metro; 2026-11-13 01:47).** I re-ran three legs: offline cold start (No Internet screen), reconnect (Home) and an online cold start (Home). Each had 1 app window and 0 `getCurrentState` hits.
  - The F-1 race itself was not timed on the device: it needs a reconnect inside the roughly 2.5 s splash.
  - `__tests__/InitializationWrapper.test.tsx` pins it, with red proofs (a no-op `onNavUnready` gives 1 fade instead of 0; a missing cleanup gives 0 unready calls instead of 1).

## Contract test text
`__tests__/netinfoNativeInterface.test.ts`:

```ts
import { NativeModules } from 'react-native';

// Under the New Architecture a native module's methods are not own properties of its JS object.
// netinfo 9.5.0 copied the module with an object spread, which dropped them, so NetInfo never
// learned the launch state (patches/@react-native-community+netinfo+9.5.0.patch).
type NativeInterface = { getCurrentState?: unknown; eventEmitter?: unknown };

const nativeMethods = () => ({
  getCurrentState: jest.fn(),
  configure: jest.fn(),
  addListener: jest.fn(),
  removeListeners: jest.fn(),
});

const loadNativeInterface = (nativeModule: object): NativeInterface => {
  (NativeModules as Record<string, unknown>).RNCNetInfo = nativeModule;
  let nativeInterface: NativeInterface = {};
  jest.isolateModules(() => {
    nativeInterface = require('@react-native-community/netinfo/lib/commonjs/internal/nativeInterface').default;
  });
  return nativeInterface;
};

describe('netinfo native interface', () => {
  afterEach(() => {
    delete (NativeModules as Record<string, unknown>).RNCNetInfo;
  });

  it('keeps getCurrentState from an own-property native module', () => {
    const nativeInterface = loadNativeInterface(nativeMethods());
    expect(typeof nativeInterface.getCurrentState).toBe('function');
    expect(nativeInterface.eventEmitter).toBeDefined();
  });

  it('keeps getCurrentState from a bridgeless-shaped native module', () => {
    const nativeInterface = loadNativeInterface(Object.create(nativeMethods()));
    expect(typeof nativeInterface.getCurrentState).toBe('function');
    expect(nativeInterface.eventEmitter).toBeDefined();
  });
});
```

`__tests__/NoInternetScreen.test.tsx`:

```tsx
import React from 'react';
import renderer, { act } from 'react-test-renderer';

import NoInternetScreen from '../src/screens/NoInternetScreen';
import { SplashContext } from '../InitializationWrapper';

jest.mock('lottie-react-native', () => 'LottieView');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
// The real wrapper pulls in Intercom, BootSplash and the stores; the screen only needs the context.
jest.mock('../InitializationWrapper', () => {
  const { createContext } = jest.requireActual<typeof import('react')>('react');
  return { SplashContext: createContext({ isSplashDone: false, onNavReady: () => {} }) };
});

describe('NoInternetScreen', () => {
  it('reports ready so the splash overlay can fade', () => {
    const onNavReady = jest.fn();
    act(() => {
      renderer.create(
        <SplashContext.Provider value={{ isSplashDone: false, onNavReady }}>
          <NoInternetScreen />
        </SplashContext.Provider>,
      );
    });
    expect(onNavReady).toHaveBeenCalledTimes(1);
  });
});
```

`__tests__/networkState.test.ts`:

```ts
import { getOnlineState } from '../src/helpers/networkState';

describe('getOnlineState', () => {
  it.each([
    ['unknown type is not known yet', { type: 'unknown', isConnected: false, isInternetReachable: false }, null],
    ['null isConnected is not known yet', { type: 'wifi', isConnected: null, isInternetReachable: null }, null],
    ['no network is offline', { type: 'none', isConnected: false, isInternetReachable: false }, false],
    [
      'connected with reachability pending is online',
      { type: 'wifi', isConnected: true, isInternetReachable: null },
      true,
    ],
    ['connected but unreachable is offline', { type: 'wifi', isConnected: true, isInternetReachable: false }, false],
    ['connected and reachable is online', { type: 'cellular', isConnected: true, isInternetReachable: true }, true],
  ])('%s', (_name, state, expected) => {
    expect(getOnlineState(state)).toBe(expected);
  });
});
```

`__tests__/useAppLifecycle.test.tsx`:

```tsx
import React from 'react';
import renderer, { act } from 'react-test-renderer';

import useAppLifecycle from '../src/hooks/useAppLifecycle';

type Listener = (state: object) => void;
const mockListeners: Listener[] = [];
const mockRefetchAllData = jest.fn();

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    addEventListener: (listener: Listener) => {
      mockListeners.push(listener);
      return () => {};
    },
  },
}));
jest.mock('react-native-device-info', () => ({ getFontScale: () => Promise.resolve(1) }));
jest.mock('../src/store', () => ({
  useAuthStore: { getState: () => ({ tokens: null, isAuthenticated: false, refresh: jest.fn() }) },
  useEventStore: { getState: () => ({ isRefetching: false, refetchAllData: mockRefetchAllData }) },
  useUserStore: () => ({ setFontScale: () => {} }),
}));
jest.mock('../src/api/tokenRefreshManager', () => ({
  setRefreshing: () => {},
  setRefreshPromise: () => {},
  isCurrentlyRefreshing: () => false,
}));
jest.mock('../src/helpers/appHelpers', () => ({
  isTokenExpired: () => false,
  shouldRefreshData: () => false,
  markDataRefreshed: () => {},
}));
jest.mock('../src/helpers/breadcrumbs', () => ({ logLifecycleEvent: () => {} }));

const wifi = (isInternetReachable: boolean | null) => ({ type: 'wifi', isConnected: true, isInternetReachable });
const offline = { type: 'none', isConnected: false, isInternetReachable: false };
const unknown = { type: 'unknown', isConnected: false, isInternetReachable: false };

const Host = () => {
  useAppLifecycle();
  return null;
};

const launchWith = async (states: object[]) => {
  await act(async () => {
    renderer.create(<Host />);
  });
  await act(async () => {
    states.forEach((state) => mockListeners.forEach((listener) => listener(state)));
  });
};

describe('useAppLifecycle network listener', () => {
  beforeEach(() => {
    mockListeners.length = 0;
    mockRefetchAllData.mockClear();
  });

  it('does not refetch on an online launch', async () => {
    await launchWith([wifi(null), wifi(null), wifi(true)]);
    expect(mockRefetchAllData).not.toHaveBeenCalled();
  });

  it('does not treat an unknown launch state as offline', async () => {
    await launchWith([unknown, wifi(null), wifi(true)]);
    expect(mockRefetchAllData).not.toHaveBeenCalled();
  });

  it('refetches once when an offline launch comes back online', async () => {
    await launchWith([offline, offline, wifi(null), wifi(true)]);
    expect(mockRefetchAllData).toHaveBeenCalledTimes(1);
  });
});
```
