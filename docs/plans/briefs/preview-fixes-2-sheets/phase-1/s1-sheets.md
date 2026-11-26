# Brief: Subagent 1 — sheets — PLAN-preview-fixes-2-sheets

Plan `docs/plans/PLAN-preview-fixes-2-sheets.md`, row "Subagent 1 — sheets", agent `software-engineer`.

## Why

Batch 2 of the 2026-11-25 preview device run (→ knowledge:concerns/preview-device-run-2026-11-25.md), on the Samsung
`RFGL517Q14Y` (1080×2340, 450 dpi, 3-button navigation bar 135px = 48dp, status bar 100px):

- **X1:** the app draws edge to edge (`android/app/src/main/java/com/more/morecom/MainActivity.kt:28`,
  `setDecorFitsSystemWindows(window, false)`), but sheets end with a fixed Android padding of 32
  (`src/components/BottomSheet.tsx:155`, each Manage-sheet child's `Spacer`, e.g.
  `src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx:219`) or 16 (the holder footer,
  `src/screens/OrderDetails/holder/TicketHolderSheet.tsx:248`). The 48dp navigation bar covers the last control.
- **S1:** gorhom draws every sheet at the app root (`App.tsx:87`), so a sheet opened on Order Details stays drawn when
  a share link switches to the Home tab. Nothing closes Order Details' sheets on blur.
- **S2:** the Manage sheet (`src/screens/OrderDetails/MoreInfoSection.tsx:195-210`, which also hosts Send tickets)
  keeps gorhom's keyboard defaults: `interactive` moves the sheet up by the keyboard height, clamped at position 0 of a
  container with `topInset` 0 (under the status bar), and blur behaviour `none` never moves it back
  (`node_modules/@gorhom/bottom-sheet/src/components/bottomSheet/BottomSheet.tsx:846-860` and `:1730-1735`).
- **S3:** the Manage sheet's `BottomSheetScrollView` (`MoreInfoSection.tsx:211-215`) has no
  `keyboardShouldPersistTaps`; React Native's `ScrollView` then takes the first touch while the keyboard is up and only
  dismisses it (`node_modules/react-native/Libraries/Components/ScrollView/ScrollView.js:1477-1508`). `ShareStep`'s own
  scroll view already says `handled` (`sendTickets/ShareStep.tsx:260`).
- **H2:** the holder sheet is a fixed `screenHeight - 64` (`TicketHolderSheet.tsx:178,198-199`); the prototype's holder
  form fits its content (`docs/design/prototype.html:1371`, `.dev .modal` max-height `calc(100% - 72px)` at `:601`).
  The plan's Phase 1 H2 trial may move H2 out of the batch; then the plan's `## Amendments` says so (Step 4).
