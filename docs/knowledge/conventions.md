# Conventions

> Coding standards, naming schemes, and file organization.
> Guarded, not frozen — add discoveries as new sections; correct a wrong claim in place with knowledge-replace.py; never hand-delete.

Write one self-contained `##` section per finding, naming concrete symbols and paths inline — the injected digest quotes only each heading's first content line, so a finding split across sections may never surface.

## Import aliases and formatting baseline
<!-- meta: status=current confidence=verified scope=style last-verified=2026-09-18 -->
Import shared modules through the aliases `@components/*`, `@navigation/*`, `@screens/*`, `@theme`, `@types`, `@api`, `@store`, `@utils/*` (declared in `tsconfig.json` and mirrored in `babel.config.js:17-31`); root files still use relative `./src/...` paths for `helpers`, `hooks`, `config`, `constants`, which have no alias. Prettier is the formatting authority: single quotes, semicolons, trailing commas everywhere, 120-column lines (`.prettierrc.js`). ESLint is the stock `@react-native` config (`.eslintrc.js`).

## Naming: use*Store zustand stores, get* mappers, *Stack navigators, feature-folder screens
<!-- meta: status=current confidence=verified scope=naming last-verified=2026-09-18 -->
Stores are `src/store/use<Domain>Store.ts` exporting a `use<Domain>Store` hook (exception: `useEventsStore.ts` default-exports `useEventStore`). API→domain mappers are `src/mappings/get<Thing>.ts`. Navigators are `src/navigation/<Tab>Stack.tsx`. Screens live in `src/screens/<Feature>/` with nested `components/` and `hooks/` folders (e.g. `src/screens/Search/hooks/useVisibleEvents.ts`). Route names are string constants in `src/constants/routes.ts` grouped as `<SCOPE>_ROUTES`. Commit messages are free-form imperative lowercase ("fix loading issue", "increment version") despite the conventional-commits config.

## console.log is not consistently __DEV__-gated
<!-- meta: status=current confidence=verified scope=logging last-verified=2026-09-18 -->
106 raw `console.log` calls across 34 files vs 74 `if (__DEV__)`/`__DEV__ &&` guards across only 11 files (both counted repo-wide under `src/`) — analytics/tracking utilities (`analyticsHelper.ts`, `MetaEventsLogger.ts`, `TikTokEventsLogger.ts`, `GoogleAdsTracking.ts`, `CampaignAttribution.ts`, `sdkInitializers.ts`, `performanceMonitoring.ts`) are consistently `__DEV__`-gated, while store/helper/screen files (`useAuthStore.ts:114`, `useOrdersStore.ts`, screen files under `src/screens/`) log unconditionally in both dev and production (payload-bearing cases → knowledge:concerns.md#native-rn-logs-the-full-push-notification-payload-unconditionally).

## `as any` is the dominant type-escape hatch; `@ts-ignore`/`@ts-expect-error` is rare
<!-- meta: status=current confidence=verified scope=typescript last-verified=2026-09-18 -->
`as any` appears 83 times across 44 files (heaviest in `src/screens/Reservation/TicketFormField.tsx:12`, `useNationalityCertPattern.ts:5`, `useOrdersStore.ts:6`), while `@ts-ignore`/`@ts-expect-error` appears only twice total (`src/screens/Search/hooks/useEventMarkers.tsx:1`, `src/screens/Profile/MyProfile/components/CountriesList/index.tsx:1`) — casting through `any` is the accepted convention for silencing the type checker, not suppression comments.

## Forms: one `useForm` + `FormProvider` per flow, `useFormContext` in leaf fields, `mode: 'onSubmit'`
<!-- meta: status=current confidence=verified scope=forms last-verified=2026-09-18 -->
Multi-step flows instantiate a single `useForm<T>()` at the flow root and wrap children in `FormProvider` — `src/screens/Reservation/ReservationFormProvider.tsx:19-57` sets `mode: 'onSubmit', reValidateMode: 'onSubmit'` with a fully-populated `defaultValues` object (billing defaults to `type: 'receipt'`, `ReservationFormProvider.tsx:36`). Twelve files under `src/screens/Reservation/` consume the form via `useFormContext`/`Controller` rather than prop-drilling (`ReservationTerms.tsx`, `ShippingFields.tsx`, `TicketFormField.tsx`, etc.) — there is no shared `Controller`-wrapping field abstraction beyond the plain `src/components/fields/*` presentational inputs (`CustomField.tsx`, `DateField.tsx`, `DropdownField.tsx`, `PhoneField.tsx`, `PicklistField.tsx`, `CheckboxField.tsx`, `CountryCodeDropdown.tsx`), which take `value`/`onChange`-style props and are wired to RHF by the screen, not by the field component itself.

## Overlay choice: bottom-sheet for in-flow modals, react-native-portalize `Portal` for app-wide overlays, no `react-native-modal` usage
<!-- meta: status=current confidence=verified scope=ui last-verified=2026-09-18 -->
`@gorhom/bottom-sheet` (wrapped by `src/components/BottomSheet.tsx`) is used for contextual sheets tied to a screen (`ReservationProductSheet.tsx`, `NotificationSheet.tsx`, `OnboardingScreen.tsx`, `CountrySelect.tsx`, `MoreInfoSection.tsx`). App-wide, non-dismissable overlays instead render inside `react-native-portalize`'s `<Portal>` — `src/components/LoaderOverlay.tsx:15-23` renders a full-screen Lottie spinner at `zIndex: 9999` via `Portal`, independent of any screen's component tree. `react-native-modal` (the library) has zero import sites under `src/` despite being a listed dependency — it is unused, not a live convention.

## Platform branching is pervasive (134 `Platform.OS ===` sites, 74 files) with device-specific hooks layered on top
<!-- meta: status=current confidence=verified scope=platform last-verified=2026-09-18 -->
Beyond raw `Platform.OS` checks, device-detection is split into dedicated hooks: `useIsSamsungDevice` (`src/hooks/useIsSamsungDevice.ts:8-13`) async-detects via `DeviceInfo.getManufacturer()` on Android only, mirroring the `isHuaweiDevice` detection pattern already stored in `useUserStore` (set once at boot in `App.tsx:249-255`, not re-checked). Both exist because different native SDKs (HMS Core, Samsung-specific map/keyboard quirks) need per-OEM branches beyond iOS/Android.

## Empty catch blocks are rare — most catches at least log or rethrow
<!-- meta: status=current confidence=verified scope=error-handling last-verified=2026-09-18 -->
Bare `catch {}`/`catch (e) {}` bodies exist only in `src/hooks/useInitializeMap.ts` (around the `Geolocation.getCurrentPosition` call, `useInitializeMap.ts:80`), `src/screens/Reservation/ReservationPaymentMethods.tsx`, `InitializationWrapper.tsx:61-63` (guest Intercom branch), and the two same-line cases in `src/screens/Search/hooks/useEdgeMarkerAdjustment.ts` and `src/screens/Profile/SignOutButton.tsx:49-51`; everywhere else in `src/` a caught error is at minimum `console.warn`/`console.error`-logged or rethrown (matching the `formatApiErrorParams`+`logEvent` convention in patterns.md). The rethrow-only `try { } catch (error) { throw error; }` shape (`InitializationWrapper.tsx:33-34`) adds nothing and is a smell, not a convention.
