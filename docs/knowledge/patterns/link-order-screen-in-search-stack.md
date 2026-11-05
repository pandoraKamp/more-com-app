# Link order screen in search stack
> `LinkOrderScreen` (the vending-machine "claim this order" screen, `src/screens/LinkOrder/LinkOrderScreen.tsx`) is regist

## Vending-machine LinkOrderScreen lives in SearchStack, not OrdersStack, so a guest can sign in from its drawer without the screen being dropped
<!-- meta: status=current confidence=verified scope=navigation last-verified=2026-11-05 -->
`LinkOrderScreen` (the vending-machine "claim this order" screen, `src/screens/LinkOrder/LinkOrderScreen.tsx`) is registered in SearchStack (`src/navigation/SearchStack.tsx:125`), next to `ReservationScreen`. The link-order deep link routes App → SearchStack → `LinkOrderScreen` (`src/navigation/linkOrderDeepLink.ts`).

Rejected: OrdersStack. Its `AuthenticatedNavigator` remounts on login and would drop the screen mid-flow, and the point of this screen is that a guest signs in from its drawer and stays on it.

The tab bar is hidden for the route by `MainNavigator.tsx`'s default. The route has `gestureEnabled: false` and no header, so every state carries its own Home exit:
- Not mine and Done call `goHome = useLeaveToHomeTab(HOME_ROUTE_NAMES)`, a key-preserving reset that does not remount the tab tree (→ knowledge:patterns/leave-to-home-tab.md).
- The order-load error state lays a Home button over `ErrorScreen` (`LinkOrderError`), passing `background={<LinkOrderBackground />}` (the static Figma gradient) instead of the default Lottie.

Plans: `docs/plans/PLAN-vending-order-link.md`, `docs/plans/PLAN-link-order-lag.md`.
