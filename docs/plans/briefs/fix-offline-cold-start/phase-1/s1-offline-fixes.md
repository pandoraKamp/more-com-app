# Brief: S1 offline fixes — PLAN-fix-offline-cold-start

Plan `docs/plans/PLAN-fix-offline-cold-start.md`, row "Subagent 1 — offline fixes", agent `software-engineer`.

## Why
Offline cold starts never show `NoInternetScreen` (plan `## Problem`, rows 1–3):
1. netinfo 9.5.0 spreads its native module (`node_modules/@react-native-community/netinfo/src/internal/nativeInterface.ts:31-32`).
   Under the New Architecture the module is an empty object whose prototype holds the methods
   (`node_modules/react-native/ReactCommon/react/nativemodule/core/ReactCommon/TurboModuleBinding.cpp:178-193`),
   so `getCurrentState` is dropped. Upstream fixed it in 11.3.1 with `Object.assign`.
2. The splash overlay fades only after `onNavReady` (`InitializationWrapper.tsx:100-111`), and only
   `RootNavigator` calls that (`src/navigation/RootNavigation.tsx:77-86`). When `App.tsx:65` renders
   `NoInternetScreen`, nothing calls it.
3. Fixing 1 makes launch callbacks arrive. `useAppLifecycle.ts:58-66` skips only the first, so it would refetch
   all Home data on every online launch. Android reports `type: 'unknown'` as `isConnected: false` until its
   first update (`ConnectivityReceiver.java:45,89-91,156-159`).

## Files Owned
- `node_modules/@react-native-community/netinfo/src/internal/nativeInterface.ts`
- `node_modules/@react-native-community/netinfo/lib/commonjs/internal/nativeInterface.js`
- `node_modules/@react-native-community/netinfo/lib/module/internal/nativeInterface.js`
- `patches/@react-native-community+netinfo+9.5.0.patch`
- `src/helpers/networkState.ts`
- `src/screens/NoInternetScreen.tsx`
- `src/hooks/useNetworkMonitor.ts`
- `src/hooks/useAppLifecycle.ts`
- `App.tsx`

## Files Read-Only
- `InitializationWrapper.tsx`: `SplashContext` and `onNavReady`. `startFade` returns early once `hasFadedRef` is
  set (`:85-86`), so a second `onNavReady` call is harmless.
- `src/navigation/RootNavigation.tsx`: the existing caller (`import { SplashContext } from
  '../../InitializationWrapper'` at `:6`, `useContext(SplashContext)` at `:23`).
- `__tests__/netinfoNativeInterface.test.ts`, `__tests__/NoInternetScreen.test.tsx`,
  `__tests__/networkState.test.ts`, `__tests__/useAppLifecycle.test.tsx`: the contract tests the main agent
  wrote and ran red before spawning you.
- `docs/plans/NOTES-fix-offline-cold-start.md`: probes, the upstream text, the baselines.

Do not edit: the four test files, `InitializationWrapper.tsx`, `src/navigation/RootNavigation.tsx`,
`package.json`, `yarn.lock`, other files in `patches/`, other files in the netinfo package.

## What exists today
- `src/internal/nativeInterface.ts` (43 lines) declares `let nativeEventEmitter` and then
  `export default { ...RNCNetInfo, get eventEmitter(): NativeEventEmitter { ... } };`.
- `lib/commonjs/internal/nativeInterface.js:41` opens `var _default = { ..._nativeModule.default,`. The object
  closes with `};` on the line before `exports.default = _default;`.
- `lib/module/internal/nativeInterface.js:30` opens `export default { ...RNCNetInfo,`. It closes with `};` before
  the `//# sourceMappingURL` comment.
- Upstream 11.4.1 form to copy:
  `const nativeInterface = Object.assign(RNCNetInfo, { get eventEmitter(): NativeEventEmitter { /* unchanged */ } });`
  then `export default nativeInterface;`.
