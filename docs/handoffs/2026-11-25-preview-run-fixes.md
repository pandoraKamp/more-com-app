# Handoff: fix the 2026-11-25 preview-run issues in five batches

Written 2026-11-25 on `release/1.6.0` at `8377fdde`. Each batch runs in its own conversation, in the order below.
`file:line` refs were read at `c1b821ba`; they drift, so anchor every edit by symbol and re-read before editing.

## Read first

- Owner rulings: `docs/knowledge/patterns/design-source-precedence.md` (labels, lock box, banner, wording, scope).
- What the device run saw: `docs/knowledge/concerns/preview-device-run-2026-11-25.md` (sheets, links, toast host).
- Design reference: `docs/design/prototype.html` first. Figma file `NygfMfTust1UWs30vX3qgU`, node `9127-13349`,
  only where the prototype is silent or ambiguous. Where the owner ruled otherwise, the ruling wins.
- Repo gates (tsc, eslint, jest) are red repo-wide at HEAD: scope each gate to the files the batch writes
  (→ knowledge:concerns.md, "All three repo gates…").

## Batch status

| Batch | Issues | Pressure | Status |
|---|---|---|---|
| 1. Snackbars and preview share links | H1, H11, S14, S15, X3, I1 | No: `/plan-review` only. Small changes; the Profile-`Modal` toast risk is named below and the device check covers it. | done 2026-11-25: `docs/plans/PLAN-preview-fixes-1-snackbars-links.md`. Device-checked: S14, I1, X3. Grep only: H11 (no unsaved ticket left; batch 3's save times it), S15 (iOS, no Mac). H1 not reproduced, no change. |
| 2. Sheet behaviour | X1, S1, S2, S3, H2 | Yes: `/plan-review`, then `/pressure`. S1's close-on-blur must not drop a guest who signs in from Send tickets (`useAuthStore.getState().login()`, `SendTicketsFlow.tsx:113-114`); X1 changes `BottomSheet.tsx` for about 40 screens; S2 and S3 touch the gorhom keyboard behaviour (`adjustNothing`). | done 2026-11-26: `docs/plans/PLAN-preview-fixes-2-sheets.md` (results in its notes). Device-checked: X1, S1, S2, S3, the Manage-sheet late-close guard. **H2 still open:** the trial put the focused holder field under the keyboard when the sheet fits its content, so H2 waits for the Android keyboard-avoidance work (→ knowledge:concerns/gorhom-sheet-keyboard-and-footer.md). iOS not checked. Pending-holder order for batches 3-4: Kiosk Test **7687682710** (4 tickets, none saved). |
| 3. Ticket card, labels and holder card | S4, S5, H7, H8, H5, H6, H10, H4, O1 | Yes: `/plan-review`, then `/pressure`. New options on three shared components with users outside these features: `ItemCard` (`ProductCard`), `ItemCarousel` (`ProductCarousel`), `TicketFormField` (Reservation checkout, `ReservationTicketInformation.tsx`). H10 depends on the carousel rebuild and its counter. | done 2026-11-27: `docs/plans/PLAN-preview-fixes-3-ticket-card.md` (results in its notes). Device-checked: S4, S5, H7, H8, H5, H6 (both banners), H4, O1, H10 (save, refresh from ticket 4, Back from the event page). Not on the device: the save snackbar (save over 18 s), the Reservation's "Invalid email address" (preview Teller's holder tab answers 500), products, iOS. 7687682710 was filled outside the app on 26 Nov; **pending tickets for batch 4:** Kiosk Test **3565554037** tickets 1 and 4 (ticket 3 pending-shared to B, ticket 2 saved) and 5436580554 ticket 2. Transifex push not done: ask the owner. |
| 4. Send tickets layout | S6, S7, S8, S9, S10, S11 | No: `/plan-review` only. Layout values in files only these features use. | done 2026-11-30: `docs/plans/PLAN-preview-fixes-4-send-tickets.md` (results in its notes). Device-checked: S6, S7, S8, S9, S10 (cancel and re-share), S11 (signed out, preview order link), E1-E5, the header pill unchanged. Not on the device: iOS. Found: email shares expire after 48 h (batch 3's share of ticket 3 had expired, so it was re-shared before BEFORE; → knowledge:concerns/kiosk-test-data.md); signing in from the guest step lands on the Orders list with no continuation, unlike D6 (pre-existing, not fixed; → knowledge:concerns/preview-device-run-2026-11-25.md). **For batch 5:** 3565554037 ticket 3 has a pending email share to account B (`195f7768…`, expires **2026-12-02 07:37 UTC**; re-share after that); B's mailbox holds its "Almost there" link. I4 takes `assets/images/login_3d.png` at 96, as the guest step does. Account A is signed in on the Samsung. |
| 5. Accept screen and Orders list | I2, I3, I4, I5, R3, R4 | No: `/plan-review` only. Layout values in files only these features use (R3's `OrderDetails.tsx` serves every order: the owner chose shared orders only). | done 2026-11-30: `docs/plans/PLAN-preview-fixes-5-accept-screen.md` (results in its notes). Device-checked: I2 (guest, B, C), I3, I4, I5 (owner, inactive, "Almost there"), R3's count alignment (A's own header unchanged), R4. Not on the device: R3's "…" ("Shared by George M." fits even at density 600), iOS. Open, not checked: the accept page has no scroll, so a 360×640dp screen or a large font may hide its buttons (→ knowledge:concerns/share-invite-page-no-scroll.md). Data left: 3565554037 ticket 2 has a pending email share to B (`96977106…`, expires 2026-12-02 10:32 UTC), ticket 3 still `195f7768…` (expires 07:37 UTC). Account A is signed in on the Samsung. |

After batch 5: the owner's separate handoff for H9 (share recipients filling in holder details).

Why this order: batch 1 is small and makes later checks trustworthy (snackbars reach the screen, preview links open
the app). Batch 2 fixes the sheet containers before batches 3 and 4 judge layouts inside them. Batches 3 to 5 are the
design differences, most visible first.

## Batch 1: snackbars and preview share links

No purchase needed.

| # | Issue | Fix | Where |
|---|---|---|---|
| H1 | No "Details saved. Your ticket is ready." snackbar after a 204 save (seen once). **Not reproduced, no change (2026-11-25):** a real save showed it, and the Profile-host cause was disproved (→ knowledge:concerns/preview-device-run-2026-11-25.md). | Reproduce first: open Profile → Settings, go to Orders, Send tickets → Copy link; "Link copied." missing confirms it. Then remove the five Profile-screen `<Toast>` hosts so every toast reaches the app-level host (`App.tsx:92`). Check each Profile screen's own toasts still show, including any shown while a `Modal` is open. | `MyProfile/index.tsx:283`, `AccountSettings/SettingsLandingScreen.tsx:55`, `ChangePassword.tsx:93`, `DeleteScreen.tsx:91`, `Settings/SelectLanguage.tsx:104`; mechanism in `node_modules/react-native-toast-message/lib/src/Toast.js:78-88` |
| H11 | Holder snackbar lasts 3000 ms; share snackbars and the prototype use 3200. | Pass `visibilityTime: 3200`, as `CancelShareConfirm.tsx:44` does. | `holder/useTicketHolderForm.ts:249` |
| S14 | Android 13+ shows the system "Copied." next to the app's "Link copied.". | Skip the app's own toast on Android 13 (API 33) and later. | `sendTickets/ShareStep.tsx:106-107` |
| S15 | iOS snackbar sits 84 from the top; prototype 52 (Android already 50). | Set the iOS offset to 52. Code-only here: no Mac. Say so in the report. | `src/constants/toast.ts:61` |
| X3 | Long snackbars (Greek) may be cut off. | Check first with a long Greek snackbar on the device. Fix only if cut: fixed height 32, no line limit. | `toastConfig.tsx:18,56` |
| I1 | `preview.more.com/…/share/…` links never open the app. | Add the two `preview.more.com` lines (`/share/.*`, `/../share/.*`) to the share filter in the main manifest, like every other filter there. | `android/app/src/main/AndroidManifest.xml:202-211` |

Device check: the H1 probe passes after the fix; a real `https://preview.more.com/en/share/<token>` opens the app via
`adb shell am start -a android.intent.action.VIEW -d "<link>" -p com.more.morecom`.

## Batch 2: sheet behaviour

Needs a Kiosk Test order with tickets still missing holder details. Buy 4 tickets once at the start of this batch (the
owner enters the CVV) and save none of them here: batches 3 and 4 need pending tickets too.

| # | Issue | Fix | Where |
|---|---|---|---|
| X1 | The last control of every sheet sits under the Android navigation bar. | Add the bottom safe-area inset to the sheets. The shared `BottomSheet.tsx` serves about 40 screens: check a Reservation sheet and one Home or Profile sheet for regressions. | `src/components/BottomSheet.tsx`, `holder/TicketHolderSheet.tsx`, `OrderDetails/MoreInfoSection.tsx` (both use `BottomSheetModal` directly), share-invite sheets |
| S1 | A share link opened while Send tickets is open leaves the sheet drawn over the accept screen; only a reload clears it. | Close Order Details' sheets when the screen loses focus. | `OrderDetailsScreen.tsx`, `MoreInfoSection.tsx`, `holder/HolderSheetProvider.tsx` |
| S2 | Step 3: after the keyboard opens the sheet stays full height with its title under the status bar. | See → knowledge:concerns/gorhom-sheet-keyboard-and-footer.md first (`adjustNothing` at `AndroidManifest.xml:43`). | `BottomSheet.tsx` keyboard props, `sendTickets/ShareStep.tsx` |
| S3 | Step 3: the first tap on "Share" with the keyboard open only closes the keyboard. | Let taps through while the keyboard is open. | `sendTickets/ShareStep.tsx` |
| H2 | The holder sheet always fills the screen height; the prototype sheet fits its content. | Size to content, capped at the screen. | `holder/TicketHolderSheet.tsx` (`SHEET_TOP_GAP`) |

Device check: every Send tickets step, the cancel confirm, the Manage sheet, the holder sheet and the accept-screen
sheets show their last control above the navigation bar; S1 repro (create a link with Copy link, open it with the adb
command while step 3 is open) no longer leaves the sheet behind.

## Batch 3: ticket card, labels and holder card

Owner rulings apply (→ knowledge:patterns/design-source-precedence.md). Needs: one ticket with a pending share, one
with an accepted share, two or more missing holder details (the batch 2 order).

| # | Issue | Fix | Where |
|---|---|---|---|
| S4 | "Shared, not accepted yet" is plain teal text. | Pill: background `#e6fdff`, text `#00616b`. | `ShareLabel.tsx:23-27,43-48` |
| S5, H7 | Only accepted shares get a card border. | Border in the label's colour: accepted `#01e6ff`, pending share `#e6fdff`, holder missing `#fee7c4`. Turn the boolean `isHighlighted` into a colour. | `ItemCard.tsx:64-67`, `TicketCarousel.tsx:59` |
| H8 | "Holder details needed" tag: padding 2/8, wraps. | Padding 4/8, one line, ending in "…". | `TicketTitle.tsx:46,145` |
| H5 | Lock area has no box; the button sits outside. | Bordered box `#edf1f6`, radius 8, padding 24/16/16, "Fill in details" inside. Keep `body2` text. | `holder/HolderLockedBox.tsx:30-34,59-70` |
| H6 | Banner uses Figma's `#fff4e5` / `#f5c26b`, padding 12/16, gap 4. | `#fff7ec` (theme orange 50), border `#fcb041` (orange 500), padding 16, gap 8, title `#0d0c1c`. Keep `body2` text. | `WarningBanner.tsx:6-7,22-34` |
| H10 | After a holder save the carousel rebuilds at ticket 1. | Remember the saved ticket and start the rebuilt carousel there: add a start-position option to the shared `ItemCarousel.tsx` (the products carousel keeps starting at the first item). The "Ticket X of Y" counter must match. Accepted risk in `PLAN-ticket-holder-after-purchase.md:100-101`, now fixed. | `TicketCarousel.tsx`, `src/components/ItemCarousel.tsx` |
| H4 | Holder sheet says "Invalid email address". | "Enter a valid email address." (already translated, `ShareStep.tsx:117`). Keep the re-check while typing. The Reservation keeps "Invalid email address": give `TicketFormField` a message option, defaulting to today's. | `Reservation/TicketFormField.tsx:58`, `holder/useTicketHolderForm.ts:67`, `holder/TicketHolderSheet.tsx` |
| O1 | Row label "Full Name". | "Full name". | `TicketDetails.tsx:74` |

Also: note in `docs/plans/DESIGN-share-tickets.md` D7 that the owner's 2026-11-25 ruling replaces its pending-label and
border choice. New strings need a Transifex push: ask the owner before `yarn tx-push`.

Device check: each label and border state; save ticket 2 of the order: the carousel stays on ticket 2 and "Details
saved. Your ticket is ready." shows (re-checks H1 on a real save); invalid email in the holder sheet; the Reservation
checkout still says "Invalid email address"; the products carousel still starts at the first item.

## Batch 4: Send tickets layout

Needs a completed Kiosk Test order with ready tickets, plus one pending ticket for S6.

| # | Issue | Fix | Where |
|---|---|---|---|
| S6 | Step 2 rows missing holder details have no "Holder details needed" pill. | Add the pill, same style as H8. | `sendTickets/SelectTicketRow.tsx:49-56` |
| S7 | Step 2: divider after the last row, no footer top border, checkbox 20. | No last divider, footer top border, checkbox 24. | `SelectTicketRow.tsx:43,67-69`, `SelectStep.tsx:101-103` |
| S8 | Step 1: title too large, grey description, title gap 4, disabled Transfer card has no arrow. | Match the prototype (gap 8, dark description, arrow). | `MethodStep.tsx:21,72,75` |
| S9 | Step 3: field-to-button gap, intro gap, "or" margins and colour (`#696781` vs `#a8abaf`), grey description, error top margin. | Match the prototype. | `ShareStep.tsx:212,260,287,338,356,365` |
| S10 | Cancel confirm puts "No" and "Yes, cancel" side by side. | Stack full width, "Yes, cancel" on top, gap 8. | `CancelShareConfirm.tsx:58-67` |
| S11 | Signed-out step has no 96px 3D image; text not a heading. | Add the image and heading style. | `SendTicketsFlow.tsx:123-137` |

Device check: steps 1 to 3 signed in and signed out, the cancel confirm, step 2 with a pending ticket.

## Batch 5: accept screen and Orders list

Needs share links: a link share (Copy link) and an email share to account B, whose email holds the "Almost there" link
(the owner forwards it or reads it out).

| # | Issue | Fix | Where |
|---|---|---|---|
| I2 | No 84×84 3D tickets image above the title; content centred vertically. | Add the image, anchor content to the top. | `ShareInviteScreen.tsx:86-103,343-347` |
| I3 | Signed in as another account, the title is "Tickets waiting for you"; the prototype uses it only for transfers. | Use the prototype's share title for that state. | `ShareInviteScreen.tsx:92` |
| I4 | Guest sign-in sheet image 84 (prototype 96); text regular 16 instead of a bold 18/22 heading. | Match the prototype. | `ShareInviteScreen.tsx:42-43` |
| I5 | Notice icon is a filled orange triangle 48 instead of an outline icon 40; "Almost there" has no icon. | Match the prototype. | `ShareInviteNotice.tsx:28`, `ShareInviteScreen.tsx:59` |
| R3 | "Shared by" pill wraps; ticket count centred. | One line ending in "…"; count aligned to the bottom. | `OrderDetails.tsx:91,214` |
| R4 | Orders-list pill 14px, gap 4. | 12/15, gap 6. | `OrderHeader.tsx:30,125` |

Device check: the accept screen as guest, as the owner, and as another account; "Almost there"; the recipient's
Orders list row with account B (account C has no mobile number, so its Orders list is blocked: R1, out of scope).

## Out of scope (owner, 2026-11-25)

H3 (keep "ready"), H9 (owner's later handoff), R2 (recipient Manage row stays), X2 (Back on a sheet leaves Order
Details), S13 (Manage menu items stay), S12 (Manage row spacing stays), R1 (no mobile number blocks Orders), O2
(debug-only "Response too large" error).

## Test setup

- Device: Samsung `RFGL517Q14Y`, preview debug build installed. `yarn android` fails on this machine; from
  PowerShell in `android/`: `$env:ANDROID_SERIAL='RFGL517Q14Y'; .\gradlew.bat app:installDebug -x lint -PreactNativeDevServerPort=8081`.
  Metro: `npx react-native start`; then `adb reverse tcp:8081 tcp:8081`.
- `.env` points at preview: the owner's local edit. Never stage it.
- Links: the debug build is not domain-verified, so open links with
  `adb shell am start -a android.intent.action.VIEW -d "<link>" -p com.more.morecom`. Until I1 lands, swap
  `preview.more.com` for `more.com` in a share link (preview and production share one database).
- Event: Kiosk Test, https://www.more.com/gr-el/tickets/cinema/kiosk-test/ (play 131952, event 961087). Holder
  "after purchase" is on: preview Teller → Εκδηλώσεις → Kiosk Test → tab "Στοιχεία Εισιτηρίου". The checkbox holder
  field's title really is "?????".
- Database: read-only via the `prod-incident` skill. Shares: `VivaTicketsV2.orders.TicketShare` (Status A, P, C, S;
  UTC) and `orders.TicketShareTicket`.
- Accounts: A is the owner, B and C are recipients; C has no mobile number. The owner gives the addresses and
  passwords in the conversation, never in a file.
- Gotchas:
  - Hardware Back on an Order Details sheet also leaves Order Details (X2): close sheets by tapping outside.
  - A sheet stuck over another tab clears with `curl -X POST http://localhost:8081/reload`.
  - uiautomator dumps need `PYTHONIOENCODING=utf-8` (Greek text).
  - Sign-in may skip to "Welcome back!" with the last email: switch accounts step by step.
  - Scripted tab-bar taps in a debug build can hit LogBox toasts (→ knowledge:mistakes/tab-press-resets-confound-probes.md).
