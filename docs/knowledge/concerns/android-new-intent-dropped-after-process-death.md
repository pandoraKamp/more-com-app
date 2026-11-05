# Android new intent dropped after process death
> Fixed 2026-11-05: MainActivity keeps late links (setIntent) and drops used ones on restore; scans after the camera kills the app now open.

## Android drops a deep link that arrives while the app restarts after being killed, and getInitialURL replays the Activity original link instead
<!-- meta: status=superseded confidence=verified scope=navigation last-verified=2026-11-05 -->
**Fixed on 2026-11-05 in `android/app/src/main/java/com/more/morecom/MainActivity.kt`:**
- `onNewIntent` calls `setIntent(intent)`, so a link that arrives before React is ready is still returned by `Linking.getInitialURL()`.
- `onCreate` clears `intent.data` when `savedInstanceState != null`. A restore (after a kill, or after a font or language change, which `configChanges` does not cover) therefore no longer replays a link that was already used.

**The bug.** Opening the camera to scan a vending QR often made Android kill the backgrounded app (`am_proc_died … 700`, a cached process killed under memory pressure). `MainActivity` is `singleTask` (`android/app/src/main/AndroidManifest.xml:39`), so the scan recreated the existing Activity with its *original* launch intent and delivered the scan through `onNewIntent`. That call arrives before React is ready, and `ReactHostImpl.onNewIntent` drops it with only a soft exception, "Tried to access onNewIntent while context is not ready" (`node_modules/react-native/ReactAndroid/src/main/java/com/facebook/react/runtime/ReactHostImpl.kt:599-616`). `getInitialURL` then returned the original intent (`IntentModule.kt:48-60`). The user saw either Home with nothing opened, or an **old** link. In testing the old link was an all-zeros link-order, which the backend rejects with `400 {"message":"ContentId cannot be empty"}`. A link opened with `adb am start` becomes a task's original intent, so it can resurface in later tests in exactly this way.

Device results on the Samsung SM-A165F debug build. "Kill" is Home followed by `adb shell am kill com.more.morecom`, until the pid is gone.

| Case | Before | After |
| --- | --- | --- |
| A: scan while the app runs | opens the scanned order | same |
| B: task opened by an old link, kill, scan | opens the **old** order (all zeros, 400) | opens the scanned order |
| C: same task, kill, reopen from recents | replays the old order | Home, nothing replayed |
| D: task opened from the launcher, kill, scan | Home, scan lost | opens the scanned order |
| E: font scale 1.0→1.1 while running | screens restart and replay the old link | screens restart on Home |
| F: no running app, open a link | opens the link | same |

React Native still logs its soft exception in B and D; it is harmless now. iOS does not have this problem: a killed app relaunches fresh, and `RCTLinkingManager` reads the link from the launch options.
