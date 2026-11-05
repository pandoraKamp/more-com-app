# Root reset remounts tabs
> A key-less CommonActions.reset to App remounts MainNavigator and every tab; fixed for LinkOrder and reservation leave, still in SmartCheckoutScreen and EventDetailsScreen.

## Key-less CommonActions.reset to Home (LinkOrderScreen Done/Not mine, ReservationEventDetails) remounts MainNavigator, every tab stack and HomeScreen
<!-- meta: status=current confidence=verified scope=navigation last-verified=2026-11-05 -->
A `CommonActions.reset` to `App` whose routes carry no `key` bubbles to the root stack in `src/navigation/RootNavigation.tsx`. React Navigation 6 rehydrates key-less routes with fresh keys (`node_modules/@react-navigation/routers/src/StackRouter.tsx:144`). The `App` route gets a new key, so `MainNavigator` and its whole subtree unmount and mount again: the tab navigator, every tab stack's history, and `HomeScreen`'s feed.

The remount re-runs mount work:
- `useRemoteConfig()` calls `fetchAndActivate` again (`src/hooks/useRemoteConfig.ts:26-38`).
- `HomeScreen` re-fetches favourites (`src/screens/Home/HomeScreen.tsx:128-132`).

Measured on the Samsung A16: one LinkOrder Home tap at HEAD `0acd0ee9` logged 36 JS lines, 2 `fetchAndActivate` and 7 `banner_view` (`docs/plans/NOTES-link-order-lag.md`).

Fixed for LinkOrder (Done, Not mine, error Home) and `ReservationEventDetails` leave by `useLeaveToHomeTab` (→ knowledge:patterns/leave-to-home-tab.md). These callers still dispatch a key-less root reset to `App` and remount everything:
- `src/screens/SmartCheckout/SmartCheckoutScreen.tsx:45`;
- `src/screens/Home/EventDetailsScreen.tsx:519`, `:771` and `:1312`.

Each sets the tab `index: 3` (Orders), so moving them over needs an Orders variant of the builder.
