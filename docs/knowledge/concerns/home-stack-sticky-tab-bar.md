# Home stack sticky tab bar
> `OrderDetailsScreen` is also registered in HomeStack (`src/navigation/HomeStack.tsx:68`), and its unmount cleanup sets a

## A left OrderDetailsScreen in HomeStack can leave the tab bar visible over ShareInviteScreen
<!-- meta: status=current confidence=inferred scope=navigation last-verified=2026-11-23 -->
`OrderDetailsScreen` is also registered in HomeStack (`src/navigation/HomeStack.tsx:69`), and its unmount cleanup sets a visible `tabBarStyle` on its parent tab route (`src/screens/OrderDetails/OrderDetailsScreen.tsx:260-277`), which then overrides `tabBarVisibility`'s route-name rule (`src/navigation/MainNavigator.tsx:199-216`) for the life of that tab route (→ knowledge:concerns/orders-stack-tab-bar-and-auth-reset.md). So once an OrderDetailsScreen has been opened and left inside HomeStack, every later non-root HomeStack screen, `ShareInviteScreen` included, can show the tab bar. Not run on a device; how often OrderDetailsScreen lands in HomeStack rather than OrdersStack is unmeasured. Probe: open an order from the Home tab, go back, then open `morecom://share/<token>`.
