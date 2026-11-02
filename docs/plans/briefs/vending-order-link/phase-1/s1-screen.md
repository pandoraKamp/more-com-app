# Brief: S1 — screen — PLAN-vending-order-link
Plan `docs/plans/PLAN-vending-order-link.md`, row "S1 — screen", agent `software-engineer`.

## Why
A vending-machine link opens a screen that shows an unpaid order and lets the signed-in user claim it. The screen
follows Figma "✅ Venting machine flow" (file `NygfMfTust1UWs30vX3qgU`, node `7708:23388`). There are three states:
- confirm: "Your tickets are almost here", the order tile, then Confirm and Not mine;
- guest drawer: "Add the order to your account" with a Sign in button;
- success: "You're almost done", the order tile, then Done.

No screen exists today. The foundation step has already added `LINK_ORDER_ROUTES`, `linkOrderToUser` and
`assets/images/payment_3d.png`.

## Files Owned
- `src/screens/LinkOrder/LinkOrderScreen.tsx`
- `src/screens/LinkOrder/LinkOrderContent.tsx`
- `src/screens/LinkOrder/LinkOrderTile.tsx`
- `src/screens/LinkOrder/LinkOrderLoginPrompt.tsx`
- `src/screens/LinkOrder/useLinkOrder.ts`
- `src/screens/LinkOrder/useLinkOrderLogin.ts`

## Files Read-Only
- src/constants/routes.ts — `LINK_ORDER_ROUTES`, `ROOT_ROUTES`, `TAB_ROUTES`, `HOME_ROUTES`.
- src/api/orderDetails.ts and src/api/index.ts — `getOrderDetails`, `getOrderTickets`, `linkOrderToUser` (all via `@api`).
- src/mappings/getOrderDetails.ts — `mapOrderDetails`, `mapOrderTickets`.
- src/types/orderDetails.ts — the `OrderDetails` and `OrderTicket` fields used below.
- src/screens/Orders/OrderDetails.tsx — reused as the tile's top half.
- src/screens/Orders/OrderHistoryCard.tsx, src/screens/Orders/OrderHeader.tsx — image, placeholder and count-icon pattern.
- src/screens/Reservation/ReservationScreen.tsx, src/screens/Reservation/ReservationLoginPrompt.tsx — the drawer and login pattern.
- src/screens/Reservation/ReservationEventDetails.tsx — the display-date logic and the reset-to-Home action.
- src/screens/LoginPromptScreen.tsx — Lottie gradient background and `LoaderOverlay`.
- src/components/errorHandling/ErrorScreen.tsx, src/constants/toast.ts, src/helpers/analyticsHelper.ts, src/helpers/breadcrumbs.ts.

