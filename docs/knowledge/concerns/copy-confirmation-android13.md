# Copy confirmations on Android 13+
> App copy snackbars that duplicate the system clipboard confirmation on API 33+; systemConfirmsCopy is the guard

## StreamingSection access-code copy still shows a second "Copied" on Android 13+ (S14 fixed only Copy link)
<!-- meta: status=current confidence=verified scope=copy-confirmation-android13 last-verified=2026-11-25 -->
`src/screens/OrderDetails/StreamingSection.tsx:27-36` (`copyToClipboard`) copies the streaming access code and always shows the app's own "Copied" snackbar. On Android 13+ (API 33) the system also shows "Copied." for every clipboard write, so users see two confirmations, as Copy link did before S14. `PLAN-preview-fixes-1-snackbars-links` fixed only Copy link, by guarding its snackbar with `systemConfirmsCopy(Platform.OS, Platform.Version)` (`src/helpers/ticketShareRules.ts:86-88`, used at `src/screens/OrderDetails/sendTickets/ShareStep.tsx:107`); the same guard would fit here. Found by code review on 2026-11-25, not device-checked (inferred from the S14 device proof: the system "Copied." showed on API 37 for the share link).
