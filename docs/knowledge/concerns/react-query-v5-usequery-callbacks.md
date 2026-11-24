# React query v5 usequery callbacks
> react-query 5 ignores useQuery onSuccess; UsefulInformation renders only what OrderDetailsScreen stores.

## useQuery onSuccess is dead under react-query v5; UsefulInformation relies on the owner screen
<!-- meta: status=current confidence=verified scope=react-query last-verified=2026-11-23 -->
The app runs `@tanstack/react-query` 5.90.20 (`node_modules/@tanstack/react-query/package.json:3`), and v5 removed `onSuccess`/`onError` from `useQuery`. `src/screens/OrderDetails/UsefulInformation.tsx:65-71` still passes them, so its query result is never written to the store, and the sheet renders only the store's `eventProperties` (`:75`). It works on the owner screen only because `OrderDetailsScreen.tsx:126-128,200-204` fills `eventProperties` through a `useMutation`. Any new screen that reuses `UsefulInformation` must fill `setEventProperties` itself, or the sheet shows its skeleton forever; the dead `onError` also means a failed load never closes the sheet or shows the error toast. Grep other `useQuery({ … onSuccess` call sites before relying on them.
