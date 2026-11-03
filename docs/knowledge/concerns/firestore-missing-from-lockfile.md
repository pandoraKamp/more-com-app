# Firestore missing from lockfile
> Fixed in 5a2fb23e: yarn.lock now includes @react-native-firebase/firestore, so frozen installs succeed.

## @react-native-firebase/firestore is in package.json but was never added to yarn.lock, so frozen installs fail and stale checkouts cannot bundle
<!-- meta: status=superseded confidence=verified scope=deps last-verified=2026-11-03 -->
Fixed in `5a2fb23e` (2026-11-03): `yarn.lock` now carries `@react-native-firebase/firestore@23.8.8` and `yarn install --frozen-lockfile` succeeds on `release/1.5`.

Original finding, kept for history. Commit `c7387120` ("configured firestore & added it in reviews flow") added `@react-native-firebase/firestore` 23.8.8 to `package.json` but never added it to `yarn.lock`. `yarn install --frozen-lockfile` therefore refuses with "Your lockfile needs to be updated", and a checkout installed before that commit has no `node_modules/@react-native-firebase/firestore`. Metro then fails the whole bundle with "Unable to resolve module @react-native-firebase/firestore" from `src/screens/OrderDetails/AppFeedbackSheet.tsx`, and a debug APK built from that checkout lacks Firestore's native module (autolinking only links installed packages). Recovery: plain `yarn install`, then rebuild the APK. On 2026-11-02 that rewrote `yarn.lock` by +426/−311 lines, so other package.json/lockfile drift existed too. Until a reviewed lockfile is committed, CI or fresh clones using `--frozen-lockfile` fail.