Do not edit: src/navigation/SearchStack.tsx, src/navigation/linking.js, src/navigation/linkOrderDeepLink.ts (S2);
src/api/*, src/constants/routes.ts, __tests__/linking.test.js (main agent).

## What exists today
- Fetch-on-mount with `useMutation` and logging: `ReservationScreen.tsx` `reservationMutation` (`onError` →
  `logEvent(..., formatApiErrorParams(error, {...}))` + `logBreadcrumb`). Copy that. Do NOT copy its
  `// eslint-disable-next-line react-hooks/exhaustive-deps`: the gate runs eslint with `--max-warnings 0`.
- Login from a drawer: `ReservationScreen.tsx` `handlePressLogin`. It hides the drawer, sets `isLoggingIn`, awaits
  `login()` and shows the drawer again when the result is falsy. `login()` (`src/api/auth.ts`) returns `false` on
  cancel or error and never throws.
- Drawer component: `ReservationLoginPrompt.tsx` (`forwardRef<BottomSheetRef>`, `BottomSheet` with `title`,
  `titleAlign="center"`, `image`). Do NOT copy `gestureEnabled={false}`, `closable={false}` or
  `closeOnTouchBackdrop={false}`: this drawer must be dismissable.
- Tile top half: `src/screens/Orders/OrderDetails.tsx` props `imageComponent`, `horizontalSpacer`, `title`,
  `verticalSpacer`, `date`, `dateIcon`, `companyName`, `companyIcon`. Use the entertainment values from
  `OrderHistoryCard.tsx`'s `orderDetails[ORDER_TYPE.ENTERTAINMENT]`: `FastImage` 84×84 with radius 4 and
  `placeholder.png`, a semibold `body2` title with `numberOfLines={2}`, `calendar` and `location-marker` icons.
- Count icons: `OrderHeader.tsx` `Ticket` block. The count is `purple[500]` text, then `Spacer` 2, then
  `MoreIcons size={26 * fontScale}` in `purple[500]`. Use `multiple-tickets` when the count is above 1, otherwise
  `profile-ticket`. Products use `product1`, with `marginLeft: 8`.
- Display date: `ReservationEventDetails.tsx` `displayDate`. It uses `customDate` and `customTime` when present, else
  `dayjs(date).locale(language).format('D MMM YYYY, HH:mm')`.
- Reset to Home: `ReservationEventDetails.tsx` `onLeaveReservation` dispatches `CommonActions.reset` with root `App`.
  Use the same shape, with `ROOT_ROUTES.APP` → `TAB_ROUTES.HOME_STACK` → `[{ name: HOME_ROUTES.HOME }]`.
- Gradient background: `LoginPromptScreen.tsx` `LottieView` with `in_app_gradient.json` and
  `StyleSheet.absoluteFillObject`.
- Theme tokens matching Figma: `#703EFF` = `purple[500]`, `#D8DBE0` = `grey[600]`, `#0D0C1C` = `darkBlue[900]`. Font
  size 18 = `fontSize.body1` and 16 = `body2`. Families are `normal`, `semibold` and `extrabold`.
- react-query is v5: use `isPending`, `isIdle`, `isSuccess`, `isError`. `mutate` and `reset` are stable references.

## Steps
1. `useLinkOrder.ts`. Export the `LinkOrderSummary` type with fields `eventName`, `imageUrl`, `displayDate`,
   `venueName`, `ticketsCount`, `productsCount` and `amount`, and export `useLinkOrder()`.
   - A module-level `fetchSummary(contentId, language)` runs two calls with `Promise.all`:
     `getOrderDetails(contentId).then(mapOrderDetails)` and
     `getOrderTickets(contentId).then(mapOrderTickets).catch(() => [])`. A tickets failure only loses the image.
   - It maps `eventName`, `venueName`, `totalTickets` → `ticketsCount`, `totalProducts` → `productsCount`,
     `outstandingAmount` → `amount`, `tickets[0]?.imageUrl ?? ''` → `imageUrl`, and `displayDate` as above.
   - `orderMutation` has `mutationFn: (contentId: string) => fetchSummary(contentId, language)`. Its `onError` calls
     `logEvent('link_order_details_failed', …)` and `logBreadcrumb('LinkOrderScreen: order fetch failed', …)`.
   - `linkMutation` has `mutationFn: (contentId: string) => linkOrderToUser(contentId)`. Its `onError` calls
     `logEvent('link_order_failed', …)` and `Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR])`.
   - Return `summary` (`orderMutation.data`) and `isLoadingOrder` (`isIdle || isPending`). Return `isOrderError` and
     `hasOrderSettled` (`isSuccess || isError`). Return `fetchOrder` (`orderMutation.mutate`), `linkOrder`
     (`linkMutation.mutate`), `resetLink` (`linkMutation.reset`), `isLinking` and `isLinked`.
2. `useLinkOrderLogin.ts`, `useLinkOrderLogin(hasOrderSettled: boolean)`:
   - Hold `loginRef = useRef<BottomSheetRef>(null)`, plus `isAuthenticated` and `login` read through per-field
     `useAuthStore` selectors, plus `isLoggingIn` state.
   - One effect on `[isAuthenticated, hasOrderSettled]`: when authenticated, `hide()`; otherwise, when
     `hasOrderSettled`, `show()`.
   - `handleLogin` follows the Reservation pattern above. `showLogin` calls `loginRef.current?.show()`.
   - Return `{ loginRef, isAuthenticated, isLoggingIn, handleLogin, showLogin }`.
3. `LinkOrderLoginPrompt.tsx`: `forwardRef<BottomSheetRef, { onSignIn: () => void }>`.
   - Render `BottomSheet` with `title={t('Add the order to your account')}`, `titleAlign="center"` and
     `image={require('../../../assets/images/profile_3d.png')}`.
   - Inside it, render a `Text` with `t('Sign in or create an account to link your order to your account.')`
     (`normal`, `body2`, `darkBlue[900]`, centered), then `Spacer` 24, then
     `PrimaryButton primaryLabel={t('Sign in')} onPress={onSignIn}`.
4. `LinkOrderTile.tsx`: a `({ summary }: { summary: LinkOrderSummary })` component.
   - The container is white, with `borderWidth` 1, border `grey[600]`, `borderRadius` 8 and `padding` 8.
   - Show `OrderDetails` (`horizontalSpacer={8}`, `verticalSpacer={0}`), `Spacer` 8, `Divider color={grey[600]}`,
     `Spacer` 8, then a footer row with `space-between` and centered alignment.
   - The footer's left side shows the ticket count + icon, then the product count + icon only when the count is above
     0. The right side shows `amount` (`extrabold`, `body2`, `darkBlue[900]`, right-aligned).
5. `LinkOrderContent.tsx` takes `summary?`, `isLinked`, `isLinking`, `onConfirm`, `onNotMine` and `onDone`.
   - The background is the Lottie gradient. Content is a centered column with `paddingHorizontal: 16`, plus top and
     bottom safe-area insets.
   - Show an image 84×84 with `resizeMode="contain"`: `assets/images/payment_3d.png` when `isLinked`, otherwise
     `orders_3d.png`. Then `Spacer` 8, the title (`extrabold`, `body1`), `Spacer` 8 and the subtitle (`normal`,
     `body2`). Both are `darkBlue[900]` and centered.
   - Then `Spacer` 24, `LinkOrderTile` when `summary` is set, and `Spacer` 27.
   - Not linked: `PrimaryButton` `t('Confirm')` with `isLoading={isLinking}`, `Spacer` 16, then `SecondaryButton`
     `outline` `t('Not mine')`. Linked: `PrimaryButton` `t('Done')`.
   - Copy (`t()` keys, exact): "Your tickets are almost here" and "Confirm that you placed this order to add your
     tickets to your account.". Success: "You're almost done" and "Return to the vending machine to proceed with the
     payment. Your tickets will appear in your Orders right after.".
6. `LinkOrderScreen.tsx`: a default export with no props. It reads
   `useRoute<RouteProp<LinkOrderParamList, 'LinkOrderScreen'>>()`, where
   `type LinkOrderParamList = { LinkOrderScreen: { contentId: string } }`, and `useNavigation()`.
   - Call `useLinkOrder()` and `useLinkOrderLogin(hasOrderSettled)`.
   - Effect on `[contentId, resetLink]`: `logScreenView('LinkOrderScreen', { content_id: contentId })`, then
     `resetLink()`.
   - Effect on `[contentId, isAuthenticated, fetchOrder]`: `fetchOrder(contentId)`. The order reloads after sign-in.
   - `goHome` dispatches the reset. `handleConfirm` calls `linkOrder(contentId)` when authenticated, else `showLogin()`.
   - Render `ErrorScreen` when `isOrderError`. Use `onPressTryAgain={() => fetchOrder(contentId)}` and the existing keys
     `'Try again'`, `'Oops! Something went wrong.'` and `'Try again in a few seconds or check your connection.'`.
     Otherwise render `LinkOrderContent`.
   - Always render `LinkOrderLoginPrompt` and `<LoaderOverlay visible={isLoadingOrder || isLoggingIn} />`.

## Tests (binding names)
The plan's contract tests (`__tests__/linking.test.js`) cover routing only and belong to the main agent. This row adds
no test file: the repo has no React Native component-test setup (`jest.config.js` has preset only, and the native
modules are unmocked). The screen is proven by the Phase 2 device smoke test. Do not add a test.

## Done when
From the repo root, this exits 0 with no output problems:
`node_modules/.bin/eslint --max-warnings 0 src/screens/LinkOrder`
Also run `node_modules/.bin/tsc --noEmit -p tsconfig.json | rg "^src/screens/LinkOrder/"`. It prints nothing (rg exits
1). The whole-repo tsc exits 2 for 526 pre-existing errors elsewhere; ignore those. Report both outputs verbatim.

## Constraints and traps
- No `any`, no `@ts-ignore`, no eslint-disable comments. Every function is 50 lines or fewer and every file 400 lines or
  fewer. Use per-field store selectors (`useAuthStore((s) => s.isAuthenticated)`).
- Effects must not loop. Pass only the stable `mutate` and `reset` references from the hooks as deps. Never pass an
  inline arrow that is recreated each render.
- `contentId` comes from an external link. Use it only through `linkOrderToUser`, which encodes it, and the existing
  GETs. Never build a URL from it yourself.
- No hardcoded user-facing strings outside `t()` (concerns.md, "Localization gaps"). No `console.log`.
- Overlays: `LoaderOverlay` is a Portal (concerns.md: Portal, not the RN `Modal`, after iOS-001). Keep it.
- Do not touch the S2 or main-agent files. Never stage or commit.

## Report
Files changed with line counts, both checks' verbatim output, assumptions made, mistakes and how you corrected them,
and anything unresolved, especially any Figma detail you could not match with existing components.
