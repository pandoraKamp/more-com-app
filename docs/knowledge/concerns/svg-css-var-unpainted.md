# Svg css var unpainted
> react-native-svg 15.15.3 hands every `fill`/`stroke` string to React Native's `processColor` (`node_modules/react-native

## Figma SVG var() colours draw unpainted in react-native-svg
<!-- meta: status=current confidence=verified scope=assets last-verified=2026-11-22 -->
react-native-svg 15.15.3 hands every `fill`/`stroke` string to React Native's `processColor` (`node_modules/react-native-svg/src/lib/extract/extractBrush.ts:35-48`); a CSS variable is not a colour there (`@react-native/normalize-colors` returns `null` for `var(--fill-0, #696781)`, probe 2026-11-22), so `extractBrush` warns and returns `null` and the shape draws unpainted. Figma MCP SVG exports often write colours as `var(--fill-0, #hex)`. Before importing such an SVG through `react-native-svg-transformer` (`metro.config.js:24-28`), replace each `var(--name, colour)` with its fallback colour, and check with `rg -q "var\(--" <file>` exiting 1.

## Figma SVG root style display block reaches the RN Svg through svgr
<!-- meta: status=current confidence=verified scope=svg-css-var-unpainted last-verified=2026-11-23 -->
The Figma MCP export of the holder lock (`get_design_context` on `I9127:21374;3643:1284`, 2026-11-23) wrote its root as `<svg preserveAspectRatio="none" overflow="visible" style="display: block;" …>` with plain hex strokes (no `var(--…)`). Running the repo's svgr config (`node_modules/react-native-svg-transformer/index.js:30-41`: `native: true`, svgo with `removeViewBox: false`) over it emits `<Svg … style={{ display: "block" }} …>`: svgr keeps the inline style and hands it to the React Native `Svg`, where `block` is not a valid `display` value (RN accepts `flex`, `none`, `contents`). Remove the root `style` attribute from a Figma SVG before importing it; the geometry is untouched. `assets/images/holder_lock.svg` was cleaned this way. Check: `rg -q 'style=' <file>` exits 1.
