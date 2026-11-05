# Nested navigator undefined state
> state: undefined on a deep-link-mounted stack re-initialises to params.screen.

## Setting a mounted nested stack to state undefined re-mounted the closed deep-linked screen
<!-- meta: status=current confidence=verified scope=navigation last-verified=2026-11-05 -->
`PLAN-link-order-lag`'s builder spec (brief step 1 and contract test 2) set an emptied origin stack to `{ ...tabRoute, state: undefined }` "so the stack restarts at its root". The plan, the brief, the unit tests, tsc and lint all passed it. The first AFTER device run showed a loader overlay over Home and a second order-details fetch after Home.

Why: a nested navigator creates its router once with `initialRouteName: route.params.screen` (`node_modules/@react-navigation/core/src/useNavigationBuilder.tsx:279-288`). A deep link sets `params.screen` on the tab route, so a still-mounted stack given `state: undefined` re-initialises to the closed screen (`:410-421`). A pure-function unit test cannot see that; only the device run did.

How to avoid: never hand a mounted nested navigator `state: undefined` to mean "go to root". Give it an explicit `{ index: 0, routes: [{ name: root }] }` (→ knowledge:patterns/leave-to-home-tab.md). Smoke-test a navigation reset on the device with the target stack first mounted by a deep link, not by a tab tap.
