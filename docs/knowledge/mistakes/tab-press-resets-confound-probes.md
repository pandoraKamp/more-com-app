# Tab press resets confound probes
> Profile, Orders and Search tabPress listeners reset their stacks; probe history through Favourites or JS logs.

## A tab-history device probe through the Profile tab can never pass, because its tabPress resets the stack
<!-- meta: status=current confidence=verified scope=testing last-verified=2026-11-05 -->
`PLAN-link-order-lag`'s O2 probe was "open Profile → My profile, leave via the link screen, tap the Profile tab, check My profile is still there". It can never pass. The Profile tab's own `tabPress` listener resets ProfileStack to its root whenever the stack holds more than one screen (`src/navigation/MainNavigator.tsx:397-414`). Orders does the same (`:337-384`) and Search always resets (`:302-324`). So the BEFORE "lost" result was confounded, and the AFTER run showed the same root.

How to avoid: to test that a tab's history survives, use the Favourites tab, whose `tabPress` only emits an event (`:292-297`), or Home with one screen. Or use a non-tap signal: the `ReactNativeJS` logcat lines after the action. A `MainNavigator` remount logs `fetchAndActivate` and a `HomeScreen` remount logs `banner_view`.
