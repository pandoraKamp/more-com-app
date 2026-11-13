# App auth prefetch offline deadlock
> The offline deadlock is patched in `patches/react-native-app-auth+8.1.0.patch`. A slow network can still hold the thread, and that remainder is open.

## Offline cold start on Android deadlocks the native-modules thread in react-native-app-auth prefetchConfiguration, so RNBootSplash.hide never runs
<!-- meta: status=current confidence=verified scope=app-auth-prefetch-offline-deadlock last-verified=2026-11-13 -->
The offline deadlock is patched in `patches/react-native-app-auth+8.1.0.patch`. A slow network can still hold the thread, and that remainder is open (below).

`src/api/auth.ts:18-20` calls `prefetchConfiguration(config)` at module load on Android. In react-native-app-auth 8.1.0, and still in 9.0.0, `RNAppAuthModule.prefetchConfiguration` blocks on `fetchConfigurationLatch.await()` (`RNAppAuthModule.java:149` before the patch) on the React Native native-modules thread (`mqt_v_native`). Its two error branches rejected the promise without `countDown()`: the `onFetchConfigurationCompleted` error and the `serviceConfiguration` catch. Offline, the discovery fetch fails, so the thread was parked for the life of the process. Every later async native-module call queued behind it. `RNBootSplash.hide()` never ran, and its white dialog (`BootSplashNoAnimation`, `#ffffff`) stayed over `MainActivity`. The JS thread and netinfo events were unaffected.

- **How it was diagnosed (Samsung SM-A165F, debug build, 2026-11-13).** Run `adb forward tcp:8700 jdwp:<pid>`, then `jdb -connect com.sun.jdi.SocketAttach:hostname=localhost,port=8700` and `where all`. On Windows, `jdb -attach` defaults to shared memory and fails. The dump showed `mqt_v_native` parked in `CountDownLatch.await` inside `prefetchConfiguration`. `dumpsys window windows` showed two `com.more.morecom/` windows, with the BootSplash dialog on top.
- **The patch.** It adds `fetchConfigurationLatch.countDown();` after `promise.reject(...)` in both error branches. The trailing `promise.resolve(isPrefetched)` is then a no-op, because RN's `PromiseImpl.reject` clears `resolve` (`node_modules/react-native/ReactAndroid/src/main/java/com/facebook/react/bridge/PromiseImpl.kt:205-206`). `authorize` re-fetches discovery when nothing is cached, so sign-in after reconnecting still works.
- **Verified after the patch (same device, 2026-11-13).** An offline cold start shows `NoInternetScreen` with one app window. Reconnecting shows Home.
- **Open remainder.** On a connected but slow or captive network, the discovery fetch still holds `mqt_v_native` until it succeeds or AppAuth's connection timeout fires, so the splash waits that long. A `connectionTimeoutSeconds` in `src/api/auth.ts`, or moving the prefetch off startup, would bound it.
- **Unhandled rejection.** The library's JS wrapper discards the native promise (`node_modules/react-native-app-auth/index.js:127`), so the offline rejection is an unhandled-promise warning in dev, and a `.catch` in `auth.ts` cannot catch it.
- **Upgrades.** Re-check both error branches before deleting the patch.


## app-auth prefetchConfiguration still never releases its latch when the issuer configuration is already cached
<!-- meta: status=current confidence=verified scope=app-auth-prefetch-offline-deadlock last-verified=2026-11-13 -->
`prefetchConfiguration` in react-native-app-auth 8.1.0 has a third path that never releases `fetchConfigurationLatch`, and `patches/react-native-app-auth+8.1.0.patch` does not cover it.
- **The condition.** The method's `if (!isPrefetched)` block (`node_modules/react-native-app-auth/android/src/main/java/com/rnappauth/RNAppAuthModule.java:115-148`) branches on `serviceConfiguration != null && !hasServiceConfiguration(issuer)`, then on `else if (!hasServiceConfiguration(issuer))`. When `isPrefetched` is false, `serviceConfiguration` is null and `hasServiceConfiguration(issuer)` is already true, neither branch runs, nothing calls `countDown()`, and `await()` blocks the native-modules thread forever.
- **Why it can't happen today.** `src/api/auth.ts:18-20` calls the prefetch once, at module load, before any `authorize`, `register` or `refresh` could cache a configuration.
- **When it would hang.** If a second `prefetchConfiguration` call is ever added after a sign-in, it would hang the same way the offline case did.
- **Where it came from.** It was found by the code review of `docs/plans/PLAN-fix-offline-cold-start.md` on 2026-11-13. It was read from source, not reproduced.

## No react-native-app-auth release fixes the prefetch latch; upstream PR #1140 is unmerged
<!-- meta: status=current confidence=verified scope=app-auth-prefetch-offline-deadlock last-verified=2026-11-13 -->
Upgrading react-native-app-auth does not remove the need for `patches/react-native-app-auth+8.1.0.patch`. No released version fixes the latch. This was checked on 2026-11-13.
- **The source is unchanged.** `RNAppAuthModule.java` in 8.5.1 (the newest 8.x, which `package.json`'s `^8.0.3` allows), in 9.0.0 (npm `latest`) and on upstream `main` has the same `prefetchConfiguration` as 8.1.0. Each has 3 `fetchConfigurationLatch.countDown();`, and neither error branch releases the latch.
- **Upstream status.** Issue FormidableLabs/react-native-app-auth#401, "App freezes when calling prefetchConfiguration with no internet connection", has been open since 2019-10-18. PR #1140 (opened 2026-09-04, unmerged) removes the latch, resolves or rejects from the discovery callback, and makes `index.js` return the native promise. That would also close the cached-issuer path and the slow-network remainder. PR #1128 had the same approach and was closed without merging.
- **When to drop the patch.** Drop it once a release contains #1140 or an equivalent fix. Before deleting it, re-check that release's `prefetchConfiguration` source.
