# Signed in cold start drops deep links
> Observed on a Samsung SM-A165F (Android 16), debug build served by Metro, 2026-11-02. With a signed-in user (persisted t

## Signed-in cold start drops deep links on Android: link-order and venue links land on Home
<!-- meta: status=current confidence=verified scope=navigation last-verified=2026-11-02 -->
Observed on a Samsung SM-A165F (Android 16), debug build served by Metro, 2026-11-02. With a signed-in user, `am force-stop` then `am start -a VIEW -d <link>` lands on Home and never mounts the link's screen. Reproduced with `morecom://link-order/{guid}` and the pre-existing `morecom://venues/gagarin-205`, so every deep link is affected. A guest cold start won the race once (14:03 the same day), and warm opens always work.
Root cause, verified with temporary timing logs in `src/navigation/linking.js` (since reverted). On a signed-in cold start, `Linking.getInitialURL()` resolved **284 ms** after the container mounted.
1. React Navigation 6.1.18's default `getInitialURL` races that call against a 150 ms timer (`node_modules/@react-navigation/native/src/useLinking.native.tsx:29-35`). The app's `linking` object does not override `getInitialURL`, so the timer won and the container started with no initial state: `getStateFromPath` was never called.
2. The app's custom `linking.subscribe` re-sends `Linking.getInitialURL()` to the listener (`src/navigation/linking.js:733-737`), but `subscribe` runs while `NavigationContainer` is still rendering its fallback. When the URL arrived, `navigationRef.isReady()` was `false`, so React Navigation's listener found no navigator (`useLinking.native.tsx:172-174`) and dropped the link with no warning.
The signed-in startup does more native work up front, which pushes `getInitialURL` past 150 ms more often. That is an inference; the 284 ms is measured.
Fix direction: give `linking` its own `getInitialURL` that awaits `Linking.getInitialURL()` with no timeout, and drop the initial-URL re-send from `subscribe`. The re-send also re-applies the launch URL on any container remount, because `getInitialURL()` keeps returning the launch intent for the process lifetime.
