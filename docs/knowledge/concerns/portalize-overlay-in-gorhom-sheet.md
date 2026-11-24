# Portalize overlay in gorhom sheet
> portalize Portal content inside a gorhom BottomSheetModal has no Host and throws.

## LoaderOverlay inside a gorhom sheet throws No portal manager defined
<!-- meta: status=current confidence=verified scope=ui last-verified=2026-11-23 -->
`LoaderOverlay` (`src/components/LoaderOverlay.tsx:15`) renders through a `react-native-portalize` `<Portal>`, whose `Consumer` throws "No portal manager defined" when no `<Host>` is above it (`node_modules/react-native-portalize/lib/Consumer.js:14-15`). `App.tsx:87-91` nests `<Host>` inside `<BottomSheetModalProvider>`, and gorhom's provider renders its own portal host after its children (`@gorhom/portal` `PortalProvider.tsx:20-21`), so every gorhom sheet's content sits outside portalize's `<Host>`. Any `LoaderOverlay` (or other portalize `Portal`) inside a `BottomSheetModal` / `src/components/BottomSheet.tsx` therefore throws when it mounts. Inside a sheet, show progress on the button (`PrimaryButton isLoading`) instead. Found while hardening `docs/plans/PLAN-share-tickets.md` (S1's guest sign-in step).
