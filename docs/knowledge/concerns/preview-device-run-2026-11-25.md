# Preview device run 2026 11 25
> Seen on the Samsung `RFGL517Q14Y`, preview debug build of `c5a7c8d1`, 2026-11-25:

## Share and holder sheets on Android: no bottom inset, Back pops Order Details, sheet left over another tab
<!-- meta: status=current confidence=verified scope=share-tickets last-verified=2026-11-25 -->
Seen on the Samsung `RFGL517Q14Y`, preview debug build of `c5a7c8d1`, 2026-11-25:
- **No bottom inset:** the last control of the holder sheet (`src/screens/OrderDetails/holder/TicketHolderSheet.tsx`, "Save and get ticket"), the Send tickets steps (`src/screens/OrderDetails/sendTickets/`), the cancel-share confirm and the share-invite sheets sits under the Android 3-button navigation bar; the nav icons are drawn over the button.
- **Hardware Back:** one Back on any Order Details bottom sheet (Manage, Send tickets, holder sheet) closes the sheet and also pops Order Details to the Orders list. The pre-existing Manage sheet does the same, so the cause predates these features.
- **Sheet left over another tab:** with the Send tickets step-3 sheet open, a `/share/<token>` link switches to the Home tab, but the sheet (a `BottomSheetModal` from Order Details in the Orders tab) stays drawn on top of the share-invite screen; Back and drag do not dismiss it, only a JS reload does.
- **Keyboard:** after the keyboard opens in step 3 the sheet expands to full height and stays there after the keyboard closes, with its title under the status bar; the first tap on "Share" with the keyboard open only dismisses the keyboard.

## Preview share links skip the app, and preview www re-accepts an accepted link
<!-- meta: status=current confidence=verified scope=share-tickets last-verified=2026-11-25 -->
- **Preview links never reach the app:** preview www builds share links as `https://preview.more.com/en/share/<64 hex>`, but the share intent filter in `android/app/src/main/AndroidManifest.xml:207-210` lists only `more.com` and `www.more.com` (the `/tickets` filters do list `preview.more.com`). `am start -d <preview link> -p com.more.morecom` fails with "unable to resolve Intent"; the same token as `https://more.com/en/share/<token>` works. `linking.js` already has the `https://preview.more.com` prefix.
- **Re-accept is by design (owner, 2026-11-25):** after a link share was accepted (`orders.TicketShare.Status = 'A'`), `GET _api/ticket-shares/invite/current` for the same account answers `{"state":"canAccept",...}` and a second `POST .../invite/current/accept` answers 200 with the same `shareId`. The app then shows Accept again. This is intended, not a defect; `PLAN-share-tickets.md` P8's "a second link after acceptance: no longer active" does not hold for the accepting account.
- Test data: share rows live in `VivaTicketsV2.orders.TicketShare` / `orders.TicketShareTicket` (Status A, P, C, S; times UTC). Kiosk Test is play 131952 / event 961087; its after-purchase switch is in Teller → Εκδηλώσεις → Kiosk Test → "Στοιχεία Εισιτηρίου". The checkbox holder field's title really is "?????" (owner, 2026-11-25), not an encoding bug.


## Toast.show goes to the host that rendered last; a frozen tab drops its hosts, so the Profile hosts do not explain H1
<!-- meta: status=current confidence=verified scope=toast-host last-verified=2026-11-25 -->
react-native-toast-message 2.3.3 sends `Toast.show` to the last entry of a module-level `refs` list (`getRef`, `node_modules/react-native-toast-message/lib/src/Toast.js:78-85`). A host joins that list on every render, not only on mount: `ToastRoot` calls `useImperativeHandle` with no deps array (`Toast.js:11-14`), and `useToast` rebuilds `show` every render because `initialOptions` is a new object each time (`useToast.js:32,51,79`). Each re-render calls the host's `setRef(null)` and then `setRef(handle)`, which moves it to the end. So the active host is the one that rendered most recently.

Hosts in an unfocused tab never receive toasts. The tab navigator sets `freezeOnBlur: true` (`src/navigation/MainNavigator.tsx:228`), and bottom-tabs 6.6.1 passes `activityState={visible ? 2 : 0}` (`node_modules/@react-navigation/bottom-tabs/src/views/ScreenFallback.tsx:39`). A frozen tab suspends, React runs its layout-effect cleanups, and its hosts call `setRef(null)` and leave the list. (The native-stack freeze is a separate no-op; → knowledge:concerns/native-stack-freeze-on-blur-noop.md.)

Device proof on the Samsung `RFGL517Q14Y`, debug build of `8377fdde`, 2026-11-25:
- With Profile → Account Settings open (its own `<Toast>`, `src/screens/Profile/AccountSettings/SettingsLandingScreen.tsx:55`) and a `morecom://orders` link (no remount: no `fetchAndActivate` or `banner_view` in logcat), Copy link on a Kiosk Test order still showed "Link copied." at the App host's 50dp.
- The language toast fired by `SelectLanguage`, which has its own host, rendered at 50dp, the App host's position, not at its own host's `insets.top + 50`. `App` re-rendered on the locale change and took the toast.
- A real holder save (order 5305818380, ticket 4) showed "Details saved. Your ticket is ready." after a save of about 4 s.

So the five Profile-screen hosts do not explain issue H1 (the missing holder snackbar), and H1 did not reproduce. A host can still take a toast while it is mounted, not frozen and the latest to render, for example a lower screen in a focused native stack.

## Snackbars have a fixed height of 32 and no line limit, so a two-line text loses its second line (long Greek at 360dp)
<!-- meta: status=current confidence=verified scope=toast-host last-verified=2026-11-25 -->
The snackbar box in `src/components/toasts/toastConfig.tsx` (`styles.container`) has a fixed `height: 32`, no side margin, and its `Text` has no `numberOfLines`. Text that needs two lines wraps, and the second line falls outside the 32dp box. Measured on the Samsung `RFGL517Q14Y` (caption 14, font scale 1.0) by calling the real `Toast.show` with `OrderDetailsToastTypes` through the Metro debugger, 2026-11-25:
- At 384dp width, the longest Greek translations fit on one line: "Το εισιτήριο προστέθηκε με επιτυχία στο Πορτοφόλι." (50 chars) and "Κάτι πήγε λάθος. Παρακαλούμε προσπαθήστε ξανά." (46 chars). The untranslated "No writable calendar found. Please ensure your calendar is synced." (66 chars) loses its second line.
- At 360dp (`adb shell wm density 480`, then `wm density reset`), the 50-char Greek one loses "Πορτοφόλι." and the 46-char one just fits.
- None of the share or holder snackbar strings has a Greek translation yet; `tx.translate` returns the English source. The prototype's Greek copy has "Τα στοιχεία αποθηκεύτηκαν. Το εισιτήριό σου είναι έτοιμο." (57 chars, `docs/design/prototype.html:886`).
- The prototype snackbar is one line with an ellipsis, `max-width: calc(100% - 32px)`, 32 high, and `top: 52px` in the app frame (`docs/design/prototype.html:517,617`).
