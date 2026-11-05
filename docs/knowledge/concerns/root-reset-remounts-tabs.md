# Root reset remounts tabs
> `RESET_TO_HOME` (`src/screens/LinkOrder/LinkOrderScreen.tsx:20-31`), dispatched by Done, Not mine and the error state's 

## Key-less CommonActions.reset to Home (LinkOrderScreen Done/Not mine, ReservationEventDetails) remounts MainNavigator, every tab stack and HomeScreen
<!-- meta: status=current confidence=verified scope=navigation last-verified=2026-11-05 -->
`RESET_TO_HOME` (`src/screens/LinkOrder/LinkOrderScreen.tsx:20-31`), dispatched by Done, Not mine and the error state's Home button, is a `CommonActions.reset` whose routes carry no `key`. The action bubbles to the root stack in `src/navigation/RootNavigation.tsx`. React Navigation 6 rehydrates key-less routes with fresh keys (`node_modules/@react-navigation/routers/src/StackRouter.tsx:144`, `key: route.key || \`${route.name}-${nanoid()}\``), so the `App` route gets a new key.

As a result, `MainNavigator` and its whole subtree unmount and mount again in the same commit as the tap:
- the tab navigator;
- every tab stack's state, so the user's place in Search, Favourites, Orders and Profile is lost;
- `HomeScreen`, which renders its whole feed from scratch.

The remount re-runs mount work:
- `MainNavigator`'s `useRemoteConfig()` calls `setDefaults`, `setConfigSettings` and `fetchAndActivate` again (`src/hooks/useRemoteConfig.ts:26-38`). The minimum fetch interval is 0 in `__DEV__`, so debug builds hit the network every time, and `MainNavigator` re-renders when the fetch settles.
- `HomeScreen` fetches favourites on mount when signed in (`src/screens/Home/HomeScreen.tsx:128-132`).

`ReservationEventDetails.tsx` `onLeaveReservation` has the same shape.

`MainNavigator.tsx`'s own auth effect shows a key-preserving alternative: it builds the reset from `navigationRef.getState()`, so existing keys survive and only the replaced stack rebuilds. Navigating to the Home tab and then resetting only the stack that held the closed screen avoids the remount entirely.
