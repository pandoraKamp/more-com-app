# Gorhom nested modal switch
> `@gorhom/bottom-sheet` 5.2.14 defaults `stackBehavior` to `'switch'` (`node_modules/@gorhom/bottom-sheet/src/components/

## Nested gorhom modals minimize the parent and fire onChange(-1), not onDismiss
<!-- meta: status=current confidence=verified scope=ui-sheets last-verified=2026-11-22 -->
`@gorhom/bottom-sheet` 5.2.14 defaults `stackBehavior` to `'switch'` (`node_modules/@gorhom/bottom-sheet/src/components/bottomSheetModal/constants.ts:1`): presenting a second `BottomSheetModal` minimizes the one already shown (`BottomSheetModalProvider.tsx:80-81`). Minimizing fires the lower sheet's `onChange(-1)` (`BottomSheetModal.tsx:436-439`) but not its `onDismiss` (`:130`, only on a real dismiss). The app's pickers (`PicklistField`, `CountryCodeDropdown`) open their own modal through `src/components/BottomSheet.tsx`, so any sheet that hosts those fields must tear down its state in `onDismiss`, never on `onChange(-1)`, or a picker open wipes it. The same version also defaults `enableDynamicSizing` to `true` (`src/components/bottomSheet/constants.ts:15`), so a fixed-height sheet needs `enableDynamicSizing={false}` next to its `snapPoints`.
