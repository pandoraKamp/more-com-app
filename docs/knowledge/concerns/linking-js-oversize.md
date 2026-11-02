# Linking js oversize
> `src/navigation/linking.js` is 744 lines (737 before the vending link-order handler added its require and 6-line early r

## src/navigation/linking.js is 744 lines, over the 400-line cap and missing from the oversize list
<!-- meta: status=current confidence=verified scope=size last-verified=2026-11-02 -->
`src/navigation/linking.js` is 744 lines (737 before the vending link-order handler added its require and 6-line early return) and is absent from the "Thirteen source files exceed the 400-line limit" list in concerns.md, so it is the fourteenth oversize file. Its `getStateFromPath` is one ~610-line function of sequential regex handlers (→ knowledge:entry-points.md#deep-links-resolve-through-a-fully-custom-getstatefrompath-not-the-static-configscreens-tree). New handlers should follow `src/navigation/linkOrderDeepLink.ts`: a standalone module exporting `get<Name>State(path)` that returns the state or `undefined`, called at the right point in `getStateFromPath` and unit-tested in `__tests__/linking.test.js`, instead of growing the file further. Splitting the existing handlers out the same way is the path back under the cap.
