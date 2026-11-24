# Search tab reset stale history
> The Search tab press reset keeps the previous tab history, so Back from the Search root is not handled by the tab navigator.

## Search tab press reset keeps the old tab history, so Back from Search is unhandled
<!-- meta: status=current confidence=inferred scope=navigation last-verified=2026-11-24 -->
The Search `tabPress` (`src/navigation/MainNavigator.tsx:304-322`) dispatches `navigation.reset({ ...state, index: searchTabIndex, routes })`. The spread keeps `stale: false`, so `BaseRouter` takes the state as is (`node_modules/@react-navigation/routers/src/BaseRouter.tsx:50-66`), and the old `history` stays.

- **Probe (jest, real routers, minimal stack/tab navigator, scratch file not committed, 2026-11-24):** from Home, the same reset shape onto another tab leaves `history ["HomeStack"]`. `goBack()` then logs "The action 'GO_BACK' was not handled" and the tab stays put.
- **Why:** `TabRouter` handles `GO_BACK` only when `history` has more than one entry. The tab navigator has no `backBehavior` prop, so the default `firstRoute` applies. No app-wide `hardwareBackPress` handler exists in `src/` (`rg -n hardwareBackPress src`).
- **Expected on Android (not run on a device):** Home → tap Search → hardware Back on the Search root backgrounds the app instead of showing Home.
- **Fix shape:** navigate to the tab first, then reset with the spread state, as `useLeaveToHomeTab` does (`src/hooks/useLeaveToHomeTab.ts:14-17`). Found while planning the Orders-tab replay fix (→ knowledge:concerns/orders-tab-reset-replays-share-link.md); not part of it.
