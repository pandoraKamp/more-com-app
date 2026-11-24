# Sign out sequence copies
> The sign-out sequence (delete the FCM token, `logout()`, clear cookies, `queryClient.clear()`, `resetUserStore()`, `setN

## The sign-out sequence is copied in SignOutButton, DeleteScreen and the share accept screen
<!-- meta: status=current confidence=verified scope=auth last-verified=2026-11-23 -->
The sign-out sequence (delete the FCM token, `logout()`, clear cookies, `queryClient.clear()`, `resetUserStore()`, `setNotificationId(undefined)`, `resetFavourites()`, `clearUserData()`) lives in two full copies, `src/screens/Profile/SignOutButton.tsx:37-59` and `useShareSignOut` in `src/screens/ShareInvite/useShareInvite.ts` (the share accept screen's "Almost there" Sign out, which skips the confirm), plus a variant without the FCM step in `src/screens/Profile/AccountSettings/DeleteScreen.tsx:38-60`. A change to what sign-out clears must touch all three; extracting one shared hook is the fix. `useNotificationsStore` types `notificationId` as `string` (`src/store/useNotificationsStore.ts:27-28`) though it starts as `null` (`:53`) and every sign-out clears it with `undefined`, so a typed caller needs a cast (`useShareSignOut` carries one with a comment).