- `netinfo/android/build/` exists on this machine (Gradle output). patch-package excludes only `package.json` by
  default, so without `--include` it would diff that output too.
- `App.tsx:46-50`: `onlineManager.setEventListener` calls
  `setOnline(!!state.isConnected && state.isInternetReachable !== false)`.
- `src/hooks/useNetworkMonitor.ts:4-5` has a local `isOnline`. `fetch()` checks `isConnected !== null`, but the
  listener does not.
- `src/hooks/useAppLifecycle.ts:57-70`: the network effect, with `let isInitialMount = true` that skips the
  first callback.
- `core.autocrlf=true`: files are CRLF on disk. Always pass `--end-of-line auto` to prettier.

## Steps
1. **netinfo `src`.** In `src/internal/nativeInterface.ts`, replace the spread object with the upstream form.
   Keep the getter body and its two ignore comments.
2. **netinfo `lib/commonjs`.** In `lib/commonjs/internal/nativeInterface.js`, change
   `var _default = { ..._nativeModule.default,` to `var _default = Object.assign(_nativeModule.default, {`. Change
   its closing `};` to `});`.
3. **netinfo `lib/module`.** In `lib/module/internal/nativeInterface.js`, change `export default { ...RNCNetInfo,`
   to `export default Object.assign(RNCNetInfo, {`. Change its closing `};` to `});`.
4. **Generate the patch.**
   - Run `yarn --version`. patch-package runs yarn in a temp directory.
   - Run `npx patch-package @react-native-community/netinfo --include "internal/nativeInterface\.(ts|js)$"`.
   - Check: `rg -c "^diff --git" patches/@react-native-community+netinfo+9.5.0.patch` prints `3`.
5. **Create `src/helpers/networkState.ts`:**
   ```ts
   // Structural type, so this helper never imports netinfo at runtime; NetInfoState is assignable to it.
   type NetworkSnapshot = { type: string; isConnected: boolean | null; isInternetReachable: boolean | null };

   // null = the platform has not reported a network yet. Android answers type 'unknown' with
   // isConnected false until its first update, which must not count as offline.
   export const getOnlineState = ({ type, isConnected, isInternetReachable }: NetworkSnapshot): boolean | null => {
     if (type === 'unknown' || isConnected === null) {
       return null;
     }
     return isConnected && isInternetReachable !== false;
   };
   ```
6. **`NoInternetScreen.tsx`.**
   - Import `useContext` and `useEffect` from `react`, and add
     `import { SplashContext } from '../../InitializationWrapper';`.
   - After `useSafeAreaInsets()`, add `const { onNavReady } = useContext(SplashContext);` and
     `useEffect(() => { onNavReady(); }, [onNavReady]);`.
   - Put one comment line above them: the splash overlay fades only after the content under it reports
     ready, as `RootNavigator` does from `onReady`.
7. **Route the three listeners through the helper.** Each file imports `getOnlineState`: `App.tsx` from
   `./src/helpers/networkState`, both hooks from `../helpers/networkState`.
   - `App.tsx` `onlineManager` listener:
     `const online = getOnlineState(state); if (online !== null) { setOnline(online); }`.
   - `useNetworkMonitor.ts`: delete the local `isOnline`. In both the `fetch().then` and the listener, use
     `const online = getOnlineState(state); if (online !== null) { setIsConnected(online); }`. Keep the
     comment about iOS offline startup.
   - `useAppLifecycle.ts` network effect: replace `isInitialMount` with `let wasOnline: boolean | null = null;`.
     In the listener:
     - `const online = getOnlineState(state); if (online === null) { return; }`
     - `const reconnected = wasOnline === false && online; wasOnline = online;`
     - then, only `if (reconnected)`, the existing `attemptTokenRefresh` / `attemptDataRefetch` calls with their
       current reason strings.
     - Update the effect's comment to say "offline → online only".
