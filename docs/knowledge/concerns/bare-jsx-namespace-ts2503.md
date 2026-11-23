# Bare jsx namespace ts2503
> This repo's `@types/react` is 19.2.13 (`node_modules/@types/react/package.json:3`), which declares `JSX` only inside `na

## Bare JSX.Element is TS2503 under @types/react 19
<!-- meta: status=current confidence=verified scope=typescript last-verified=2026-11-22 -->
This repo's `@types/react` is 19.2.13 (`node_modules/@types/react/package.json:3`), which declares `JSX` only inside `namespace React`; no package adds a global `JSX`. A bare `JSX.Element` annotation is therefore TS2503 "Cannot find namespace 'JSX'": `node_modules/.bin/tsc --noEmit -p tsconfig.json` at `4dd29485` reports it at `src/screens/Favourites/Header.tsx(22,11)` and `src/screens/Orders/Header.tsx(22,11)` (part of the 519-line baseline) and in `node_modules/react-native-animated-dots-carousel` (the root `tsconfig.json` extends `@react-native/typescript-config`, whose `exclude` lists only `**/Pods/**`, so `node_modules` sources are type-checked too). Write `React.JSX.Element`, or let the return type be inferred, in any new component that must be tsc-clean.
