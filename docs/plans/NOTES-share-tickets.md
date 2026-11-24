# Notes: share tickets (evidence for PLAN-share-tickets)

Evidence no executor needs to act on, kept for review. Measured 2026-11-23 unless a line says otherwise.

## Your answers (2026-11-23)
- Share errors: "Inline, as handoff (Recommended)".
- Step 1: "Handoff (Recommended)": no "Recommended" tag, Transfer disabled with "Coming soon".
- Recipient PDF: "Manage row, PDF only".
- Branch base: "Stay on 4dd29485". The ticket-holder feature on `release/1.6.0` (`777b7567`) stays out of this branch.
- Flag: "One flag, default off (Recommended)". Superseded by the second set below ("Default true").
- Empty names: "Mirror the web (Recommended)".
- Scope: "Scope confirmed (Recommended)".

Second set, after the two pressure rounds (2026-11-23):
1. Accept-success navigation: "Key-preserving reset" (D12, S3 steps 7 and 9).
2. iOS sheets under the transparent modal: "Own sheet host" (D12, S3 step 7).
3. In-flight poll overwrite: "Write-time guard" (D8, S2 step 6). Folded with one addition, see "Owner-answer folds".
4. iOS dead ends: "Keep Back to homepage" (D12, S3 step 7).
5. Accepted card border: "ItemCard prop" (D7, S1 step 4).
6. No mobile number: "Known limit for now" (plan Left out and Out of scope).
7. Phase 2 coverage: "Say so in the plan" (plan O4 and Proof).
8. Flag default: "Default true" (D4, S0 steps 5-6, plan U6 and Phase 2).
9. Rejected bearer reads as guest: "Leave as is" (plan Out of scope).

## Figma (file `NygfMfTust1UWs30vX3qgU`, page `9127:13349` "✅ Send tickets")
Only the two top sections were read, as you asked.

**Share Flow / Sender** (`9127:15490`) has three parts:
- Top row, Order Details phones:
  - the promo modal (`9127:16060`, out of scope);
  - the Manage menu with "Send tickets";
  - step 1, step 2 (selected), step 3 with the keyboard;
  - the "Ticket(s) sent successfully via mail." toast with the "Shared, not accepted yet" label;
  - the "Shared with Maria P." label with the cyan card border;
  - step 2 with a shared row and "Cancel share", then the Cancel share confirm;
  - the "Share cancelled." toast;
  - "This link is for someone else" over Home.
- Variant columns:
  - Manage menu: Default, Both OFF, Skeleton;
  - step 1: three Transfer/Share availability variants;
  - step 2: Default `9127:15541`, Selected `9127:15562`, All shared `9127:15583`, Skeleton;
  - step 3: Default `9127:15518`, With value `9127:15697`, Invalid email `9127:15720`, Own email `9127:15743`,
    1 ticket `9127:15764`, empty email.
- Snackbar spec: red error bars with ✕ for email and link failures (not used: you chose inline), green success bars
  "Tickets shared. We’ve let them know." and "Link copied.".

**Share Flow / Recipient** (`9127:19618`):
- Accept page (`9127:19688`), plus a guest sign-in sheet, and "Tickets waiting for you" with the "Almost there" sheet.
- Accepted recipient view (`9127:19619`) with the "Tickets accepted." toast.
- "This link is no longer active" over Home.
- Orders with a "Shared by Vasilis K." row; label variants "1 Label" and "Multiple Labels" (Cancelled + Shared by).

**Figma versus handoff, behaviour:**

