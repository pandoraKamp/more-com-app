# Tab press resets confound probes
> Profile, Orders and Search tabPress listeners reset their stacks; probe history through Favourites or JS logs.

## A tab-history device probe through the Profile tab can never pass, because its tabPress resets the stack
<!-- meta: status=current confidence=verified scope=testing last-verified=2026-11-24 -->
`PLAN-link-order-lag`'s O2 probe was "open Profile → My profile, leave via the link screen, tap the Profile tab, check My profile is still there". It can never pass. The Profile tab's own `tabPress` listener resets ProfileStack to its root whenever the stack holds more than one screen (`src/navigation/MainNavigator.tsx:379-396`). Orders does the same (`:338-366`) and Search always resets (`:303-325`). So the BEFORE "lost" result was confounded, and the AFTER run showed the same root.

How to avoid: to test that a tab's history survives, use the Favourites tab, whose `tabPress` only emits an event (`:293-298`), or Home with one screen. Or use a non-tap signal: the `ReactNativeJS` logcat lines after the action. A `MainNavigator` remount logs `fetchAndActivate` and a `HomeScreen` remount logs `banner_view`.


## Scripted tab-bar taps in a debug build hit LogBox toasts and never switch tabs
<!-- meta: status=current confidence=verified scope=testing last-verified=2026-11-24 -->
During the `PLAN-orders-tab-reset-replay` device check (Galaxy A16, debug build with Metro, 2026-11-24), two scripted Orders-tab taps (`adb shell input tap 756 2140`, then `756 2160`) never switched tabs. Every launch shows two LogBox toasts ("Open debugger to view warnings." and a `NativeHttpClient error: Response too large (13MB)`) at y 1850-2134, over the tab bar (y 2051-2175). They swallow taps there. The run's positive control (`Orders/v2/page` in logcat) failed both times, and a hardware Back then left the app from Home. Neither run counted.

How to avoid: before any scripted tap near the bottom edge in a debug build, dismiss every toast whose `content-desc` starts with `"!, "` (its close button is at x≈990, at the toast's vertical centre), and re-dump to confirm none is left. Then tap the tab at y≈2113. Two more traps from the same session: `uiautomator dump` fails with "could not get idle state" on the animated `ShareInviteScreen` and leaves the previous `/sdcard/ui.xml` in place, so a stale dump can match. Use a fixed wait plus a screenshot on that screen. Also, Windows `rg` cannot open Git Bash `/c/...` paths; pass `cygpath -w` paths.
