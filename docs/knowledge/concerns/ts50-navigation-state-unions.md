# TS 5.0 navigation state unions
> Union route arrays break .find and PartialState assignment under TS 5.0.4.

## TypeScript 5.0 cannot call .find on React Navigation nested state routes (NavigationState | PartialState union)
<!-- meta: status=current confidence=verified scope=typescript last-verified=2026-11-05 -->
On this repo's TypeScript 5.0.4, `route.state?.routes.find(...)` does not compile when `route.state` is React Navigation's `NavigationState | PartialState<NavigationState>`. It fails with TS2349 "not callable", because `.find` is overloaded on a union of two array types. A sliced full-route array is also not assignable to a `PartialState`'s `routes`, which only accept `PartialRoute`s with partial nested state (`stale?: true` against `stale: false`). Jest (babel) does not type-check, so the contract tests pass while tsc fails.

The working pattern is in `src/navigation/leaveToHomeState.ts`:
- widen nested routes to `readonly AnyRoute[]` (`AnyRoute = StackState['routes'][number]`);
- keep the route helpers generic `<R extends AnyRoute>`;
- use one documented `as PartialState<NavigationState>['routes']` cast.

`MainNavigator.tsx` avoids the problem with `any` instead.
