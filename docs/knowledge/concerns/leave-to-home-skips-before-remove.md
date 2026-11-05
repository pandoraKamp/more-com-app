# Leave to Home skips beforeRemove
> Parent-level reset emits no beforeRemove; Home can show stale favourites after a link-order close.

## Screens dropped by useLeaveToHomeTab get no beforeRemove, so EventDetails favourites refresh is skipped (deferred)
<!-- meta: status=current confidence=inferred scope=navigation last-verified=2026-11-05 -->
`buildLeaveToHomeState` (`src/navigation/leaveToHomeState.ts`) removes screens through a parent-level reset. That never runs the removed screens' own navigator's `shouldPreventRemove` path (`node_modules/@react-navigation/core/src/useOnPreventRemove.tsx:22-70`), so they get no `beforeRemove`.

The case that matters: the user favourites an event in `EventDetailsScreen`'s WebView in the Home tab, then opens a link order (or leaves a reservation). EventDetails is dropped from HomeStack and its `beforeRemove` `fetchFavourites` (`src/screens/Home/EventDetailsScreen.tsx:219`) never runs. HomeScreen no longer remounts, and it re-fetches favourites only on an auth change (`src/screens/Home/HomeScreen.tsx:128-132`), so Home shows the old favourite state.

The old key-less root reset did not have this problem because it remounted everything. Found in the PLAN-link-order-lag review (F2) and deferred by the user on 2026-11-05. Not reproduced on the device. Fix if it shows up: refresh favourites on Home focus.