8. **Format.** Run `npx prettier --write --end-of-line auto src/helpers/networkState.ts
   src/screens/NoInternetScreen.tsx src/hooks/useAppLifecycle.ts src/hooks/useNetworkMonitor.ts App.tsx`.

## Tests (binding names)
The main agent wrote all four files. Never rename or edit them.
- `__tests__/netinfoNativeInterface.test.ts`
  - "keeps getCurrentState from an own-property native module": the control.
  - "keeps getCurrentState from a bridgeless-shaped native module". Mutation: revert step 2 and it fails with
    `Expected: "function"` / `Received: "undefined"`.
- `__tests__/NoInternetScreen.test.tsx`
  - "reports ready so the splash overlay can fade". Mutation: delete the step-6 effect and it gets 0 calls
    instead of 1.
- `__tests__/networkState.test.ts`
  - the six `getOnlineState` cases. Mutation: drop the `type === 'unknown'` check, and the unknown case
    returns `false` instead of `null`.
- `__tests__/useAppLifecycle.test.tsx`
  - "does not refetch on an online launch". Mutation: restore `isInitialMount`, and it gets 1 call
    instead of 0.
  - "does not treat an unknown launch state as offline". Mutation: drop the `null` early return, and it gets 1
    call instead of 0.
  - "refetches once when an offline launch comes back online": the guard, green before and after.

Jest loads netinfo's `lib/commonjs`; Metro bundles `src/`. The `src/` edit is graded by the gate's `rg` lines
and the main agent's device run.

## Done when
Running `npx jest --ci __tests__/netinfoNativeInterface.test.ts __tests__/NoInternetScreen.test.tsx
__tests__/networkState.test.ts __tests__/useAppLifecycle.test.tsx` exits 0 with "Tests: 12 passed, 12 total".

## Constraints and traps
- Never run `yarn install`, `yarn add` or `npm install`, and never edit `package.json` or `yarn.lock`.
  `npx patch-package <pkg>` fetching 9.5.0 to diff against is expected.
- If the patch lists anything other than the three files, stop and report. Never hand-delete hunks.
- Call `onNavReady` from an effect, never during render. The test cannot tell the two apart; this rule is
  the only guard.
- Do not fix the pre-existing problems in touched files:
  - the eslint `exhaustive-deps` error on `useAppLifecycle.ts`'s mount effect;
  - the inline-style warning in `App.tsx`;
  - the tsc `TS2307 '@api/…'` errors.
  The gate expects exactly 2 eslint problems across `App.tsx` and `useAppLifecycle.ts`, and filters those tsc
  lines.
- Keep LF line endings in the three netinfo files.
- The gate runs these lines verbatim:
  - `rg -q "Object\.assign\(RNCNetInfo" node_modules/@react-native-community/netinfo/src/internal/nativeInterface.ts`
  - `rc=0; rg -q "\.\.\.RNCNetInfo" node_modules/@react-native-community/netinfo/src/internal/nativeInterface.ts || rc=$?; test "$rc" -eq 1`
  - `rg -q "onNavReady\(\)" src/screens/NoInternetScreen.tsx`
  - `rg -q "getOnlineState\(state\)" App.tsx`, and the same in `src/hooks/useNetworkMonitor.ts` and
    `src/hooks/useAppLifecycle.ts`
  - `rc=0; rg -q "isInitialMount" src/hooks/useAppLifecycle.ts || rc=$?; test "$rc" -eq 1`
- Knowledge pages: → knowledge:concerns/netinfo-bridgeless-no-initial-state.md and
  → knowledge:concerns/offline-cold-start-splash-never-fades.md.

## Report
- Files changed.
- The Done-when summary lines, verbatim.
- A `Red proof` line for each mutation above: the red line, then the green line after the revert.
- The `rg -c "^diff --git"` output.
- Assumptions, mistakes and how you corrected them, and anything unresolved.
