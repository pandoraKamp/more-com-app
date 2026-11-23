# Brief: S1 — holder sheet — PLAN-ticket-holder-after-purchase
Plan `docs/plans/PLAN-ticket-holder-after-purchase.md`, row S1, agent `senior-software-engineer`.

## Why
A pending ticket (`holderDetailsMissing === true`) unlocks only when its holder details are submitted once through
`GET/POST _api/orders/{contentId}/tickets/{ticketId}/holder`. Nothing in the app calls that route. You build the
"Ticket information" bottom sheet that loads the ticket's fields, validates them like the Reservation screen, saves
them and maps every error code. The behaviour is the handoff brief's §4 "The fill-in sheet"
(`C:\Users\GeorgeMatikas\Desktop\Ticketing.Web\docs\plans\briefs\ticket-holder-after-purchase\mobile-app-handoff.md`).
The web's reference is `...\order-details\holder\TicketHolderDrawer.tsx` and `holderValidation.ts`, under
`C:\Users\GeorgeMatikas\Desktop\Ticketing.Web\VivaTicketsSite\VivaTicketsWeb\Site\aidive\js\react\src\components\`.
Read both; do not copy blindly.

## Files Owned
- `src/screens/OrderDetails/holder/HolderSheetProvider.tsx`
- `src/screens/OrderDetails/holder/TicketHolderSheet.tsx`
- `src/screens/OrderDetails/holder/useTicketHolderForm.ts`
- `src/screens/OrderDetails/holder/holderValidation.ts`
- `src/screens/Reservation/nationalityCertOrder.ts`
- `src/screens/Reservation/useNationalityCertPattern.ts`
- `src/screens/Reservation/reservationPayloadUtils.ts`
- `src/hooks/useSubmitReservation.ts`
- `src/types/keyboardAwareScrollView.d.ts`

## Files Read-Only
- Foundation, landed before you start: `src/api/ticketHolder.ts` (`getTicketHolderForm`, `saveTicketHolder`,
  `TicketHolderForm`, `HolderAttribute`), `src/screens/OrderDetails/holder/HolderSheetContext.tsx`
  (`HolderSheetContext`, `HolderSheetContextValue`), `src/screens/Reservation/dataTypeCode.ts`, the exported
  `FieldErrors` type in `ticketPersonUtils.ts`, and the six test files under `__tests__/`.
- `src/screens/Reservation/TicketFormField.tsx`: the field renderer you reuse unchanged.
- `src/screens/Reservation/ReservationTicketInformation.tsx:198-246`: how each field is wired (name, value, onChange,
  phone prefix, certificate type, nationality options). This is your template.
- `src/screens/Reservation/ReservationScreen.tsx` (country codes fetched when the store is empty) and
  `ReservationTicketInformation.tsx:70-74` (cities fetched when a City field exists and none are loaded).
- `src/components/BottomSheet.tsx:77-110` (backdrop, keyboard props), `src/screens/OrderDetails/MoreInfoSection.tsx:168-197`
  (a screen-owned `BottomSheetModal`), `src/screens/OrderDetails/AppFeedbackSheet.tsx` (inputs in a sheet).
- `src/screens/Reservation/ReservationForm.tsx:55-73` (the keyboard split you mirror) and
  `src/types/react-native-config.d.ts` (a module declaration precedent).
- `src/constants/toast.ts:57-71` (`OrderDetailsToastTypes`), `src/screens/OrderDetails/Billing.tsx:169` (success toast
  call).
- Do not edit: `TicketFormField.tsx`, `ticketPersonUtils.ts`, `src/api/*`, `HolderSheetContext.tsx`, the tests, any
  file S2 owns (`TicketCard`, `TicketCarousel`, `OrderDetailsScreen`, …), the plan.

## What exists today
- `TicketFormField` (`TicketFormField.tsx:37-47`, 320 lines) needs a react-hook-form `FormProvider` ancestor
  (`useFormContext`, `:63`). It reads `countryCodes`, `producer.id` (undefined is safe) and `cities` from stores
  (`:59-61`). Its own required rule uses `t('This field is required')` (`:81-85`), and its format messages are the
  `fieldErrors` object at `:65-73`.
- `validateTicketPersonField(map, value, errors, certificateType?, producerId?)` (`ticketPersonUtils.ts:51`) returns
  null for an empty value. It checks AMKA for `CertificationNumber` only when the type is `'5'` (`:84-89`); there is no
  `Amka` case. `isValidAmka` is at `:30`, and `AMKA_CERTIFICATE_VALUE = '5'` at `:15`.
- `useNationalityCertPattern.ts` (125 lines): it sorts by `sortOrder` (`:21-24`), moves TypeOfCertificate and
  CertificationNumber after Nationality (`:26-52`), and filters certificate options by nationality (`:13-14`, `:55-68`).
  It is coupled to `useReservationStore` (`:17-18`) and `useFormContext` (`:19`).
- `getTicketPersons` (`reservationPayloadUtils.ts:71-117`, private) drops null, `''` and `false`, drops `_prefix` keys,
  sends a Phone as `+<prefix> <digits>` (default `30`), filters names, and turns date slashes into dashes.
- `parsePerFieldErrors(metadata: Record<string, any> | undefined, t)` (`useSubmitReservation.ts:189`, private) returns
  `PerFieldErrors = Record<number, Record<string, string>>` (`:82`). Finalize reads errors as
  `err?.response?.data ?? err?.data` (`:247`); it never reads the status. Read it yourself as
  `err?.response?.status ?? err?.status`.
- Do NOT copy from `ReservationPaymentMethods.tsx:109,211` the `collectAmkaErrors` call: it carries the two deferred
  rules (kids-ticket minor AMKA, in-order uniqueness).

## Steps
1. **`nationalityCertOrder.ts` (new, pure; imports only types).** Move the logic of `useNationalityCertPattern.ts:13-14`,
   `:21-52` and `:55-68` into three exports:
   - `hasNationalityCertPattern(fields: TicketPersonFormField[]): boolean`: Nationality, TypeOfCertificate and
     CertificationNumber are all present (`:26-29`);
   - `orderNationalityCertFields(fields: TicketPersonFormField[]): TicketPersonFormField[]`;
   - `certOptionsForNationality(nationality: string | undefined, options: PickListOption[], hasPattern: boolean):
     PickListOption[]`: the options sorted by `sortOrder`, all of them when `!hasPattern` (the guard at `:57`), else the
     nationality filter, `[]` for an unknown nationality.

   Move the constants with them and export them. `useNationalityCertPattern` calls all three; its return shape and
   behaviour stay the same. Import `hasNationalityCertPattern` there under another name: the hook already declares a
   local `const hasNationalityCertPattern` (`:26`); a call inside that initializer reaches the local, not the import
   (tsc: TS7022, probe in the notes). Its `onNationalityChange` and `onCertTypeChange` (`:83-116`) keep their own logic and
   import the moved constants: their fallback for another nationality is every option, not `[]`.
2. **`reservationPayloadUtils.ts`.** Extract the per-ticket body of `getTicketPersons` into
   `export function toTicketPersonAttributes(fields: TicketPersonFormField[], data: Record<string, string | boolean |
   null | undefined>): { attributeId: string; dynamicValue: string }[]`. `getTicketPersons` maps it, adding
   `ticketId: ticket.id`. `__tests__/reservationPayload.test.ts` must stay green throughout.
3. **`useSubmitReservation.ts`.** Add `export` to `parsePerFieldErrors`. Change nothing else.
4. **`holderValidation.ts` (pure).** It may import only `ticketPersonUtils`, `dataTypeCode`, `reservationPayloadUtils`,
   `nationalityCertOrder` and types. Never import `@store`, the `@api` barrel, `TicketFormField`, or anything that
   imports them: jest must load this file. Take `HolderAttribute` from `src/api/ticketHolder.ts` with `import type`
   only: a type-only import is erased, while a value import of an api module fails in jest with "Cannot use import
   statement outside a module" (probe in the notes). Export:
   - `HolderValues = Record<string, string | boolean | null | undefined>`;
     `HolderMessages = { required: string; invalidCertification: string; generic: string; fieldErrors: FieldErrors }`.
     `FieldErrors` carries `nationalityNotSelected` after the foundation (plan step 2).
   - `isWaived(field, ticketPrice)`: `ticketPrice === 0 && field.notRequiredForFreeTickets`.
   - `isEmptyValue(field, value)`: a checkbox is empty unless `true`/`'true'`; a Phone is empty without digits; any other
     field is empty when `String(value ?? '').trim()` is `''` or `'-'`.
   - `validateHolder(fields, values, ticketPrice, messages): Record<string, string>`. `fields` are the rendered fields,
     with each TypeOfCertificate already carrying the options `certOptionsForNationality` left.
     - Skip `DataTypeCode.warningMessage` fields and waived fields.
     - An empty required field gets `messages.required`. A required TypeOfCertificate with no options gets
       `messages.fieldErrors.nationalityNotSelected` instead, as `TicketFormField.tsx:82-83` does. An empty optional
       field gets no error.
     - A filled field gets `validateTicketPersonField(map, String(value).trim(), messages.fieldErrors, <TypeOfCertificate
       value>)`. The trim matters for a CertificationNumber of type `'5'`: `validateTicketPersonField` hands the value
       to `isValidAmka` as given (`ticketPersonUtils.ts:84-89`), `isValidAmka` wants exactly 11 digits (`:31`), and the
       handoff says to trim first (the server trims too, `TicketHolderService.vb:113`). Then an `Amka` field fails
       unless `isValidAmka(value.trim())`, with `messages.invalidCertification`.
     - There is no date rule to mirror: `TicketFormField.tsx:80-92` has only the required rule and
       `validateTicketPersonField`.
   - `buildHolderAttributes(fields, values: HolderValues | undefined, ticketPrice): HolderAttribute[]`: start from
     `values ?? {}`, drop waived ids and every field id whose value `isEmptyValue` counts as empty (keep the
     `<id>_prefix` keys: `toTicketPersonAttributes` reads and drops them), then `toTicketPersonAttributes(fields,
     rest)`. Without the empty-drop, an optional Phone holding `-` is sent as `+30 -` (`reservationPayloadUtils.ts:96`
     drops only `null`, `''` and `false`; `:102-106` prefixes any Phone value), and the server stores it: its blank
     rule is whitespace or `-` (`TicketHolderRules.vb:37-39`), and the first save is final.
   - `HolderSaveOutcome = { kind: 'fields'; errors: Record<string, string> } | { kind: 'notFillable' } | { kind:
     'generic' }`.
   - `mapHolderSaveError(error, ticketId, messages: { required: string; generic: string }, parseTellerMetadata:
     (metadata: Record<string, any> | undefined) => Record<number, Record<string, string>>): HolderSaveOutcome`. The
     parameter type is `parsePerFieldErrors`'s own (`useSubmitReservation.ts:189`), so step 5's
     `(m) => parsePerFieldErrors(m, t)` type-checks; `unknown` there would be TS2345. Rules:
     - 31000: each `response.missingAttributeIds` gets `required`.
     - 31001: `response.attributeId` gets `message || generic`.
     - 31004: `parseTellerMetadata(response.metadata)[ticketId]`.
     - Status 404, or 31002/31003: `notFillable`.
     - Any other code, or a `fields` result with no entries: `generic`.
5. **`useTicketHolderForm.ts`.** `useTicketHolderForm({ contentId, ticketId, onDone })`:
   - Keep `onDone` in a ref updated on every render, and give the load effect the deps `[contentId, ticketId]` only.
     `react-hooks/exhaustive-deps` is an error in this repo (`node_modules/@react-native/eslint-config/index.js:302`),
     and an `onDone` dep that changes identity on each render would re-send the GET after every load. The web keeps
     `onSavedRef` the same way (`TicketHolderDrawer.tsx`, `useHolderFormData`).
   - Load `getTicketHolderForm`. A `notFillable` load error calls `onDone()`; any other error sets `loadFailed`.
   - The rendered fields are `orderNationalityCertFields(fields)` minus waived ones and minus the layout-only types,
     `dataTypeCode` 5 (Empty) and 6 (OrSeparator). Those two are not in `DataTypeCode`, `TicketFormField` would draw
     them as text inputs (`:292-307`), and the server answers a value for one with 31001
     (`TicketHolderService.vb:155-164`). Compute `hasNationalityCertPattern` on the rendered fields and pass it to
     `certOptionsForNationality`: a play without the trio, or a free ticket whose Nationality is waived, then keeps
     every certificate option instead of none, which would leave a required TypeOfCertificate unsaveable.
   - Fetch country codes if the store has none, and cities if a City field exists and none are loaded, as Reservation
     does. On a Country change, clear the City value and refetch cities for the new country, as `handleCountryChange`
     does (`ReservationTicketInformation.tsx:76-85`).
   - When the pattern holds, a Nationality change sets TypeOfCertificate to the single option
     `certOptionsForNationality` leaves (else `''`) and clears CertificationNumber and its error; a TypeOfCertificate
     change clears CertificationNumber and its error. This is the Reservation's reset
     (`useNationalityCertPattern.ts:83-116`). Without it, a type `'5'` and its AMKA survive a switch to another
     nationality and are saved, finally.
   - It owns `useForm<{ values: HolderValues }>({ mode: 'onSubmit', defaultValues: { values: {} } })` with values
     under `values.<attributeId>` (phone prefix `values.<attributeId>_prefix`). Without the default, `getValues('values')`
     is `undefined` while no field is registered (probe in the notes), as on a ticket whose every field is waived.
     Without the type argument the form type is `{ values: {} }`, and `setError(`values.${id}`, …)` and
     `setValue(`values.${id}_prefix`, …)` are TS2345 (probe in the notes); the web types it the same way.
   - `save()`: return at once while a save is in flight, checked through a ref rather than the `saving` state, so a
     double tap before the re-render sends one request. Clear the form errors and the inline generic error. Run
     `validateHolder`; if any error, `setError` each and stop with no request. Otherwise set `saving`, send
     `saveTicketHolder(contentId, ticketId, buildHolderAttributes(...))`, then:
     - success: `Toast.show({ ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS], text1: t('Details saved. Your ticket is
       ready.') })`, then `onDone()`;
     - failure: `mapHolderSaveError(…, (m) => parsePerFieldErrors(m, t))`. `fields`: `setError` the ids that are
       rendered, or show the generic error if none is. `notFillable`: `onDone()`. `generic`: inline
       `t('Something went wrong. Please try again.')`.
     - Reset `saving` and the in-flight ref after a validation stop, a `fields` outcome or a `generic` outcome. Leave
       them set after a success or `notFillable`: the modal stays mounted until its close animation ends
       (`BottomSheetModal.tsx` `handleDismiss` runs `forceClose`; `unmount` runs from `handleBottomSheetOnClose`), and
       a Save re-enabled in that window sends a second POST. The web resets `saving` only on an error.
   - Ignore a load result that arrives after unmount (a cancelled flag set in the effect cleanup, as the web's
     `TicketHolderDrawer.tsx:86-103` does). A save result that arrives after unmount (the user swiped the sheet
     closed) still runs its success branch (toast, then `onDone()`) or its `notFillable` branch (`onDone()`), so the
     order refetches, and sets no state; the web's save calls `onSavedRef.current(true)` with no cancelled check.
     `onDone()` there reaches only the provider's `onSaved`: the unmounted sheet's modal ref is `null`, so no open
     sheet of another ticket is dismissed.
   - Messages: `required: t('This field is required')`, `invalidCertification: t('Please enter a valid number.')`,
     `fieldErrors` identical to `TicketFormField.tsx:65-73`.
   - Never log or persist a value.
6. **`TicketHolderSheet.tsx`** (`{ contentId, ticketId, onDone, onDismiss }`). It calls `useTicketHolderForm` itself, so
   its `footerComponent` reaches `save` and `saving`. It owns a `BottomSheetModal`, not the shared `BottomSheet`: that
   one has no footer, and its `scrollEnabled = h > screenHeight` would lock scrolling in a fixed-height sheet.
   - It calls the modal's `present()` in a mount effect: the provider mounts it only while a target is set.
   - It owns the modal ref, so it dismisses itself: it passes the hook
     `onDone: useCallback(() => { modalRef.current?.dismiss(); onDone(); }, [onDone])`. The provider cannot reach
     that ref, and the library's keyless `useBottomSheetModal().dismiss()` closes whichever sheet is on top
     (`BottomSheetModalProvider.tsx:158-166`), which may be a picker.
   - Use `snapPoints={[screenHeight - 64]}` with `enableDynamicSizing={false}`, plus the same backdrop and keyboard
     props as `BottomSheet.tsx:77-110`. Gorhom 5.2.14 defaults `enableDynamicSizing` to `true`
     (`node_modules/@gorhom/bottom-sheet/src/components/bottomSheet/constants.ts:15`), which would size the sheet to
     the spinner.
   - Wire the modal's `onDismiss`, never `onChange(-1)`, to the `onDismiss` prop. A picker inside the sheet
     (`PicklistField`, `CountryCodeDropdown`) presents its own modal, and the default `stackBehavior` `'switch'`
     minimizes this one (`BottomSheetModalProvider.tsx:80-81`), which fires `onChange(-1)`
     (`BottomSheetModal.tsx:436-439`) but not `onDismiss` (`:130`). Clearing the target there would wipe the form.
   - The scroll view is split by platform, as `ReservationForm.tsx:55-73` splits it. The fields are plain `TextInput`s,
     which the sheet library ignores for the keyboard, and Android runs `adjustNothing`
     (→ knowledge:concerns/gorhom-sheet-keyboard-and-footer.md).
     - iOS: `BottomSheetScrollView` with `automaticallyAdjustKeyboardInsets`.
     - Android: `const KeyboardAwareSheetScrollView = listenToKeyboardEvents(BottomSheetScrollView);` at module scope
       (`react-native-keyboard-aware-scroll-view` 0.9.5, `index.js:3,9`; typed by step 8), with `enableOnAndroid`,
       `extraScrollHeight={20}` and `enableResetScrollToCoords={false}`, the Reservation's Android props.
     - Both: `keyboardShouldPersistTaps="handled"` and `enableFooterMarginAdjustment` (below).
     - Give the Android wrapper no `contentContainerStyle`: put the sheet's padding on an inner `View`. The wrapper
       appends its keyboard padding as a second style (`KeyboardAwareHOC.js:529`). With a style of yours that makes
       two non-null styles, which `StyleSheet.compose` returns as an array
       (`node_modules/react-native/src/private/styles/composeStyles.js`). The scroll view then reads no `paddingBottom`
       from it and sets the footer height alone (`useBottomSheetContentContainerStyle.ts:21-56`), dropping the keyboard
       padding. With no style of yours, compose returns the wrapper's object and the footer height is added to it.
   - Inside that scroll view:
     - title `t('Ticket information')`, in `BottomSheet`'s title style;
     - intro `t('Fill in the holder details. Your ticket will be ready as soon as you save.')`;
     - a spinner while loading, or the generic text if the load failed;
     - each field as `TicketFormField` inside `FormProvider`, wired like `ReservationTicketInformation.tsx:198-246`
       (certificate options through `certOptionsForNationality`), except where that template reads the reservation
       store: the value (`:207`), the certificate type (`:158-160`) and the phone prefix (`:237`, `:242`). Read the
       Nationality value, the TypeOfCertificate value and each Phone's `values.<id>_prefix` with `useWatch` (precedent
       `ReservationBilling.tsx`), never `getValues`, which does not re-render. Pass `value=''` (`TicketFormField` uses
       `value` only as its `defaultValue`, `TicketFormField.tsx:79`); for a Phone pass `countryCodeValue={prefix ??
       ''}` (an `undefined` one renders a plain text field, `:268`) and an `onChangeCountryCode` that calls
       `setValue('values.<id>_prefix', value)`;
     - the inline generic error when set.
     - Pass `enableFooterMarginAdjustment` to the `BottomSheetScrollView`. The footer is absolutely positioned
       (`node_modules/@gorhom/bottom-sheet/src/components/bottomSheetFooter/styles.ts:5`), and the scroll view adds
       the footer's height as bottom padding only with that prop, which defaults to `false`
       (`bottomSheetScrollable/createBottomSheetScrollableComponent.tsx:37`); without it the last field and the inline
       error sit under Save.
   - Footer through `footerComponent` + `BottomSheetFooter`: `PrimaryButton primaryLabel={t('Save and get ticket')}`,
     `isDisabled` while loading, saving or load-failed.
7. **`HolderSheetProvider.tsx`.** Pinned signature (S2 imports it):
   `export default function HolderSheetProvider(props: { onSaved: () => void; children: React.ReactNode }):
   React.JSX.Element`. Write `React.JSX`: this repo's `@types/react` has no global `JSX` namespace, so a bare
   `JSX.Element` is TS2503 (the baseline already has it at `src/screens/Favourites/Header.tsx:22`).
   - It holds `{ contentId, ticketId } | null`. `openHolderSheet(contentId, ticketId)` sets it.
   - It renders `<HolderSheetContext.Provider value={{ openHolderSheet }}>`, then `children`, then, only while a target
     is set, `<TicketHolderSheet key={`${contentId}:${ticketId}`} … />`. Each open therefore starts empty and presents
     itself on mount.
   - `onDone` (saved, or not fillable): call `onSaved()` only; the sheet has already dismissed itself (step 6), and
     its `onDismiss` then clears the target. Closing by swipe or backdrop clears the target the same way, without
     calling `onSaved`.
8. **`src/types/keyboardAwareScrollView.d.ts`.** The package exports `listenToKeyboardEvents` at runtime, but its
   `index.d.ts` declares only the three component classes (`:172-181`), so the import is TS2305. Add this module
   augmentation, verbatim (probe in the notes: TS2305 without it, rc 0 with it):
   ```ts
   import type { ComponentType } from 'react';
   import type { KeyboardAwareScrollViewProps } from 'react-native-keyboard-aware-scroll-view';

   declare module 'react-native-keyboard-aware-scroll-view' {
     export function listenToKeyboardEvents<P extends object>(
       component: ComponentType<P>,
     ): ComponentType<P & KeyboardAwareScrollViewProps>;
   }
   ```

## Tests (binding names)
The main agent wrote these before you start; they are red until your code lands. Never rename or edit them.
- `__tests__/holderValidation.test.ts`:
  - `validateHolder`: `flags an empty required field` (mutation: drop the required branch);
    `treats a dash as empty in a required field` (`isEmptyValue` ignores "-"); `waives a notRequiredForFreeTickets field
    on a free ticket` (remove `isWaived` from `validateHolder`); `rejects an invalid email`; `rejects an invalid AMKA
    certificate number when the certificate type is 5`; `rejects an invalid value in an Amka field` (remove the `Amka`
    branch); `accepts an empty optional field`; `returns no errors for a valid form`.
  - `buildHolderAttributes`: `drops blank values and waived fields` (blank includes a `-` text value, a Phone with no
    digits, and `undefined` values); `normalises names, phone and dates like the Reservation payload`.
  - `mapHolderSaveError`: `maps 31000 missingAttributeIds to the required message`; `maps 31001 to its attributeId with
    the server message`; `maps 31004 Teller reasons through the metadata parser for this ticket`; `treats 31002, 31003
    and 404 as not fillable`; `treats 31005 and unknown errors as generic`.
- `__tests__/reservationPayload.test.ts` (green before and after your step 2): `buildFinalizePayload sends phone as
  +prefix digits and drops _prefix keys`; `buildFinalizePayload filters names, converts dates and drops blank values`.
- `__tests__/nationalityCertOrder.test.ts`: `orderNationalityCertFields sorts by sortOrder`;
  `orderNationalityCertFields moves certificate fields after Nationality`; `certOptionsForNationality returns only AMKA
  for nationality 1`; `certOptionsForNationality returns 4 and 2 for nationality 2, none otherwise, and all without the
  pattern`.

## Done when
`node_modules/.bin/jest __tests__/holderValidation.test.ts __tests__/reservationPayload.test.ts
__tests__/nationalityCertOrder.test.ts` prints `Tests:       21 passed, 21 total`, and your files pass the plan's
type and lint gates:
```sh
T=$(mktemp "${TMPDIR:-/tmp}/s1-tsc.XXXXXX") && [ -n "$T" ] || exit 1
rc=0; node_modules/.bin/tsc --noEmit -p tsconfig.json > "$T" || rc=$?; test "$rc" -le 2
rc=0; rg -q '^(src/screens/(OrderDetails/holder/(HolderSheetProvider|TicketHolderSheet|useTicketHolderForm|holderValidation)|Reservation/(nationalityCertOrder|useNationalityCertPattern|reservationPayloadUtils))|src/hooks/useSubmitReservation|src/types/keyboardAwareScrollView|__tests__/(holderValidation|reservationPayload|nationalityCertOrder)\.test)' "$T" || rc=$?; test "$rc" -eq 1
node_modules/.bin/eslint --max-warnings 0 src/screens/OrderDetails/holder/HolderSheetProvider.tsx src/screens/OrderDetails/holder/TicketHolderSheet.tsx src/screens/OrderDetails/holder/useTicketHolderForm.ts src/screens/OrderDetails/holder/holderValidation.ts src/screens/Reservation/nationalityCertOrder.ts src/types/keyboardAwareScrollView.d.ts
```
`useNationalityCertPattern.ts`, `reservationPayloadUtils.ts` and `useSubmitReservation.ts` have no tsc error at
`4dd29485` (plan Baseline), so the pattern holds them at zero; `useSubmitReservation.ts` keeps its one eslint error.
The plan's blocks 4 and 5 then grep your call sites; run these lines too, each exits 0 (the first needs the
`validateHolder(` call written above the `saveTicketHolder(` call in the hook):
```sh
rg -U -q 'validateHolder\([\s\S]*saveTicketHolder\(' src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q "saveTicketHolder\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q "buildHolderAttributes\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q "mapHolderSaveError\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q "parsePerFieldErrors\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q "orderNationalityCertFields\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q "certOptionsForNationality\(" src/screens/OrderDetails/holder
rg -q "<TicketHolderSheet" src/screens/OrderDetails/holder/HolderSheetProvider.tsx
rg -q "orderNationalityCertFields\(" src/screens/Reservation/useNationalityCertPattern.ts
rg -q "certOptionsForNationality\(" src/screens/Reservation/useNationalityCertPattern.ts
rg -q "listenToKeyboardEvents\(BottomSheetScrollView\)" src/screens/OrderDetails/holder/TicketHolderSheet.tsx
```

## Constraints and traps
- 400-line file cap, 50-line functions. `useSubmitReservation.ts` is 297 lines and `reservationPayloadUtils.ts` 189.
- No `TODO`, stubs or empty bodies. No new dependency. Copy uses `t()` from `useT()` with the exact EN strings of the
  plan's `## Exact wording`.
- Format with `node_modules/.bin/prettier --write --end-of-line auto` your new files and `useSubmitReservation.ts`
  only: the plan's block 6 checks them. `useNationalityCertPattern.ts` and `reservationPayloadUtils.ts` already drift
  at `4dd29485`, and formatting them whole would rewrite unrelated lines.
- Android re-sends a failed POST through axios (→ knowledge:concerns/android-post-double-send.md). Read the error from
  both `err.response` and `err` as finalize does. A timeout that saved server-side returns 31003, which is
  `notFillable`, which is correct.
- `BottomSheetFooter` is new to this repo; the field components use plain `TextInput`. Keep the focused field visible
  above the keyboard with step 6's platform split; do not add another keyboard mechanism. On Android the wrapper
  leaves a low field under the keyboard, exactly as the Reservation screen does today (device probe 2026-11-23, plan
  notes `## Probes`); the owner deferred that fix, so match the Reservation and do not work around it. iOS is checked
  on a device in Phase 2 (the owner's Mac leg).
- Do not show the sheet for a non-pending ticket; the opener (S2) guarantees this.

## Report
Files changed; the Done-when output verbatim; a `Red proof` line for each mutation named in `## Tests` (red line, then
the green line after the revert); assumptions; mistakes and their fixes; anything unresolved.
