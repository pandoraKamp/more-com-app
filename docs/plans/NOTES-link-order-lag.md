# Notes: PLAN-link-order-lag device runs

Device: Samsung SM-A165F (`RFGL517Q14Y`), Android 16 / API 36. Debug build from `2be5e008` via
`gradlew.bat app:installDebug -x lint`, JS served by Metro. One native build serves both runs.

## BEFORE (HEAD 0acd0ee9, 2026-11-05)

Steps 1a-d of the plan's Foundation. The two dev LogBox toasts (`[OrderDetails API] Error fetching order det…`,
`Open debugger to view warnings.`) cover the Home button on the error state; they were dismissed before every
measurement and tap.

| Check | Result |
| --- | --- |
| 1a — `morecom://link-order/00000000-…` | Error state shown over the animated gradient |
| 1b — 10 s idle on the error state, sample 1 | `Total frames rendered: 490`, `Janky frames: 115 (23.47%)`, `Number Slow UI thread: 115`, 50th/90th/99th percentile 81/89/93 ms |
| 1b — sample 2 | `Total frames rendered: 498`, `Janky frames: 110 (22.09%)`, `Number Slow UI thread: 110`, 50th/90th 81/89 ms |
| 1c — Profile → Account details, re-open link, Home, Profile tab | Profile tab shows its root list: Account details was **lost** |
| 1d — `Choreographer.*Skipped` after the Home tap | 0 lines (this device logs none in 5 s of capture) |
| 1d — extra remount signal in the same capture | 4 `new BLASTBufferQueue … SurfaceView[…MainActivity]` lines on the Home tap; 3907 logcat lines in 5 s |

### The BEFORE O2 probe was confounded
The Profile tab's own `tabPress` listener resets ProfileStack to its root whenever it holds more than one screen
(`src/navigation/MainNavigator.tsx:397-414`; Orders does the same at `:337-384`). Tapping the Profile tab therefore
always shows the root, before and after the fix, so the 1c "lost" result does not prove the remount. AFTER uses the
Favourites tab, whose listener does not reset (`:292-297`), plus the JS-log signal below. The JS-log BEFORE numbers come
from the same 1d capture.

| Signal in the 5 s after the Home tap (1d capture) | BEFORE |
| --- | --- |
| `ReactNativeJS` lines | 36 |
| `fetchAndActivate` (remote config re-run by a new `MainNavigator`) | 2 |
| `banner_view` events (a new `HomeScreen`) | 7 |

## AFTER (uncommitted tree on 0acd0ee9, 2026-11-05, Metro reload, same native build)

| Check | Result |
| --- | --- |
| Error state, 10 s idle, sample 1 | `Total frames rendered: 0`, `Janky frames: 0 (0.00%)`, `Number Slow UI thread: 0` |
| Error state, sample 2 | `Total frames rendered: 0`, `Janky frames: 0 (0.00%)` |
| Confirm state (`2c5cab7d-…`), 10 s idle | `Total frames rendered: 0`, `Janky frames: 0 (0.00%)` |
| Home tap from the error state: `ReactNativeJS` lines | 1 (`[NAVIGATION] Viewed screen: Home`); no `fetchAndActivate`, no `banner_view` |
| Done tap from the success state: `ReactNativeJS` lines | 1 (`Viewed screen: Home`); the Home carousel keeps its position |
| O2: Favourites → event page, open link, Home, Favourites tab | The event page is **still shown** |
| `Choreographer.*Skipped` | 0 (as BEFORE; this device logs none) |
| `new BLASTBufferQueue … SurfaceView` on the Home tap | 4 (BEFORE 4): not a remount signal, dropped |
| Screens | Error, confirm, success and Home-after-Done captured; static gradient on all three link-order states, placeholder thumbnail (backend `imageUrl` not shipped yet) |

### Defect found and fixed during the AFTER run
The first AFTER run showed a loader overlay over Home and a second `[OrderDetails API]` error after the Home tap. The
builder set the origin stack's `state: undefined`. A stack first mounted by the deep link keeps `params.screen`
(`LinkOrderScreen`) as its router's `initialRouteName` (`node_modules/@react-navigation/core/src/useNavigationBuilder.tsx:279-288`,
`:410-421`), so it mounted the closed screen again. The fix restarts that stack at its first declared screen
(`routeNames[0]`); contract test 2 was changed to match, red before the fix and green after.

## Review outcome and sign-off (2026-11-05)
- F1 (the defect above): fixed, and confirmed by the reviewer.
- F4 (the closed tab's deep-link `params.state` would override the given stack state): fixed by dropping that tab's
  `params`. Tests 2 and 3 now assert it; both were red before the fix. Device smoke after the fix: link → Home logs 1 JS
  line, and the Search tab opens on its root.
- F2 (screens dropped by the reset get no `beforeRemove`): deferred by the user
  (→ knowledge:concerns/leave-to-home-skips-before-remove.md).
- F3 (`ReservationEventDetails` is 96 lines, pre-existing): ignored by the user.
- Phase 2 step 4 (leave reservation → event page in the Home tab, Search history kept): confirmed by the user on the device.
- Static gradient against Figma: approved by the user.