| Point | Figma | Handoff | Shipped |
| --- | --- | --- | --- |
| Failure feedback | Red error snackbar with ✕ | Inline line, no error snackbar | Inline (your answer) |
| Step 1 | "Recommended" tag; Transfer enabled, or greyed with no tag | No tag; Transfer disabled, "Coming soon" | Handoff (your answer) |
| Recipient menu | "Manage your order" row | No Manage menu | One-entry row for the PDF (your answer) |
| Recipient ticket label | "Shared with Maria P." | No data (recipient routes send no share state) | No label |
| Empty email | Share disabled in Default, yet an "Enter an email address." state exists | Validate on tap | Validate on tap (Figma is self-inconsistent) |
| Email success toast | One frame: "Ticket(s) sent successfully via mail." | Web: "Tickets shared. We’ve let them know." | Web (Figma's own snackbar spec uses it) |
| Back to homepage | Only on the accept page (`canAccept`) | Not specified | Also on guest, otherAccount, loading and load error: an addition beyond Figma, so iOS has no dead end (your answer) |

Where Figma reuses a web state, the web wording ships (handoff §7): the step texts, the inactive and owner notices, and
the Almost-there text. Figma-only copy with no web equivalent: "Back to homepage", "Tickets waiting for you".

## Probes
- `curl -s -o /dev/null -w '%{http_code} %{redirect_url}' https://more.com/.well-known/assetlinks.json` →
  `301 https://www.more.com/.well-known/assetlinks.json`; the same for `apple-app-site-association`.
- `https://www.more.com/.well-known/assetlinks.json` → `200 application/json`.
- `GET https://www.more.com/_api/ticket-shares/invite/current` (production, no headers) → `500`. Production has no
  share API yet, so a debug build's accept screen shows its error state (Phase 2 V2).
- `prettier --check src/navigation/linkOrderDeepLink.ts` → rc 1 (CRLF checkout, `core.autocrlf=true`); with
  `--end-of-line auto` → rc 0. Recorded in → knowledge:concerns/prettier-crlf-windows.md.
- So the server's `https://more.com/share/<token>` links (web `TicketShareRules.vb:216-218`) cannot verify on either
  platform (dependency U3). This matches → knowledge:concerns/web-well-known-deeplink-files.md.

## Baselines
- `4dd29485`, worktree:
  - `tsc --noEmit -p tsconfig.json`: rc 2, 519 `error TS`;
  - `jest __tests__/linking.test.js __tests__/mapOrderDetails.test.ts __tests__/leaveToHomeState.test.ts`: rc 0,
    "Test Suites: 3 passed, 3 total", "Tests: 21 passed, 21 total".
- `777b7567` (`release/1.6.0`): tsc 519; jest on linking, mapOrderDetails, holderPending and holderValidation: 34 passed.
  Recorded only because it was measured before you chose the base.
- Per-file tsc and eslint numbers are the maps in the plan's blocks 2 and 3. Block 3 lints 27 modified files; eslint
  errors appear only in `OrderDetailsScreen.tsx` (7: six `react-hooks/exhaustive-deps` at `:212,226,241,253,274,302`,
  one `@typescript-eslint/no-unused-vars` at `:324`), `getOrderHistory.ts` (2), `ManageOrder.tsx` (1),
  `pdfHelpers.ts` (1), `OrderDetailsHeader.tsx` (1), `OrdersStack.tsx` (1) and `useOrderPolling.ts` (1).
- Owner-answer fold, measured at `4dd29485` in the worktree: a fresh `node_modules/.bin/tsc --noEmit -p tsconfig.json`
  printed 519 `error TS` lines (rc 2), none in `src/components/ItemCard.tsx` and 3 in `OrderDetailsScreen.tsx`
  (`:65` TS7031 `navigation`, `:145` TS2367, `:379` TS2746). `new ESLint().lintFiles(...)` gave `ItemCard.tsx` 0 errors
  and 0 warnings, and `OrderDetailsScreen.tsx` 7 errors and 0 warnings.

## Gate dry runs (2026-11-23, before the plan shipped)
- **Block 2, per-file check:** exit 0 on the real tsc output, exit 1 after appending one `ManageOrder.tsx` error line.
- **Block 2, new-file line:** passes on the real output, and fails once a `src/screens/SharedOrder/…` error is appended.
- **Block 3, eslint map:** exit 0 at HEAD, exit 1 with the `ManageOrder.tsx` allowance lowered to 0.
- **Block 5, wiring (15 lines):** all pass on a fixture tree carrying each expected string. Each line fails with its
  target emptied; the two negative lines fail once `contentId` or `formatApiErrorParams` is added.
- **Blocks 1 and 4:** need the files the work creates. Their BEFORE state is red, because the files are missing.

## Web contract facts the briefs rely on
Source: the `share-ticket` worktree, read 2026-11-23.
- **Error body.** It is `{ message, errorCode }`, and non-share failures (400, 500, 502) carry `errorCode: 0`
  (`HttpRequestMessageExtensions.vb:69-104`, `Result.vb:95-97`; inferred from the types, not run).
- **Ticket ids.**
  - `GET order/{contentId}` sends `tickets[].id` as an int.
  - `POST {shareId}/tickets` sends `id` as a string, plus a different `ticketId` number; use `id`.
  - The shared tickets' `contentId` is the all-zero GUID (`TicketShareRecipientService.vb:67-71`).
- **Owner status.** `tickets` is `[]` whenever an order-level gate fails, so labels and Cancel share disappear for an
  ended event (`TicketShareService.vb:144-152`).
- **Accept.** Codes are 32000, then 32010 (malformed or unknown token), then 32011 (key missing or changed), then 32007,
  32001 or 32008. Re-accepting returns the same `shareId` (`TicketShareInviteService.vb:62-84`; `02-procs.sql:221-222`).
- **Invite read.** No token, a malformed or an unknown token all read `{ state: 'inactive' }`. `me` is set even for
  `inactive` when the caller is signed in.
- **`X-Share-Token`.** A blank or missing header falls back to the `ShareInvite` cookie (`TicketShareCallerRules.vb:31-35`).
  This is one reason the client sends no cookie.
- **Download.** It can answer `application/zip` (myDATA), or 502 when the document is unavailable.
  `ticketIds` empty means every held ticket (`TicketShareRecipientService.vb:117-166`).
- **Limits.** Every invitation row counts: each Copy link tap, cancelled shares, failed emails (`02-procs.sql:56-61`).
- **Old design note.** Web D12 still says the app sends no `includeShared`. The handoff (newer) says to add it; the plan
  follows the handoff.
- **Names.** `senderName`, `sharedBy` and `recipientName` are `""` when a profile has no name, never the email; only
  the email body falls back to the email.

## Greek for Transifex (from the web resx, verbatim; you enter these)
Placeholders renamed from `{0}`/`{1}` to the app's named ones. ✱ = Figma-only, no Greek source; you supply it. One row
per new string: 49 rows, the plan page's 49 (owner flow 31, recipient 5, accept screen 13). Reused strings such as
`Select tickets` (`t('Select tickets')`, `src/screens/OrderDetails/ReleaseSeat.tsx:146`) are already in Transifex.

| EN source | EL |
| --- | --- |
| Send tickets | Αποστολή εισιτηρίων |
| Step {current} of {total} | Βήμα {current} από {total} |
| Share tickets | Κοινοποίηση εισιτηρίων |
| Send the ticket by email or link. It can be used as normal, but you keep managing it. | Στείλε το εισιτήριο με email ή σύνδεσμο. Μπορεί να χρησιμοποιηθεί κανονικά, αλλά η διαχείρισή του μένει σε σένα. |
| Transfer | Μεταβίβαση |
| Transfer the ticket to someone else. Once they accept, it’s theirs to use and manage. | Μεταβίβασε το εισιτήριο σε άλλο χρήστη. Μόλις γίνει αποδοχή, το εισιτήριο και η διαχείρισή του περνούν στον χρήστη που το λαμβάνει. |
| Coming soon | Έρχεται σύντομα |
| Sign in or create an account to send tickets. | Συνδέσου ή δημιούργησε λογαριασμό για να στείλεις εισιτήρια. |
| Continue | Συνέχεια |
| Cancel share | Ακύρωση κοινοποίησης |
| You’re sharing | Κοινοποιείς |
| 1 ticket | 1 εισιτήριο |
| {count} tickets | {count} εισιτήρια |
| It stays in your order, and you can cancel the share at any time. | Το εισιτήριο παραμένει στην παραγγελία σου και μπορείς να ακυρώσεις την κοινοποίηση όποτε θέλεις. |
| They stay in your order, and you can cancel the share at any time. | Τα εισιτήρια παραμένουν στην παραγγελία σου και μπορείς να ακυρώσεις την κοινοποίηση όποτε θέλεις. |
| Send by email | Αποστολή με email |
| They’ll get an email to sign in and accept the tickets. | Θα λάβει email για να συνδεθεί και να αποδεχτεί τα εισιτήρια. |
| or | ή |
| Copy link | Αντιγραφή συνδέσμου |
| Copy the link and send it to anyone. The ticket goes to the first account that accepts it. | Αντίγραψε τον σύνδεσμο και στείλε τον όπου θέλεις. Το εισιτήριο καταχωρείται στον πρώτο λογαριασμό που θα το αποδεχτεί. |
| Enter an email address. | Συμπλήρωσε ένα email. |
| Enter a valid email address. | Συμπλήρωσε ένα έγκυρο email. |
| You can’t share tickets with yourself. | Δεν μπορείς να κοινοποιήσεις εισιτήρια στον εαυτό σου. |
| Something went wrong. Please try again. | Κάτι πήγε στραβά. Δοκίμασε ξανά. |
| Tickets shared. We’ve let them know. | Τα εισιτήρια κοινοποιήθηκαν. Στάλθηκε ενημέρωση με email. |
| Link copied. | Ο σύνδεσμος αντιγράφηκε. |
| Share cancelled. | Η κοινοποίηση ακυρώθηκε. |
| Are you sure you want to cancel this share? The person you shared it with will no longer have access to the ticket. | Θέλεις σίγουρα να ακυρώσεις την κοινοποίηση; Ο χρήστης που έλαβε το εισιτήριο δεν θα έχει πλέον πρόσβαση σε αυτό. |
| Yes, cancel | Ναι, ακύρωση |
| Shared, not accepted yet | Κοινοποιήθηκε, εκκρεμεί αποδοχή |
| Shared with {name} | Κοινοποιήθηκε σε: {name} |
| Shared by {name} | Κοινοποίηση από: {name} |
| Tickets accepted. | Τα εισιτήρια έγιναν αποδεκτά. |
| This link is no longer active | Αυτός ο σύνδεσμος δεν είναι πλέον ενεργός |
| The tickets may have already been accepted, the share may have been cancelled, or the event may have ended. | Τα εισιτήρια μπορεί να έχουν ήδη γίνει αποδεκτά, η κοινοποίηση να έχει ακυρωθεί ή η εκδήλωση να έχει ολοκληρωθεί. |
| Go to my orders | Μετάβαση στις παραγγελίες μου |
| Tickets shared with you | Εισιτήρια που σου κοινοποιήθηκαν |
| {name} shared these tickets with you. Sign in or create an account to accept them. | Ο χρήστης {name} σου κοινοποίησε αυτά τα εισιτήρια. Συνδέσου ή δημιούργησε λογαριασμό για να τα αποδεχτείς. |
| {name} shared these tickets with you. Once you accept, you’ll find them in your orders. | Ο χρήστης {name} σου κοινοποίησε αυτά τα εισιτήρια. Μόλις τα αποδεχτείς, θα τα βρεις στις παραγγελίες σου. |
| Sign in to accept | Σύνδεση για αποδοχή |
| Accept | Αποδοχή |
| Sign in or create an account to accept the tickets. | Συνδέσου ή δημιούργησε λογαριασμό για να αποδεχτείς τα εισιτήρια. |
| Back to homepage ✱ | — |
| Tickets waiting for you ✱ | — |
| Almost there | Λίγο ακόμα |
| You’re signed in as {me}. {name} sent these tickets to {masked}. Sign out, then sign in with that email to accept them. | Έχεις συνδεθεί ως {me}. Ο χρήστης {name} έστειλε αυτά τα εισιτήρια στο {masked}. Αποσυνδέσου και συνδέσου ξανά με αυτό το email για να τα αποδεχτείς. |
| This link is for someone else | Αυτός ο σύνδεσμος δεν προορίζεται για σένα |
| You shared these tickets with someone else. You can manage the share from your order. | Κοινοποίησες αυτά τα εισιτήρια σε άλλο χρήστη. Μπορείς να διαχειριστείς την κοινοποίηση από την παραγγελία σου. |
| Browse events | Δες εκδηλώσεις |

Sources: `VivaTicketsWeb/Site/Templates/App_LocalResources/OrderDetails.aspx(.el-gr).resx:819-929`,
`ShareTickets.aspx(.el-gr).resx:120-167`, `AccountOrders.aspx(.el-gr).resx:189-190`, and the spec deck
`docs/design/share-tickets-prototype-spec.md:565-637` for "Sign in or create an account to accept the tickets.", and
the handoff §7 for the generic error.
The step 3 intro split (three parts) is the app's; the web keeps one string with `<b>`.

## Knowledge corrected during planning (2026-11-23)
Five claims were corrected in place with `knowledge-replace.py`, plus one `log.md` line:
- `architecture.md`: the `BASE_URL_LOGIN` host, and the dead `www.more.com` bearer skip;
- `patterns.md`: the bearer skip;
- `concerns/android-post-double-send.md`: all four verbs double-send;
- `stack.md` and `concerns.md`: nine test files.

## Review round 1 (2026-11-23): plan-review and an independent code-reviewer
Lint: one blocking failure, a Wiring line missing from the last phase. Fixed (Phase 3 opens with block 5).

The reviewer's findings were each verified against the code, then folded:
- **Critical:** gorhom portals sheet content above the navigator (`App.tsx:87-89`), so a navigation hook in the flow
  would throw. Fixed: D5, S1 step 1 and its constraints.
- **Major:**
  - a warm link reset HomeStack: fixed by `initialRouteName: 'Home'` in the linking config, plus a sixth linking
    contract (D12, S3);
  - shared rows printed the list key as the order number: fixed by `id={order.isShared ? order.id : orderId}`
    (D11, S2, block 5);
  - the Organiser sheet would wait forever without a `producerId`: fixed by hiding Organiser for recipients
    (D8, S1);
  - a blurred owner screen's polling overwrote the shared store: fixed by a guard in `useOrderPolling.ts`, now S2's
    (D8, P12);
  - debug builds do not verify App Links, so V1/V2 were unreliable: fixed with `pm set-app-links-user-selection` or
    `morecom://` (Phase 2).
- **Minor:**
  - the guest continuation after sign-in (D6);
  - S2's tsc count before S1's props change (S2 Done when);
  - nested navigate with `initial: false` (D12, S3), later superseded by the owner's key-preserving reset (D12);
  - `src/store/index.ts` and `useOrderPolling.ts` added to blocks 2 and 3;
  - the `includeShared` line now also requires `isShareTicketsEnabled()`, and the `formatApiErrorParams` negative is
    widened;
  - the Apple pass URL carries `lang` (S0);
  - the flag is read through the helper, not the hook (D4, S0, S1).
- **Suggestions adopted:**
  - `_retry: true` on share requests (D1, S0);
  - a `status` on `downloadPDF` errors (S1);
  - the recipient screen reloads on `shareId` and hides the tab bar (S2);
  - the token is cleared after navigating (S3);
  - a direct store import in the link module (S3);
  - the dev URLs added to U1;
  - debug logging at BODY level noted in Risks.

Knowledge gap noticed, not fixed: the `concerns.md` index entry "Debug builds never verify Android App Links" points to
`concerns/android-app-links-debug-builds.md`, which exists in neither checkout. The plan now cites the index entry.

## Owner-answer folds (2026-11-23)
**Answer 3 is folded with one addition, for your confirmation.** The guard as asked,
`useOrdersStore.getState().contentId !== contentId`, would also drop the owner's own first-load answers. The owner
screen clears the store on mount (`OrderDetailsScreen.tsx:239`; `contentId` becomes `undefined`,
`useOrdersStore.ts:127-129`) and fires details, tickets and status together (`:207-211`), but only the details
`onSuccess` sets `contentId` (`:114`). A tickets or status answer that beats the details answer would be dropped:
tickets come back once through the empty retry (`:248-253`), status only on a poll tick, and without it a completed
order reads `areTicketsEnabled` as `false` and polls until it arrives (`useOrderPolling.ts:93,101`). The pinned line
therefore adds `&& !navigation.isFocused()`: a write is dropped only when
the store is not this order's and the screen is not the focused one.

**Residual, folded afterwards by the main agent (2026-11-23):** the third guard site `orderDetailsMutation` (`:111`)
is now in S2 step 6 and block 5. The block 5 line dry-ran good 0, broken 1, HEAD 1. Original note follows.
The stop-polling refetch (`useOrderPolling.ts:167-171`) also runs `orderDetailsMutation`,
whose `onSuccess` sets `contentId` and the order (`OrderDetailsScreen.tsx:111-115`). A details answer in flight when
the recipient view clears the store would overwrite it and re-arm the owner. The window is narrow (that refetch starts
only when polling ends, after a status write). The same guard line at `:111` would close it within S2's 6 lines; it is
left out because the answer named status and tickets only.

**Flag test placement:** in `shareRules.test.ts`, not a seventh contract file. The factory mock replaces
`@react-native-firebase/remote-config` for that file only, no rules module imports Remote Config, and a seventh file
would add a path to blocks 1-4 for one test.

**Prototypes in a scratch clone** (`git clone` of the worktree at `4dd29485`, `node_modules` linked; never the working
tree): `sharedOrderState.ts` and the two named tests passed; "reuse the old Orders route" failed test 1 and "rebuild a
sibling tab" failed test 2. `shareTicketsFlag.ts` with the pinned body and the flag test passed (9 of 9); `asBoolean()`
alone failed it. eslint `--max-warnings 0`, prettier and a full tsc (519 errors, none in these files) were clean.

**Dry runs.** Good fixture: the scratch clone with lint-clean stubs for every new file, trivial tests to the planned
counts, and the strings block 5 expects (guard at both write sites, `isHighlighted` hand-off, `true` default). Every
line of blocks 1-4 and every changed block 5 line exited 0 there. Broken fixtures, one mutation each, then restored:

| Line | Good | Broken (mutation) |
| --- | --- | --- |
| Block 1 jest | 0 | 1 (builder reuses the old Orders route) |
| Block 1 `Tests: 60 passed, 60 total` | 0 | 1 (one test fewer: 59) |
| Block 2 new-file regex | 0 | 1 (a `sharedOrderState.ts` error), 1 (a `sharedOrderState.test.ts` error) |
| Block 2 map | 0 | 1 (one `ItemCard.tsx` error), 1 (a fourth `OrderDetailsScreen.tsx` error) |
| Block 3 eslint list | 0 | 1 (unused variable in the builder), 1 (in its contract) |
| Block 3 map (27 files) | 0, guard lines included | 1 (an `ItemCard.tsx` error), 1 (an eighth `OrderDetailsScreen.tsx` error) |
| Block 4 prettier | 0 | 1 (builder misformatted), 1 (contract misformatted) |
| Block 5 `buildOpenSharedOrderState\(` | 0 | 1 (call removed) |
| Block 5 `share_tickets_enabled: true` | 0 | 1 (leftover `false`) |
| Block 5 tickets write-site guard | 0 | 1 (HEAD file), 1 (status guard only), 1 (guard without the focus half) |
| Block 5 status write-site guard | 0 | 1 (HEAD file), 1 (guard without the focus half) |
| Block 5 `isHighlighted=\{` in `TicketCarousel.tsx` | 0 | 1 (hand-off removed) |
| Block 5 `isHighlighted=\{isHighlighted\}` in `TicketCard.tsx` | 0 | 1 (hand-off removed) |
| Block 5 `OrderDetailsScreen.tsx` at most 427 lines | 0 (423) | 1 (428) |
| Block 5 suppression list with the builder | 0 | 1 (`eslint-disable` added) |

At HEAD in the worktree the new positive block 5 lines are red (the consumer grep rc 2, the rest rc 1) and the
427-line ceiling passes (421 lines).

## Open review findings
Verdict: READY (plan-review, 2026-11-23, plan eb02be677a29)
Verdict: NOT READY (pressure, 2026-11-23, plan eb02be677a29)
- [open] iOS: do the accept screen's own `BottomSheetModalProvider` and portalize `Host` show sheets and the loader
  above the transparent modal? Probe: iOS simulator, `xcrun simctl openurl booted morecom://share/<64 hex>` as a
  guest; the sign-in sheet must be visible and tappable. It cannot run on this Windows machine, so it is a Phase 2/3
  stop with the `containerComponent` fallback (pressure, 2026-11-23)
- [open] Does step 3's header stay visible with the keyboard up on a short phone? Probe: a device run of the share step
  with the keyboard open. It needs a server, so it runs in Phase 3 (pressure, 2026-11-23)

## Run log (pressure, 2026-11-23)
- **Round 1** (senior round runner): 49 folds across the plan, the design and all four briefs; 7 owner choices; 2 open.
  - Rejected: D16 holder merge-seam additions, which the owner excluded; "Useful information still loads", which
    `UsefulInformation.tsx:65-75` refutes.
  - Codex leg: skipped (no CLI). External pass: off.
  - Tamper check: HEAD unchanged; only 3 new knowledge pages outside `docs/plans`.
- **Round 2** (fresh runner): about 35 folds; 6 choices, 4 of them repeating round 1's; 2 open.
  - Rejected: the `@store` mock doubt, which a probe refuted; the vacuous V1 logcat check; the cold-start mechanism,
    which `lib/index.js:57` refutes; a mis-cited rule 14.
  - Codex leg: skipped. Tamper check: HEAD unchanged; only 3 new knowledge pages.
- **Owner answers:** 9, folded by one writer agent. Its guard refinement (`&& !navigation.isFocused()`) was accepted
  as needed for the owner's own first load. The main agent then added the third guard site (details), with a block 5
  line (dry run good 0, broken 1, HEAD 1).
- **Fix-check** (one fresh `code-reviewer`, 63 hunks): 3 major and 3 minor findings, all repaired once by the main
  agent:
  - the third guard site was missing from the design, Risks, Acceptance detail and S2's constraints and sizes;
  - "keeps the feature dark" was a superseded default-off sentence;
  - the cross-tab guard had no live leg, now P13;
  - S3's Red-proof count, S2's Done-when count, and S3's stale sheet-host reason.
  Cheap suggestions taken: the negative-grep wording, and the NOTES supersede mark.
- **Probes:** round 1 ran 3 and settled 2 by read; round 2 ran 2. Unowned dimensions: none.
- **Page:** the folds changed it, from 136 to 149 lines (marker at 150). Lint after the last fold: `VERDICT: PASS`.
- **Why NOT READY:** two execution-settled claims stay open. Each needs an iOS simulator or a live server, which this
  machine cannot provide at planning time. Both are written into the plan as stop conditions with a fallback.

## Contract red run
Phase 1 step 1 appends the red block 1 output here.

2026-11-23, worktree at `77a6cdb1` plus the six contract files, block 1: rc 1, `Test Suites: 6 failed, 2 passed, 8 total`,
`Tests: 3 failed, 11 passed, 14 total`. Each red is the intended one, with no SyntaxError:
- `ticketSharesApi`, `ticketSharesMapping`, `shareRules`, `sharedOrderState`: `Cannot find module` for
  `src/api/ticketShares`, `src/mappings/getTicketShares`, `src/helpers/ticketShareRules` and
  `src/navigation/sharedOrderState`.
- `linking.test.js`: `Cannot find module '../src/helpers/shareTicketsFlag'` from the file's `jest.mock`, so the whole
  suite is red until S0 lands; the share block itself requires the flag and the store per test, in `beforeEach`.
- `orderHistoryShared`: 3 assertion failures (`allIds` is `["O1"]`, not `["shared:<shareId>"]`).
- `mapOrderDetails` (3) and `leaveToHomeState` (8) pass.
The Send tickets icon is the Figma node `9127:16899` ("paper-plane-svgrepo-com 1", Manage menu): a 14x14 path in a
24x24 frame, written as path data in `src/components/icons/SendTicketsIcon.tsx`.

## Phase 2 run (2026-11-23)
- Blocks 1-5 re-ran green over the Phase 1 tree.
- The first code review returned three findings and no hygiene or wiring defect:
  - `SharedOrderScreen` was about 120 lines;
  - `useShareInvite` was about 79 lines;
  - the Manage menu had no "Skeleton" variant (Figma `9127:17457`).
- Fixes:
  - `SharedOrderScreen.tsx` load logic moved to `src/screens/SharedOrder/useSharedOrderLoad.ts`.
  - `useShareInvite.ts` is split into `useInviteLoad`, `useInviteAccept` and `useAcceptFailure`.
  - The store has a new `loadingContentId`, read through `useShareStatusLoading` in `useShareStatus.ts`. A failed load ends the skeleton.
  - New `sendTickets/ManageOrderSkeleton.tsx`.
  - `ManageOrder.tsx` is split into `useManageOrderRows`, `ManageOrderMenu` and `ManageOrder`. `ManageOrder` was 52 lines at the baseline and 69 after the skeleton; the largest piece is now 28. The commented-out "Cancel tickets" row became a one-line comment.
  - New `__tests__/shareStatusLoading.test.ts` (3 tests), outside block 1 so that block's 60 stays exact. Red proof: removing the failure-path clear fails 2 of 3; the test was green again after the revert.
- Criterion moved, same strength: block 5's `getSharedTickets\(` grep now searches `src/screens/SharedOrder` (the folder) instead of `SharedOrderScreen.tsx`, because the call moved into `useSharedOrderLoad.ts`, the screen's own load hook. The `ShareInvite` greps were already folder-scoped.
- Blocks 1-5 green again after the fixes; `shareStatusLoading` passes 3/3.
- Confirming review: `FINDINGS: none`. All three findings are resolved. It left four suggestions, which do not block:
  - seed the store in the failure test;
  - test the "status already held" rule;
  - the skeleton always counts a Send tickets row;
  - pass `clearOrderDetails` into `useLoadLifecycle`.
- Device checks, 2026-11-24, Galaxy A16 `RFGL517Q14Y`, debug build from this worktree, signed in. App links were turned on with `pm set-app-links-user-selection`; test token is a random 64-hex value.
  - Production does not answer 500 any more. It resets the HTTP/2 stream for `invite/current` and for `order/{contentId}` (`StreamResetException: INTERNAL_ERROR`), so `ticket_share_failed` logs `{status: null, error_code: null}`.
  - V2 passes:
    - Cold link: the accept screen opens over Home, shows loading, then the error state.
    - Try again sends `invite/current` again.
    - Back to homepage and hardware Back both land on Home, from a cold start and from a warm link.
    - Home keeps its scroll position and carousel place (no remount) and sends no requests on return.
    - Warm link: the accept screen opens over Home.
    - The owner's Order Details shows no label, and Manage shows only "Share ticket".
    - Orders loads.
  - V3 passes: warm `https://more.com/en/share/<hex>` opens the accept screen.
  - V1 passes. Done with a local `share_tickets_enabled: false` default, since the console key did not override it. After config loaded:
    - the owner's Order Details plus Manage sent zero `_api/ticket-shares` requests, and Manage showed no Send tickets;
    - a warm share link opened a Custom Tab (`CustomTabActivity`) inside the app's task, through the in-app browser's `ChromeTabsManagerActivity`.
    - The default was reverted to `true` afterwards, and block 5 passed again.
  - Defect found and fixed: on the error state, a tap on blank space (bottom right) went through the accept screen to Home and opened the Sports banner on top of it. `collapsable={false}` did not help. Fixed by giving `ShareInviteScreen`'s `styles.root` a white background (→ knowledge:concerns/transparent-modal-tap-through.md). After the fix, three blank-space taps stay on the page, which looks the same.
  - Seen once, not reproduced in two repeats: one `invite/current` request fired as the Orders tab was first viewed after a warm link and Back.
  - Press Back during the white startup screen of a cold link, and the link is dropped: the app lands on Home. With no input, the same cold start opens the accept screen.
  - Debug-build OkHttp logging prints the `x-share-token` header. This is expected for debug builds; P11 checks a release logcat.
- Blocks 1-5 green again after the fix; `shareStatusLoading` passes 3/3.
- Build: a worktree has no `android/gradle.properties` (gitignored). The first `assembleDebug` failed on `hermesEnabled`. After copying the file from the main checkout, the build passed in 19 min 41 s.

## Production re-run on the merged build (2026-11-24)
- **Setup:**
  - Galaxy A16 `RFGL517Q14Y`, the installed `d16f46fc` debug APK. Its native code equals `release/1.6.0` (`git diff d16f46fc 7f14b02d -- android ios package.json yarn.lock patches` is empty), so Metro served `7f14b02d` JS.
  - Production. Order Service with `includeShared` and the CRM are deployed there; www is not.
  - Accounts: the owner's test accounts A (owns the Kiosk Test orders), B (the dev run's share recipient) and C.
    Random 64-hex token.
