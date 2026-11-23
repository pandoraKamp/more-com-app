# Svg css var unpainted
> react-native-svg 15.15.3 hands every `fill`/`stroke` string to React Native's `processColor` (`node_modules/react-native

## Figma SVG var() colours draw unpainted in react-native-svg
<!-- meta: status=current confidence=verified scope=assets last-verified=2026-11-22 -->
react-native-svg 15.15.3 hands every `fill`/`stroke` string to React Native's `processColor` (`node_modules/react-native-svg/src/lib/extract/extractBrush.ts:35-48`); a CSS variable is not a colour there (`@react-native/normalize-colors` returns `null` for `var(--fill-0, #696781)`, probe 2026-11-22), so `extractBrush` warns and returns `null` and the shape draws unpainted. Figma MCP SVG exports often write colours as `var(--fill-0, #hex)`. Before importing such an SVG through `react-native-svg-transformer` (`metro.config.js:24-28`), replace each `var(--name, colour)` with its fallback colour, and check with `rg -q "var\(--" <file>` exiting 1.
