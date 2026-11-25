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
