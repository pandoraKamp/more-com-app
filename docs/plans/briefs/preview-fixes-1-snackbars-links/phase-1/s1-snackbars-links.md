# Brief: Subagent 1 — snackbars and links — PLAN-preview-fixes-1-snackbars-links

Plan `docs/plans/PLAN-preview-fixes-1-snackbars-links.md`, row "Subagent 1 — snackbars and links", agent
`software-engineer`.

## Why
Five issues from the 2026-11-25 preview device run, all small edits (the plan's `## Problem` has the evidence):
- H11: the holder snackbar lasts 3000 ms; the share snackbars use 3200.
- S14: on Android 13+ the system shows "Copied." and the app adds its own "Link copied.".
- S15: Order Details snackbars sit at iOS 78; the prototype uses 52 for success and error.
- X3: the snackbar box has a fixed height of 32, so a second line of text is cut off.
- I1: the Android share-link filter lacks `preview.more.com`, so preview share links never open the app.
H1 needs no edit here.

## Files Owned
- `src/constants/toast.ts`
- `src/components/toasts/toastConfig.tsx`
- `src/screens/OrderDetails/holder/useTicketHolderForm.ts`
- `src/screens/OrderDetails/sendTickets/ShareStep.tsx`
- `src/helpers/ticketShareRules.ts`
- `android/app/src/main/AndroidManifest.xml`

## Files Read-Only
- `__tests__/shareRules.test.ts`: the main agent has already added the two `systemConfirmsCopy` cases your helper
  must pass. Read them before writing the helper.
- `src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx`: line 44 is the `visibilityTime: 3200` pattern for H11.
- `src/helpers/permissions.ts`: line 233 is the in-repo `Platform.Version >= 33` precedent.
- Do not edit: `__tests__/shareRules.test.ts` (main agent), the five Profile screens that mount `<Toast>` (H1 is no
  change), `App.tsx`, any other entry in `src/constants/toast.ts` than the two named below.

## What exists today
- `src/constants/toast.ts`: `OrderDetailsToastTypes` has two entries, `[TOAST_TYPES.SUCCESS]` (`:58-63`) and
  `[TOAST_TYPES.ERROR]` (`:64-70`), each with `topOffset: Platform.select({ ios: 78, android: 50 })` (`:61`, `:68`).
  The other groups (`ProfileToastTypes` iOS 20, `SettingsToastTypes`, `HomeToastTypes`, `SearchToastTypes` iOS 84)
  stay as they are.
- `src/components/toasts/toastConfig.tsx`: `styles.container` (`:49-57`) has `height: 32` (`:56`); `styles.title`
  (`:58-62`) has font family, size and colour. The success and error renderers put one `<Text>` in that box (`:18`,
  `:30`). The file also has four eslint problems and one tsc error that this row does not touch: unused imports
  `MoreIcons`, `Spacer`, `IconButton` (`:1,2,6`), an inline style on the `info` renderer (`:37`), and an untyped `t`
  (`:8`, TS7006). Rule C keeps the edit surgical; the main agent records them in `concerns.md` (Phase 2).
- `src/screens/OrderDetails/holder/useTicketHolderForm.ts:249`:
  `Toast.show({ ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS], text1: t('Details saved. Your ticket is ready.') });`
- `src/screens/OrderDetails/sendTickets/ShareStep.tsx` (371 lines): imports at `:2` (`StyleSheet, Text, View` from
  `react-native`) and `:18` (`checkShareEmail, emailErrorFor` from `../../../helpers/ticketShareRules`). In
  `useLinkShare.copy`, `Clipboard.setString(url);` then
  `Toast.show({ ...SUCCESS_TOAST, text1: t('Link copied.') });` (`:106-107`), then `onClose();`.
- `src/helpers/ticketShareRules.ts` (84 lines): pure share-flow rules; it imports nothing from `react-native`. Mirror
  its one-line arrow exports with a doc comment where the rule is not obvious.
- `android/app/src/main/AndroidManifest.xml:202-211`: the "shared-ticket invites" `autoVerify` filter with four
  `<data>` lines (`more.com` and `www.more.com`, `/share/.*` and `/../share/.*`). The venue, artist, order-details and
  user-account filters above and below list `preview.more.com` the same way (for example `:162-163`).

## Steps
1. `src/constants/toast.ts`: in both `OrderDetailsToastTypes` entries change `ios: 78` to `ios: 52`. Nothing else.
2. `src/components/toasts/toastConfig.tsx`: in `styles.container` replace `height: 32,` with `minHeight: 32,`; in
   `styles.title` add `textAlign: 'center',` as its last property. Nothing else.
3. `src/screens/OrderDetails/holder/useTicketHolderForm.ts:249`: add `visibilityTime: 3200` to the `Toast.show`
   object, after `text1`. Let Prettier wrap the call (print width 120).
4. `src/helpers/ticketShareRules.ts`: append
   ```ts
   /** Android 13 (API 33) and later confirm every copy themselves, so the app adds no snackbar of its own (S14). */
   export const systemConfirmsCopy = (os: string, version: number | string): boolean =>
     os === 'android' && Number(version) >= 33;
   ```
5. `src/screens/OrderDetails/sendTickets/ShareStep.tsx`: add `Platform` to the `react-native` import and
   `systemConfirmsCopy` to the `ticketShareRules` import. Wrap the "Link copied." toast, exactly:
   ```ts
   Clipboard.setString(url);
   if (!systemConfirmsCopy(Platform.OS, Platform.Version)) {
     Toast.show({ ...SUCCESS_TOAST, text1: t('Link copied.') });
   }
   onClose();
   ```
6. `android/app/src/main/AndroidManifest.xml`: in the shared-ticket filter, after the
   `www.more.com` `/../share/.*` line, add, with the same indentation:
   ```xml
   <data android:scheme="https" android:host="preview.more.com" android:pathPattern="/share/.*" />
   <data android:scheme="https" android:host="preview.more.com" android:pathPattern="/../share/.*" />
   ```

## Tests (binding names)
`__tests__/shareRules.test.ts`, `describe('systemConfirmsCopy')`, written by the main agent and red before you start:
- `is true on Android 13 (API 33) and later`: turns red if the helper uses `> 33`.
- `is false before Android 13 and on iOS`: turns red with `>= 32`, or without the `os === 'android'` check.
Do not add, rename or edit tests. Red proof: after step 4, change `>= 33` to `>= 32`, run the check (one failure),
revert, run it again (green); report both lines.

## Done when
`npx jest --ci __tests__/shareRules.test.ts` prints `Tests:       11 passed, 11 total` (9 at HEAD plus the two cases
above). Run it once, from the repo root, after step 6.

## Constraints and traps
- The plan's Acceptance greps read your edits verbatim; run them yourself before reporting:
  - `rg -U -q "if \(!systemConfirmsCopy\(Platform\.OS, Platform\.Version\)\) \{\s*Toast\.show\(\{ \.\.\.SUCCESS_TOAST, text1: t\('Link copied\.'\) \}\);" src/screens/OrderDetails/sendTickets/ShareStep.tsx`
  - `rg -U -q "Details saved\. Your ticket is ready\.'\),\s*visibilityTime: 3200" src/screens/OrderDetails/holder/useTicketHolderForm.ts`
  - `test "$(rg -c 'ios: 52, android: 50' src/constants/toast.ts)" = 2`, and `rg -q "ios: 78" src/constants/toast.ts` finds nothing
  - `rg -q "minHeight: 32," src/components/toasts/toastConfig.tsx`, `rg -q "textAlign: 'center'" src/components/toasts/toastConfig.tsx`, and `rg -q "^\s*height: 32," src/components/toasts/toastConfig.tsx` finds nothing
  - `test "$(rg -c 'android:host="preview\.more\.com" android:pathPattern="/(\.\./)?share/\.\*"' android/app/src/main/AndroidManifest.xml)" = 2`
- Files are checked out with CRLF (`core.autocrlf=true`); Prettier runs with `--end-of-line auto`
  (→ knowledge:concerns/prettier-crlf-windows.md). Keep CRLF.
- `tsc` has one known error in your files (`toastConfig.tsx(8,32)`, TS7006, untyped `t`) and eslint four problems in
  `toastConfig.tsx`. The gate holds both counts: do not fix them and do not add any. `tsc` also checks `__tests__`.
- `ShareStep.tsx` grows from 371 to about 374 lines; the cap is 400.
- `Platform.Version` is a number on Android and a string on iOS; the helper takes both. Do not read `Platform` inside
  the helper: the tests call it with plain values.
- Do not touch the toast hosts, `ProfileToastTypes`, or any other offset.
- Never stage or commit; never edit the plan or this brief; run only the one check above plus the greps.

## Report
Files changed; the Done-when output verbatim; the grep results; `Red proof` for each test above (the red line from
the `>= 32` mutation and the green line after the revert); assumptions; mistakes and how you corrected them; anything
unresolved.