- **Order list (Order Service, newly live):**
  - A: `GET login.more.com/api/Orders/Orders/v2/page?…&includeShared=true` → 200 for Active (5707 B, ~1.2 s) and Past (8456 B, ~0.5 s). Same owned rows, no "Shared by" row.
  - B: 200, two owned orders, no "Shared by" row. Expected: the dev run's two email shares to B (order 5360064751) were never accepted, so no row is due yet.
  - C: no mobile number, so the list shows "Mobile number missing" and makes no call (the known limit in Out of scope).
  - The shared-row display and the recipient view still wait for an accepted share, which needs www.
- **Owner Order Details (A, 5360064751 and 4846270765):** production www now answers `GET _api/ticket-shares/order/{contentId}` with **500, empty body** (yesterday it reset the stream). `ticket_share_failed {status: 500, error_code: null}` is logged. No share labels. Manage shows only "Share tickets separately" / "Share ticket". Billing shows the receipt download.
- **V2 PASS:**
  - Cold link: the accept screen opens over Home, then shows the error state (`invite/current` → 500). Try again sends one more `invite/current`.
  - Back to homepage lands on Home with no API request.
  - Warm link: the error state again. Three taps on blank space stay on the page (the tap-through fix holds).
  - Hardware Back: Home keeps its scroll position, with no API request. The only request is the Discover video reloading from Metro, a debug-only local asset.
- **V3 PASS:** warm `https://more.com/en/share/<hex>` gives a screen pixel-identical to V2's error state.
- **V1 PASS** (local `share_tickets_enabled: false` default, reverted, tree clean after):
  - Both `v2/page` calls omit `includeShared`.
  - Order Details plus Manage make zero `ticket-shares` calls, and Manage has no Send tickets.
  - A warm link opens `CustomTabActivity` in the app's task via `ChromeTabsManagerActivity`, with no `invite/current` call.
- **Defect, reproduced 4/4 and diagnosed:**
  - The stray `invite/current` "seen once" in the Phase 2 run is deterministic. After a warm link and hardware Back, the first Orders-tab press re-mounts a hidden accept screen in HomeStack, which re-sends the stale token.
  - Hardware Back from Orders then shows the accept screen again.
  - → knowledge:concerns/orders-tab-reset-replays-share-link.md (cause, evidence, fix candidates). Not fixed; the owner decides.
