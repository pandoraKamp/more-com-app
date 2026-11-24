# Bottom sheet text input ref type
> `@gorhom/bottom-sheet` 5.2.14 types `BottomSheetTextInput` as `ForwardRefExoticComponent<BottomSheetTextInputProps & Ref

## BottomSheetTextInput ref is typed as the gesture-handler TextInput component
<!-- meta: status=current confidence=verified scope=ui-sheets last-verified=2026-11-23 -->
`@gorhom/bottom-sheet` 5.2.14 types `BottomSheetTextInput` as `ForwardRefExoticComponent<BottomSheetTextInputProps & RefAttributes<TextInput | undefined>>` (`node_modules/@gorhom/bottom-sheet/lib/typescript/components/bottomSheetTextInput/BottomSheetTextInput.d.ts:4`), but that `TextInput` resolves to react-native-gesture-handler's `TextInput` component type, not React Native's instance type. A `useRef<TextInput | undefined>(undefined)` with RN's `TextInput` passed as `ref` fails TS2322 ("Property '$$typeof' is missing"), and the type the declaration wants has no `focus()`. Found writing `src/screens/OrderDetails/sendTickets/ShareStep.tsx` (S1 of PLAN-share-tickets); the field there takes no ref, so it does not focus itself on an error. A ref that must call `focus()` needs a cast at the call site or a typed wrapper.