- **Manage sheet open guard** (owner's answer, 2026-11-26): `MoreOptionsSection`'s own `onDismiss`, which every child
  gets as `onClose`, calls `dismiss()` with no check that the sheet is still open. A child's `onClose` after an `await`
  (`ShareStep.tsx` `submit`/`copy`, `CancelShareConfirm.tsx`, `ExportTickets.tsx` after a download) can arrive after the
  sheet closed (a backdrop tap, or the new dismiss on blur); gorhom then sets the reset modal to DISMISSING and never
  renders it again (`BottomSheetModal.tsx` `handleDismiss` `:291-293`, `handlePortalRender` `:411-413`;
  → knowledge:concerns/manage-sheet-late-close-trap.md). The `isSwitchingDrawer` flag can leave `currentSelected` set
  on a closed sheet the same way (`MoreInfoSection.tsx:154-160,202-206`).

## Files Owned

- `src/components/BottomSheet.tsx`
- `src/screens/OrderDetails/MoreInfoSection.tsx`
- `src/screens/OrderDetails/holder/TicketHolderSheet.tsx`
- `src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx`
- `src/screens/OrderDetails/ExportTickets.tsx`
- `src/screens/OrderDetails/ReleaseSeat.tsx`
- `src/screens/Reservation/ReservationProductSheet.tsx`
- `src/screens/OrderDetails/hooks/useDismissOnBlur.ts`

## Files Read-Only

- `__tests__/dismissOnBlur.test.tsx`: the contract for `useDismissOnBlur` (main agent wrote it; it is red until you
  add the hook).
- `node_modules/@gorhom/bottom-sheet/src/components/bottomSheetModal/BottomSheetModal.tsx`: why the open guard exists
  (`handleDismiss` `:263-296`, `handlePortalRender` `:399-415`).
- `src/screens/OrderDetails/sendTickets/ShareStep.tsx`, `src/screens/OrderDetails/holder/HolderSheetProvider.tsx`:
  context only.
- Do not edit: `src/screens/OrderDetails/OrderDetailsScreen.tsx` (428 lines, over the cap; nothing here needs it),
  `src/screens/OrderDetails/sendTickets/ShareStep.tsx`, `src/screens/OrderDetails/holder/HolderSheetProvider.tsx`,
  `src/screens/OrderDetails/AppFeedbackSheet.tsx`, `src/screens/OrderDetails/CancelTickets.tsx`,
  `src/screens/Onboarding/OnboardingScreen.tsx`, `__tests__/**`, `android/**`, `.env`.

## What exists today

- `BottomSheet.tsx`: `styles.container.paddingBottom` is `Platform.OS === 'ios' ? 48 : 32` (`:155`) and applies to both
  branches (`BottomSheetScrollView` `contentContainerStyle` `:117`, `BottomSheetView` `style` `:136`). Gorhom turns a
  style array into `StyleSheet.compose(...array)` (`node_modules/@gorhom/bottom-sheet/src/hooks/useBottomSheetContentContainerStyle.ts:21-28`,
  used by both `BottomSheetView` and `BottomSheetScrollView`), and `compose` takes two styles
  (`node_modules/react-native/src/private/styles/composeStyles.js`): a third array entry is dropped. The scrollable
  branch enables scrolling only when `h > screenHeight` (`:116`), while the sheet is capped at
  `maxHeight = screenHeight - 64` (`:74`): content between the two is clipped and cannot scroll.
- `MoreInfoSection.tsx` `MoreOptionsSection`: `actionSheetRef` (`:134`), `currentSelected` (`:135`, set before
  `present()` in `openDrawer`, cleared in the local `onDismiss` and the modal's `onDismiss` prop), `isSwitchingDrawer`
  (`:137`, set in `openDrawer` `:155-157`, read by an early return in the modal's `onDismiss` `:203-206`; in gorhom
  5.2.14 a `present()` on an open modal only snaps and fires no `onDismiss`
  (`node_modules/@gorhom/bottom-sheet/src/components/bottomSheetModal/BottomSheetModal.tsx:243-247`,
  `bottomSheetModalProvider/BottomSheetModalProvider.tsx:54-56`), so the flag can only swallow a real one).
  `styles.actionSheetContainer` has no bottom padding; each child ends with its own `Spacer` of 48/32.
- Precedent for the open guard: `src/components/BottomSheet.tsx` `isPresentedRef` (`:55`, checked in `hide`, `:62-67`).
- Manage-sheet children that cap their height at `screenHeight * 0.9 - 24` (the sheet's 90% cap minus its 24 top
  padding): `SendTicketsFlow.tsx:204` (`maxContainerHeight`), `ExportTickets.tsx:47` (`maxContainerHeight`),
  `ReleaseSeat.tsx:31` (`containerHeight`). Adding a bottom padding to the sheet without taking it off these caps would
  push the padding past the 90% cap, where it is clipped, and the control would stay under the bar.
- `TicketHolderSheet.tsx`: `SHEET_TOP_GAP = 64` (`:30`), `snapPoints` from `useMemo` (`:178`), `enableDynamicSizing={false}`
  (`:199`), a `BottomSheetFooter` whose `styles.footer.paddingBottom` is `Platform.OS === 'ios' ? 32 : 16` (`:248`), the
  scroll view with `enableFooterMarginAdjustment` (so gorhom counts the footer in the content height,
  `node_modules/@gorhom/bottom-sheet/src/hooks/useBottomSheetContentContainerStyle.ts:61-80`).
- `ReservationProductSheet.tsx`: its own `BottomSheetModal` with `enableDynamicSizing`; both branches (product,
  age verification) sit in one `<BottomSheetView>` (`:199`) and end with 32 on Android.
- Precedent for the stale-ref pattern: `SendTicketsFlow.tsx:75-80` (`onCloseRef` updated in an effect).
- Precedent for `insets.bottom` as the Android navigation bar: `src/navigation/MainNavigator.tsx:232`.
- Do NOT copy `OnboardingScreen.tsx:83`'s `Math.max(32, bottomInset)`: the plan adds the inset to the existing padding.

## Steps

1. **`BottomSheet.tsx`.**
   - Import `useSafeAreaInsets` from `react-native-safe-area-context`.
   - Above `type BottomSheetProps`, add exactly:
     ```ts
     // Space under a sheet's last control: above the iOS home indicator, and on Android before the inset below.
     const SHEET_BOTTOM_PADDING = Platform.OS === 'ios' ? 48 : 32;

     /** The Android navigation bar's height: the app draws edge to edge, so a sheet adds it under its last control. */
     export const useSheetBottomInset = (): number => {
       const { bottom } = useSafeAreaInsets();
       return Platform.OS === 'android' ? bottom : 0;
     };
     ```
   - In the component, right after `const maxHeight = screenHeight - 64;`:
     `const bottomInset = useSheetBottomInset();` and
     `const bottomPadding = { paddingBottom: SHEET_BOTTOM_PADDING + bottomInset };`
   - Make each branch's style one flattened object with `bottomPadding` last; never a style array of three or more
     entries, which gorhom cuts to its first two (What exists today), so the padding would be lost:
     `contentContainerStyle={StyleSheet.flatten([styles.container, styles.containerScrollable, isCentered && styles.containerCentered, bottomPadding])}`
     on the `BottomSheetScrollView` and
     `style={StyleSheet.flatten([styles.container, isCentered && styles.containerCentered, bottomPadding])}` on the
     `BottomSheetView`. Prettier breaks both over several lines. The scroll branch's centred style, dropped today,
     then applies; no scrollable consumer passes `titleAlign` (`src/components/fields/CountryCodeDropdown.tsx:99-103`,
     `src/components/fields/PicklistField.tsx:73`).
   - Change the scroll threshold to `setScrollEnabled(h > maxHeight)`.
   - Delete `paddingBottom: Platform.OS === 'ios' ? 48 : 32,` from `styles.container`.
2. **`useDismissOnBlur.ts`** (new, `src/screens/OrderDetails/hooks/`), exactly:
   ```ts
   import { useCallback, useEffect, useRef, type RefObject } from 'react';
   import { useFocusEffect } from '@react-navigation/native';
   import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

   /**
    * Dismisses an open sheet when its screen loses focus. Gorhom draws sheets at the app root, so without this a sheet
    * stays over the next screen (a share link opened while Send tickets is open). Only an open sheet is dismissed:
    * dismissing one that is not presented leaves it "dismissing", and its next present() then renders nothing.
    */
   export const useDismissOnBlur = (ref: RefObject<BottomSheetModalMethods | null>, isOpen: boolean): void => {
     const isOpenRef = useRef(isOpen);
     useEffect(() => {
       isOpenRef.current = isOpen;
     }, [isOpen]);
     useFocusEffect(
       useCallback(
         () => () => {
           if (isOpenRef.current) ref.current?.dismiss();
         },
         [ref],
       ),
     );
   };
   ```
3. **`MoreInfoSection.tsx`.**
   - Imports: `useSafeAreaInsets` from `react-native-safe-area-context`; `{ useSheetBottomInset }` from
     `@components/BottomSheet`; `{ useDismissOnBlur }` from `./hooks/useDismissOnBlur`.
   - Replace `const isSwitchingDrawer = useRef(false);` with `const isPresentedRef = useRef(false);`, and right after
     it (before the `if (isLoading)` early return): `const { top } = useSafeAreaInsets();`,
     `const bottomInset = useSheetBottomInset();`, `useDismissOnBlur(actionSheetRef, currentSelected !== null);`
   - Local `onDismiss`: above it the comment
     `// A child's onClose can arrive after the sheet closed; dismissing a closed sheet blocks its next present.`, and
     its first line becomes `if (isPresentedRef.current) actionSheetRef.current?.dismiss();`.
   - `openDrawer`: delete the `if (currentSelected !== null) { isSwitchingDrawer.current = true; }` block; its first
     line becomes `isPresentedRef.current = true;`.
   - The modal's `onDismiss` prop: delete the `if (isSwitchingDrawer.current) { ...; return; }` block; its first line
     becomes `isPresentedRef.current = false;`. No `isSwitchingDrawer` remains in the file.
   - `BottomSheetModal`: add `topInset={top}` and `keyboardBlurBehavior="restore"` (keep every other prop).
   - `BottomSheetScrollView`: add `keyboardShouldPersistTaps="handled"`; change `contentContainerStyle` to
     `{[styles.actionSheetContainer, { paddingBottom: bottomInset }]}`. Leave its `h > screenHeight` threshold alone
     (the plan's Left out says why).
4. **`TicketHolderSheet.tsx`.**
   - Imports: `{ useSheetBottomInset }` from `@components/BottomSheet`; `{ useDismissOnBlur }` from
     `../hooks/useDismissOnBlur`.
   - Below `SHEET_TOP_GAP`: `const FOOTER_BOTTOM_PADDING = Platform.OS === 'ios' ? 32 : 16;`; delete
     `paddingBottom` from `styles.footer`.
   - `useHolderSheetFooter`: `const bottomInset = useSheetBottomInset();` after `useT()`; the footer `View` gets
     `style={[styles.footer, { paddingBottom: FOOTER_BOTTOM_PADDING + bottomInset }]}`; add `bottomInset` to the
     `useCallback` deps.
   - `TicketHolderSheet`: `useDismissOnBlur(modalRef, true);` right after `modalRef` (the provider mounts the sheet
     only while it is targeted, and it presents itself on mount).
   - Sizing (H2). Skip this bullet when the plan's `## Amendments` records that the H2 trial moved H2 out: then keep
     `useMemo`, `snapPoints` and `enableDynamicSizing={false}`. Otherwise delete the `snapPoints` line and drop
     `useMemo` from the React import (its only use goes); on the modal, replace `snapPoints={snapPoints}` and
     `enableDynamicSizing={false}` with `enableDynamicSizing` and `maxDynamicContentSize={screenHeight - SHEET_TOP_GAP}`.
5. **Caps.** In `SendTicketsFlow.tsx` (`maxContainerHeight`), `ExportTickets.tsx` (`maxContainerHeight`) and
   `ReleaseSeat.tsx` (`containerHeight`): import `{ useSheetBottomInset }` from `@components/BottomSheet`, add
   `const bottomInset = useSheetBottomInset();` right after the `useWindowDimensions()` line, and make the cap
   `screenHeight * 0.9 - 24 - bottomInset;`. Extend each cap's comment with "and the navigation bar inset under it".
6. **`ReservationProductSheet.tsx`.** Import `{ useSheetBottomInset }` from `@components/BottomSheet`; add
   `const bottomInset = useSheetBottomInset();` right after `const modalRef = ...`; change `<BottomSheetView>` to
   `<BottomSheetView style={{ paddingBottom: bottomInset }}>`.
7. Run Prettier on every owned file (`npx prettier --write --end-of-line auto <files>`). `BottomSheet.tsx` and
   `MoreInfoSection.tsx` are unformatted at HEAD (two small hunks each); formatting them is expected.

## Tests (binding names)

`__tests__/dismissOnBlur.test.tsx` (main agent's contract, the plan's `### Contract test (exact text)`; you do not edit
it). Its four cases and the mutation that turns each red (each observed red against that exact test text, 2026-11-26;
some mutations turn a second case red too):

- `dismisses an open sheet when its screen loses focus`: remove the `dismiss()` call.
- `leaves a closed sheet alone when its screen loses focus`: drop the `isOpenRef.current` guard.
- `reads whether the sheet is open when the screen loses focus`: close over `isOpen` with deps `[ref]`.
- `does not dismiss a sheet that closes while its screen stays focused`: close over `isOpen` with deps `[ref, isOpen]`.

Run all four mutations against the Done-when command (apply, see red, revert, see green) and record each red and green
line in the report.

## Done when

`npx jest --ci __tests__/dismissOnBlur.test.tsx` prints `Tests:       4 passed, 4 total` (at HEAD the suite fails:
the hook module does not exist).

## Constraints and traps

- The plan's Acceptance blocks 7-15 grade your files. The main agent runs them after you report (plan Phase 1 step 4);
  your one check is the Done-when command, with the mutations in Tests as Red proof. Write the edits so these hold:
  - `test "$(rg -c 'useDismissOnBlur\(actionSheetRef, currentSelected !== null\)|topInset=\{top\}|keyboardBlurBehavior="restore"|keyboardShouldPersistTaps="handled"|\{ paddingBottom: bottomInset \}\]|if \(isPresentedRef\.current\) actionSheetRef\.current\?\.dismiss\(\);|isPresentedRef\.current = (true|false);|isSwitchingDrawer' src/screens/OrderDetails/MoreInfoSection.tsx)" = 8`
  - `test "$(rg -c 'useDismissOnBlur\(modalRef, true\)|maxDynamicContentSize=\{screenHeight - SHEET_TOP_GAP\}|paddingBottom: FOOTER_BOTTOM_PADDING \+ bottomInset' src/screens/OrderDetails/holder/TicketHolderSheet.tsx)" = 3`
  - `rc=0; rg -q 'snapPoints|enableDynamicSizing=\{false\}|contentContainerStyle=' src/screens/OrderDetails/holder/TicketHolderSheet.tsx || rc=$?; test "$rc" -eq 1`
  - When H2 moved out (plan `## Amendments`), the plan's H2-out forms replace the two lines above:
    `test "$(rg -c 'useDismissOnBlur\(modalRef, true\)|paddingBottom: FOOTER_BOTTOM_PADDING \+ bottomInset' src/screens/OrderDetails/holder/TicketHolderSheet.tsx)" = 2`
    and `rc=0; rg -q 'contentContainerStyle=|maxDynamicContentSize' src/screens/OrderDetails/holder/TicketHolderSheet.tsx || rc=$?; test "$rc" -eq 1`.
  - `test "$(rg -c "return Platform\.OS === 'android' \? bottom : 0;|setScrollEnabled\(h > maxHeight\)|\bbottomPadding\b" src/components/BottomSheet.tsx)" = 5`
  - `rc=0; rg -q "h > screenHeight|paddingBottom: Platform\.OS === 'ios' \? 48 : 32" src/components/BottomSheet.tsx || rc=$?; test "$rc" -eq 1`
  - `test "$(rg -l 'screenHeight \* 0\.9 - 24 - bottomInset;' src/screens/OrderDetails | wc -l)" -eq 3`
  - `test "$(rg -l 'const bottomInset = useSheetBottomInset\(\);' src | wc -l)" -eq 7`
  - `rg -q '<BottomSheetView style=\{\{ paddingBottom: bottomInset \}\}>' src/screens/Reservation/ReservationProductSheet.tsx`
  - `test "$(rg -c 'StyleSheet\.flatten\(\[' src/components/BottomSheet.tsx)" = 2`
- Never give the Android keyboard wrapper in `TicketHolderSheet.tsx` a `contentContainerStyle`: composed with one, the
  wrapper's keyboard padding is dropped (→ knowledge:concerns/gorhom-sheet-keyboard-and-footer.md).
- Never close a sheet from `onChange(-1)`: a picker inside a sheet minimizes it (→ knowledge:concerns/gorhom-nested-modal-switch.md).
- Hooks before the early return in `MoreOptionsSection` (`if (isLoading)`), or React's hook order breaks.
- iOS values stay as they are (`useSheetBottomInset` returns 0 there); no Mac is available to check a change.
- Lint and type counts must not rise: `MoreInfoSection.tsx` 4 warnings, `ReleaseSeat.tsx` 1, `ReservationProductSheet.tsx`
  7 (2 errors), the other owned files 0; tsc errors in the owned files 3 (`ExportTickets.tsx` 2, `ReleaseSeat.tsx` 1).
  Fix none of the existing ones (Rule C). An inline style whose value is a variable is not flagged.
- `MoreOptionsSection` is already 107 lines (over the 50-line cap): add only the lines above. Step 3 adds nine lines
  and deletes seven, so the function ends about two lines longer (about 109); do not trim unrelated lines to offset
  it. The split is a separate refactor (recorded by the main agent).
- No new user-facing strings.

## Report

Files changed; the Done-when output verbatim; `Red proof` lines for the four mutations in Tests; assumptions; mistakes
and how you corrected them; anything unresolved. Never stage or commit.
