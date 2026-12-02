# Add: ticket holder details after purchase (Reservation box, locked tickets, fill-in sheet)

> status: approved
> scope: confirmed 2026-11-22 — "Scope confirmed"; copy "Brief strings (Recommended)"; banners "Follow the brief
> (Recommended)"; PDF "Client gate + raise gap (Recommended)"

## Problem
www now supports plays flagged `ticket-person-after-purchase`: the buyer pays first and fills in each ticket's holder
details afterwards. The server side is built but not deployed (handoff brief, Ticketing.Web
`docs/plans/briefs/ticket-holder-after-purchase/mobile-app-handoff.md`). The app ignores all of it today:

| Surface | Today in the app | Evidence |
| --- | --- | --- |
| Reservation | `ticketPersonAfterPurchase` is dropped by the mapper, so no "Pay now, add details later" box | `src/mappings/getReservation.ts:182-215` |
| Order Details ticket | `holderDetailsMissing` is dropped; a locked ticket (barcode `""`) shows an empty barcode slot, and a gov.gr ticket still renders `GovBarcode` with an empty code | `src/mappings/getOrderDetails.ts:89-122`, `src/screens/OrderDetails/TicketCard.tsx:110-155` |
| Filling the details | No screen calls `GET/POST _api/orders/{g}/tickets/{id}/holder`, so a locked ticket can never unlock in the app | `rg holder src/api` finds nothing |
| Ticket PDFs | Share/download lists every non-cancelled ticket and calls `theater-ticket.ashx` directly, past www's holder gate | `src/screens/OrderDetails/ExportTickets.tsx:44-47`, `src/utils/pdfHelpers.ts:399-404` |
| Ticket receipt | The "Ticket payment receipt" row has no pending gate of its own; www already sends no receipt URL while a ticket is pending, so the app's gate is defence in depth | `src/screens/OrderDetails/Billing.tsx:227-234`, Ticketing.Web `OrderService.vb:616-634` |

Cost of doing nothing: once www deploys, an app buyer of a flagged play gets tickets with no barcode, no way to unlock
them, and no explanation.

## Goal
- **Observables:**
  - O1 `jest` on the six contract files in block 1 passes, with the number of tests that ran asserted.
  - O2 Typecheck stays at or under the baseline of 519 `error TS` lines, with no error in any new file or contract test.
  - O3 eslint is clean on every new file and adds no error to a touched file; block 6 (prettier) passes.
  - BEFORE: at `4dd29485` block 1 fails (five test files and the code are missing) and every block 4 and 5 line fails.
  - O4 Live checks A1-A4 (Phase 2) pass on preview, on one Android and one iOS device, once your prerequisites land.
- **Artifacts:** `src/api/ticketHolder.ts`; `src/screens/OrderDetails/holder/` (sheet, provider, form hook,
  validation, locked box); `src/screens/OrderDetails/helpers/holderPending.ts`; `src/components/WarningBanner.tsx`;
  `src/screens/Reservation/dataTypeCode.ts`; `src/screens/Reservation/nationalityCertOrder.ts`; the lock SVG asset.
- **Wiring:** `ReservationForm.tsx` mounts the box; `TicketCard` mounts `HolderLockedBox`, which calls
  `openHolderSheet(`; `TicketCarousel` mounts `HolderSheetProvider` and the banner; `OrderDetailsScreen` passes
  `onHolderSaved={refetchAll}`; Export, Billing and the streaming flag read `hasHolderPending(`.

## What you are approving
- **Reservation:** when `ticketPersonAfterPurchase` is true, a yellow box "Pay now, add details later" sits between
  contact details and ticket information (where the web puts it). No holder fields render because the server sends
  none; validation and payment are unchanged.
- **Order Details, per ticket** (pending means `holderDetailsMissing === true`, never inferred):
  - the Tickets header shows the tag "Holder details needed" while the visible carousel ticket is pending (Figma);
  - the card shows "Full Name -", a lock, "Available once the holder details are filled in." and "Fill in details";
  - it shows no barcode, QR, wallet buttons or gov.gr block. The tag moves the cancelled or gov note to row 2.
- **Order Details, order-wide** while any ticket is pending:
  - banner "Your tickets are almost ready" above the tickets;
  - the ticket receipt is hidden in Billing;
  - the streaming access code is hidden;
  - Share/download lists only ready tickets, is not offered when none is ready, and never requests the whole-order PDF.
  - "Manage your order" is hidden when it would be empty (no ready ticket, no products, no Release seat), as on the web.
  - Cancelled tickets keep their label and are never pending. No wallet count changes (the app has none).
- **"Ticket information" sheet**, opened only from a pending ticket:
  - It loads the holder route (spinner, then fields in `sortOrder`, with the Reservation nationality/certificate
    ordering, filtering and resets) and renders the input fields with the Reservation's own `TicketFormField`.
  - Save validates first: required fields with "-" counting as empty; the free-ticket waiver (waived fields hidden when
    `ticketPrice` is 0); the Reservation format checks; AMKA validity for a certificate number of type "5" and for an
    `Amka` field. It does not check the kids-ticket minor AMKA or in-order uniqueness (deferred on the web).
  - It then posts the non-blank values with the Reservation's name, phone and date normalisation.
  - 204: toast "Details saved. Your ticket is ready.", the sheet closes, and the whole order refetches (tickets,
    receipts, streaming code).
  - 31000/31001/31004 show under the fields; 31002, 31003 and 404 close and refetch; anything else shows the generic
    error.
  - Save is disabled while sending; there is no edit path; a failure logs only its HTTP status and error code.
- **Small refactors this needs:**
  - `DataTypeCode` moves to a leaf file, so jest can load `ticketPersonUtils.ts` (probe in the notes).
  - The nationality/certificate ordering moves into pure functions, and `useNationalityCertPattern` calls them.
  - The per-ticket attribute builder is extracted from `getTicketPersons`; the finalize payload is pinned by a
    characterization test first.
  - `parsePerFieldErrors` is exported, and so is `FieldErrors`, with the `nationalityNotSelected` key it lacks.
- **Strings** (EN `t()` source; you enter the Greek in Transifex, per the brief's table): 11 new; reused: `Full Name`,
  `This field is required` (no full stop, unlike the brief: you kept the translated key), the generic error and
  `TicketFormField`'s seven format messages. Text: `## Exact wording`.
- **Server gap you raise separately:** `theater-ticket.ashx` itself does not refuse pending tickets; only
  `_api/invoice/download` does before redirecting to it (`InvoiceService.vb:213-228`). The app gates on the client.
- `Yours to decide:` none; your 2026-11-23 answers are folded (notes file, `## Open review findings`).

Page: 149 lines; exact wording: 23 lines.

## Ownership and order
One implementation phase. The main agent lands the foundation (contracts first, red, then the shared types, mappers,
API, pending helper, context, leaf enum and lock asset), then spawns S1 and S2 in one message. S2 mounts S1's provider
through the signature pinned in both briefs; that is a compile-order dependency, not a phase boundary.

| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Main — foundation | main agent | `__tests__/mapOrderDetails.test.ts`, `__tests__/mapReservation.test.ts`, `__tests__/holderPending.test.ts`, `__tests__/holderValidation.test.ts`, `__tests__/reservationPayload.test.ts`, `__tests__/nationalityCertOrder.test.ts`, `src/types/orderDetails.ts`, `src/mappings/getOrderDetails.ts`, `src/types/reservation.ts`, `src/mappings/getReservation.ts`, `src/api/ticketHolder.ts`, `src/api/index.ts`, `src/screens/OrderDetails/helpers/holderPending.ts`, `src/screens/OrderDetails/holder/HolderSheetContext.tsx`, `src/screens/Reservation/dataTypeCode.ts`, `src/screens/Reservation/TicketFormField.tsx`, `src/screens/Reservation/ticketPersonUtils.ts`, `src/types/svg.d.ts`, `assets/images/holder_lock.svg` | web reference files (brief §6) | — |
| S1 — holder sheet | `senior-software-engineer` | `src/screens/OrderDetails/holder/HolderSheetProvider.tsx`, `src/screens/OrderDetails/holder/TicketHolderSheet.tsx`, `src/screens/OrderDetails/holder/useTicketHolderForm.ts`, `src/screens/OrderDetails/holder/holderValidation.ts`, `src/screens/Reservation/nationalityCertOrder.ts`, `src/screens/Reservation/useNationalityCertPattern.ts`, `src/screens/Reservation/reservationPayloadUtils.ts`, `src/hooks/useSubmitReservation.ts`, `src/types/keyboardAwareScrollView.d.ts` | foundation files, `TicketFormField.tsx`, `ticketPersonUtils.ts`, `src/components/fields/*`, `src/components/BottomSheet.tsx`, `AppFeedbackSheet.tsx`, `ExportTickets.tsx`, `ReservationForm.tsx` | `docs/plans/briefs/ticket-holder-after-purchase/phase-1/s1-holder-sheet.md` |
| S2 — Order Details UI, gates, Reservation box | `software-engineer` | `src/screens/OrderDetails/TicketCard.tsx`, `src/screens/OrderDetails/TicketDetails.tsx`, `src/screens/OrderDetails/TicketTitle.tsx`, `src/screens/OrderDetails/TicketCarousel.tsx`, `src/screens/OrderDetails/holder/HolderLockedBox.tsx`, `src/components/WarningBanner.tsx`, `src/screens/OrderDetails/hooks/useOrderPolling.ts`, `src/screens/OrderDetails/ExportTickets.tsx`, `src/screens/OrderDetails/ManageOrder.tsx`, `src/screens/OrderDetails/MoreInfoSection.tsx`, `src/screens/OrderDetails/Billing.tsx`, `src/screens/OrderDetails/OrderDetailsScreen.tsx`, `src/screens/Reservation/ReservationForm.tsx` | foundation files, S1's pinned provider signature, `IrisWarning.tsx`, `src/theme/index.ts` | `docs/plans/briefs/ticket-holder-after-purchase/phase-1/s2-order-details-ui.md` |

NO FILE OVERLAP between subagents confirmed.

## Risks and stop conditions
- **First SVG import in the repo.** `metro.config.js:24-28` wires `react-native-svg-transformer`, but no `.svg` is
  imported anywhere yet. If the lock does not render on device, stop and report; do not swap in a redrawn icon.
- **Sheet keyboard.** As on the Reservation today, Android may leave a low field under the keyboard (probe in notes;
  you deferred the fix 2026-11-23). On iOS (keyboard insets) a hidden field means stop and report with a recording.
- **Android POST double send** (→ knowledge:concerns/android-post-double-send.md): a failed save is re-sent through
  axios. A 4xx repeats harmlessly; a timeout after a server-side save comes back as 31003, which closes the sheet and
  refetches. No change to `httpClient.ts`.
- **Carousel resets after a save.** The refetch shows the skeleton, so the carousel remounts at ticket 1
  (`TicketCarousel.tsx:45-47`, `ItemCarousel.tsx:28`). Accepted; report it if the device check finds it confusing.
  Superseded: a rebuilt carousel reopens on the ticket that was on screen (PLAN-preview-fixes-3-ticket-card).
- **Reservation regression.** Five Reservation files change. If `__tests__/reservationPayload.test.ts` (green
  at HEAD) turns red, stop: the extraction changed the finalize payload.
- **Contract drift.** If any live response differs from the brief's contract (field names, codes, the `id` used by the
  route), stop and raise it: it is a Ticketing.Web change, never an app workaround.

## Proof
Phase 2 runs the Acceptance blocks, a read-only `code-reviewer` (wiring, gates, security of values, design fidelity),
one confirming review after fixes, and the device checks. No test renders a screen: greps prove wiring only.

### Acceptance
Blocks 1-4, and blocks 5 (wiring) and 6 (format) in Phase 2 step 1, pass at the end of Phase 1; A1-A4 are manual.
```sh
rc=0; node_modules/.bin/jest __tests__/mapOrderDetails.test.ts __tests__/mapReservation.test.ts __tests__/holderPending.test.ts __tests__/holderValidation.test.ts __tests__/reservationPayload.test.ts __tests__/nationalityCertOrder.test.ts > "${TMPDIR:-/tmp}/holder-jest.txt" 2>&1 || rc=$?; test "$rc" -eq 0
# superseded by PLAN-recipient-holder-details: rg -q "Tests:\s+33 passed, 33 total" "${TMPDIR:-/tmp}/holder-jest.txt"
rg -q "Tests:\s+35 passed, 35 total" "${TMPDIR:-/tmp}/holder-jest.txt"
```
```sh
T=$(mktemp "${TMPDIR:-/tmp}/holder-tsc.XXXXXX") && [ -n "$T" ] || exit 1
rc=0; node_modules/.bin/tsc --noEmit -p tsconfig.json > "$T" || rc=$?; test "$rc" -le 2
[ "$(rg -c 'error TS' "$T")" -le 519 ]
rc=0; rg -q '^(src/(screens/OrderDetails/holder/|screens/OrderDetails/helpers/holderPending|api/ticketHolder|components/WarningBanner|screens/Reservation/(dataTypeCode|nationalityCertOrder)|types/(svg|keyboardAwareScrollView))|__tests__/(mapOrderDetails|mapReservation|holderPending|holderValidation|reservationPayload|nationalityCertOrder)\.test)' "$T" || rc=$?; test "$rc" -eq 1
node -e "const f=require('fs').readFileSync(process.argv[1],'utf8');const b={'src/screens/OrderDetails/OrderDetailsScreen.tsx':3,'src/screens/OrderDetails/TicketCard.tsx':1,'src/screens/OrderDetails/TicketDetails.tsx':3,'src/screens/OrderDetails/ExportTickets.tsx':2,'src/screens/OrderDetails/Billing.tsx':1,'src/mappings/getOrderDetails.ts':1,'src/screens/Reservation/ticketPersonUtils.ts':1};const bad=Object.entries(b).filter(([p,n])=>f.split('\n').filter(l=>l.startsWith(p+'(')).length>n);const zero=['src/types/orderDetails.ts','src/types/reservation.ts','src/mappings/getReservation.ts','src/api/index.ts','src/screens/Reservation/TicketFormField.tsx','src/screens/Reservation/useNationalityCertPattern.ts','src/screens/Reservation/reservationPayloadUtils.ts','src/hooks/useSubmitReservation.ts','src/screens/OrderDetails/TicketTitle.tsx','src/screens/OrderDetails/TicketCarousel.tsx','src/screens/OrderDetails/hooks/useOrderPolling.ts','src/screens/OrderDetails/ManageOrder.tsx','src/screens/OrderDetails/MoreInfoSection.tsx','src/screens/Reservation/ReservationForm.tsx'].filter(p=>f.split('\n').some(l=>l.startsWith(p+'(')));process.exit(bad.length+zero.length?1:0)" "$T"
```
```sh
node_modules/.bin/eslint --max-warnings 0 src/screens/OrderDetails/holder src/screens/OrderDetails/helpers/holderPending.ts src/api/ticketHolder.ts src/components/WarningBanner.tsx src/screens/Reservation/dataTypeCode.ts src/screens/Reservation/nationalityCertOrder.ts src/types/svg.d.ts src/types/keyboardAwareScrollView.d.ts __tests__/holderValidation.test.ts __tests__/holderPending.test.ts __tests__/mapReservation.test.ts __tests__/reservationPayload.test.ts __tests__/nationalityCertOrder.test.ts __tests__/mapOrderDetails.test.ts src/types/orderDetails.ts src/mappings/getOrderDetails.ts src/api/index.ts
node -e "const {ESLint}=require('eslint');const p=require('path');const b={'src/hooks/useSubmitReservation.ts':1,'src/screens/OrderDetails/hooks/useOrderPolling.ts':1,'src/screens/OrderDetails/ManageOrder.tsx':1,'src/screens/OrderDetails/MoreInfoSection.tsx':0,'src/screens/OrderDetails/Billing.tsx':1,'src/screens/OrderDetails/OrderDetailsScreen.tsx':7,'src/mappings/getOrderDetails.ts':0,'src/types/orderDetails.ts':0,'src/types/reservation.ts':0,'src/mappings/getReservation.ts':0,'src/api/index.ts':0,'src/screens/Reservation/TicketFormField.tsx':0,'src/screens/Reservation/ticketPersonUtils.ts':0,'src/screens/Reservation/useNationalityCertPattern.ts':0,'src/screens/Reservation/reservationPayloadUtils.ts':0,'src/screens/OrderDetails/TicketCard.tsx':0,'src/screens/OrderDetails/TicketDetails.tsx':0,'src/screens/OrderDetails/TicketTitle.tsx':0,'src/screens/OrderDetails/TicketCarousel.tsx':0,'src/screens/OrderDetails/ExportTickets.tsx':0,'src/screens/Reservation/ReservationForm.tsx':0};new ESLint().lintFiles(Object.keys(b)).then(r=>process.exit(r.length===21&&r.every(x=>x.errorCount<=b[p.relative(process.cwd(),x.filePath).split(p.sep).join('/')])?0:1))"
```
```sh
rg -q "<WarningBanner" src/screens/Reservation/ReservationForm.tsx
rg -q "ticketPersonAfterPurchase" src/screens/Reservation/ReservationForm.tsx
rg -q "<WarningBanner" src/screens/OrderDetails/TicketCarousel.tsx
rg -q "openHolderSheet\(ticket\.contentId, ticket\.id\)" src/screens/OrderDetails/holder/HolderLockedBox.tsx
rg -q "<HolderLockedBox" src/screens/OrderDetails/TicketCard.tsx
rg -q "<HolderSheetProvider onSaved=\{onHolderSaved\}" src/screens/OrderDetails/TicketCarousel.tsx
rg -q "onHolderSaved=\{refetchAll\}" src/screens/OrderDetails/OrderDetailsScreen.tsx
rg -q "hasHolderPending\(" src/screens/OrderDetails/ExportTickets.tsx
rg -q "hasHolderPending\(" src/screens/OrderDetails/Billing.tsx
rg -q "hasHolderPending\(" src/screens/OrderDetails/hooks/useOrderPolling.ts
# superseded by PLAN-recipient-holder-details: rg -q "saveTicketHolder\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q "saveHolder\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
rg -q "holderDetailsMissing:" src/mappings/getOrderDetails.ts
rg -q "ticketPersonAfterPurchase:" src/mappings/getReservation.ts
test -s assets/images/holder_lock.svg
```

## Left out, and references
- Hardening `theater-ticket.ashx` (and any other direct ticket-PDF handler) is a Ticketing.Web/Travel change you raise.
- You enter the Greek in Transifex; `tx-push` needs your secret (→ knowledge:concerns/transifex-push-credentials.md).
- Evidence (probes, Figma nodes, census): `docs/plans/NOTES-ticket-holder-after-purchase.md`.

<!-- approver-page-end -->

Below this line is execution detail. Before you approve, read `## Exact wording`, the next section; the rest you do not
need.

## Exact wording
EN is the `t()` source; EL is what you enter in Transifex (the handoff brief's table, final 2026-11-22).

| Where | EN source | EL |
| --- | --- | --- |
| Tickets header tag | Holder details needed | Χρειάζονται στοιχεία κατόχου |
| Locked card text | Available once the holder details are filled in. | Θα είναι διαθέσιμο μόλις συμπληρωθούν τα στοιχεία κατόχου. |
| Locked card button | Fill in details | Συμπλήρωση στοιχείων |
| Order Details banner title | Your tickets are almost ready | Τα εισιτήριά σου είναι σχεδόν έτοιμα |
| Order Details banner text | Fill in the holder details and your tickets will be ready right away. | Συμπλήρωσε τα στοιχεία κατόχου και τα εισιτήριά σου θα είναι αμέσως έτοιμα. |
| Sheet title | Ticket information | Στοιχεία εισιτηρίου |
| Sheet intro | Fill in the holder details. Your ticket will be ready as soon as you save. | Συμπλήρωσε τα στοιχεία κατόχου. Το εισιτήριό σου θα είναι έτοιμο μόλις τα αποθηκεύσεις. |
| Sheet button | Save and get ticket | Αποθήκευση και λήψη εισιτηρίου |
| Success toast | Details saved. Your ticket is ready. | Τα στοιχεία αποθηκεύτηκαν. Το εισιτήριό σου είναι έτοιμο. |
| Reservation box title | Pay now, add details later | Πλήρωσε τώρα, πρόσθεσε τα στοιχεία αργότερα |
| Reservation box text | Fill in the holder details after checkout and your tickets unlock right away! | Συμπλήρωσε τα στοιχεία κατόχου μετά την πληρωμή και τα εισιτήριά σου θα είναι αμέσως έτοιμα! |
| Required error (reused, already in Transifex) | This field is required | (existing translation); the brief's "This field is required." is not used |
| Generic error (reused) | Something went wrong. Please try again. | Κάτι πήγε στραβά. Δοκίμασε ξανά. (enter it if Transifex lacks it: today it exists only as the error toast's `text1`, `src/constants/toast.ts:14`, translated dynamically at `toastConfig.tsx:30`) |
| Name label (reused) | Full Name | (existing translation); the value is "-" |

The Figma copy ("…issued once you save", "This field is mandatory.", "…unlock right away.", "Available once holder
details…") is not used; you chose the brief's strings on 2026-11-22. One exception, your choice of 2026-11-23: the
required error keeps the app's translated key, with no full stop (`TicketFormField.tsx:84`, `useSubmitReservation.ts:115`).

## Phase 1 — Implementation

### Baseline (observed at 4dd29485)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| tsc, whole repo | `node_modules/.bin/tsc --noEmit -p tsconfig.json` | main checkout, Windows Git Bash, 2026-11-22 | exit 2, 519 `error TS` lines |
| tsc, touched files | block 2, per-file node check | same | `OrderDetailsScreen` 3, `TicketDetails` 3, `ExportTickets` 2, `TicketCard` 1, `Billing` 1, `getOrderDetails` 1, `ticketPersonUtils` 1; the 14 other touched files 0 (`MoreInfoSection.tsx` measured 2026-11-23). Check RC 0 |
| eslint, touched files | block 3, line 2 | same | errors: `OrderDetailsScreen` 7; `useSubmitReservation`, `useOrderPolling`, `ManageOrder`, `Billing` 1 each; the other 16 files 0 (`MoreInfoSection.tsx`: 0 errors, 4 warnings, 2026-11-23). Check RC 0 |
| eslint, sibling-gated files | `eslint --max-warnings 0 src/types/orderDetails.ts src/mappings/getOrderDetails.ts src/api/index.ts` (block 3 line 1's tail) | same | RC 0, no warning. Approved siblings gate them with `--max-warnings 0` (`PLAN-link-order-lag.md` `### Acceptance`, `PLAN-vending-order-link.md` `### Acceptance`), and line 2 counts only errors. A `@typescript-eslint/no-shadow` warning piped in as `src/api/index.ts` (`--stdin`) → RC 1 |
| prettier, touched files | `prettier --check --end-of-line auto <file>` (block 6) | same | clean: `reservation.ts`, `getReservation.ts`, `api/index.ts`, `useSubmitReservation.ts`, `TicketCarousel.tsx`, `ExportTickets.tsx`, `Billing.tsx`, `OrderDetailsScreen.tsx`, `mapOrderDetails.test.ts` (RC 0). The other 13 touched files drift at HEAD (`MoreInfoSection.tsx` RC 1, 2026-11-23) and are excluded: formatting them whole would rewrite unrelated lines; coverage given up is their new lines' format. Dry runs: a misformatted file in a scratch copy → RC 1; a missing path (`holder/` before S1) → RC 2. Foundation step 8's prettier line (block 6 limited to the main agent's files), 2026-11-23: RC 2 at HEAD (new files missing); its four existing files RC 0 |
| device regression, BEFORE | A4's screens, Phase 2 step 4 | Android device, main agent, before Foundation step 1 | to capture: screenshots of a completed order (tickets, Share list, Billing receipt row, streaming code) and a Reservation, which A4 compares against |
| jest, mapper precedent | `jest __tests__/mapOrderDetails.test.ts` | same | 3 passed, 3 total |
| jest, load probe | scratch test importing `ticketPersonUtils.ts` | same | fails at HEAD: `TicketFormField.tsx` → `@store` → `react-native-config` (ESM, untransformed). With `DataTypeCode` in a leaf file (scratch copy) the import loads and `validateTicketPersonField('Email', …)` returns the message. `reservationPayloadUtils`, `getReservation`, `getOrderDetails` load at HEAD |
| jest, whole repo | `yarn test` | not run | excluded: the gate runs only the six named files; coverage given up is every other suite |
| criteria dry runs | blocks 1-3 | same | eslint line: HEAD RC 0, `OrderDetailsScreen` baseline 6 → RC 1. tsc per-file: HEAD RC 0, `TicketDetails` 2 → RC 1, an extra `ReservationForm.tsx` error → RC 1. New-file pattern: HEAD no match (criterion passes), a `holder/TicketHolderSheet.tsx` error line → match (fails). jest count: `33 passed, 33 total` RC 0, `1 failed, 32 passed, 33 total` RC 1. Test arm of the new-file pattern: HEAD has no `__tests__/` error line (RC 0), a `__tests__/holderValidation.test.ts` error line → RC 1. Step 8's foundation pattern: HEAD RC 0, a `src/api/ticketHolder.ts` error → RC 1, a red `nationalityCertOrder` test's TS2307 → RC 0 (excluded on purpose). Re-run 2026-11-23 after adding `keyboardAwareScrollView.d.ts` to block 2 line 4 and `MoreInfoSection.tsx` to block 2 line 5 and block 3 line 2: HEAD RC 0 for each; an error line for either file → RC 1; `MoreInfoSection` eslint baseline −1 → RC 1; a 20-entry eslint map → RC 1 |
| block 5 dry runs | each line, good and broken fixture tree | scratch dir, same | every line RC 0 on the good tree and RC 1 on the broken one: two gated `TicketCard` branches, no `isHolderPending(` read, no `validateHolder(`, no `<TicketHolderSheet`, the hook keeping its own sort, `fill="var(--fill-0, #696781)"`, and one string with a stray period. The nine lines added later, same method: `isHolderLocked = ticket.barcode === ''`; the box after `<ReservationTicketInformation`; the hook importing `buildHolderAttributes`, `mapHolderSaveError`, `parsePerFieldErrors`, `orderNationalityCertFields` and `certOptionsForNationality` without calling them; an HTML page saved as the SVG; the route written `${ticketTicketId}/holders`. At HEAD each is RC 1 or 2 (file missing). The three lines added 2026-11-23, same method: the wrapper applied to `ScrollView`; `MoreInfoSection.tsx` importing `useManageOrderOptions` and `hasHolderPending` without calling them; at HEAD RC 2, 1, 1. Two more the same day: `saveTicketHolder(` written above `validateHolder(` (this line replaced the plain `validateHolder(` grep); a `ticketsTitle` still testing `ticketsCount` alone; at HEAD RC 2, 1 |

Whole-repo tsc and eslint are replaced by per-file counts; coverage given up: defects in files this plan does not
touch. Blocks 4 and 5 (wiring) and 6 (format: it names files S1 and S2 create) are red at HEAD by construction and
turn green with the work.

### Foundation (main agent, before spawning)
Anchor edits by symbol; line numbers are advisory. Before step 1, on the Android device against production, capture
the BEFORE screenshots (Baseline row "device regression, BEFORE"): a completed order's tickets, Share list, Billing
receipt row and streaming code, and a Reservation. Phase 2 step 4 compares against them.
1. **Contracts first.** Write the six test files (33 tests in all), then run them. Expected red: every new test,
   except `reservationPayload.test.ts` (characterization, green at HEAD). The three existing `mapOrderDetails` tests stay
   green. Record the red lines.
   - **Sibling plan, left as it is.** `docs/plans/PLAN-link-order-lag.md` (`> status: approved`; its code shipped in
     `5f193819`, `2949934b` and `4953d6da`) asserts `Tests:\s+21 passed, 21 total` over three files that include
     `__tests__/mapOrderDetails.test.ts` (its `### Acceptance` and Goal O1). The three tests added below make that 24, so
     its count line fails from then on. You chose on 2026-11-23 to leave that plan untouched: do not retire or edit it.
   - The two `defaults … to false` tests assert `toBe(false)`, never `toBeFalsy()`: dropping the mapping yields
     `undefined`, which only `toBe(false)` rejects (Phase 2 step 2).
   - `reservationPayload.test.ts` compares the whole `ticketPersons` array with `toEqual`, so the per-attribute
     `ticketId` and the person-level `seatId` (`reservationPayloadUtils.ts:112`, `:115`) are pinned as well.
   - S1's brief `## Tests` names 21 (`holderValidation` 15, `reservationPayload` 2, `nationalityCertOrder` 4). S1 owns
     none of them. `nationalityCertOrder.test.ts` expectations come from reading `useNationalityCertPattern.ts` (sort
     `:21-24`, grouping `:26-52`, options `:13-14`, `:55-68`).
   - `mapOrderDetails.test.ts`, new `describe('mapOrderTickets holderDetailsMissing')`: `maps holderDetailsMissing from
     the camelCase field`, `maps holderDetailsMissing from the PascalCase field`, `defaults holderDetailsMissing to
     false`.
   - `mapReservation.test.ts`, `describe('mapReservationData ticketPersonAfterPurchase')`: `maps ticketPersonAfterPurchase
     from the camelCase field`, `maps ticketPersonAfterPurchase from the PascalCase field`, `defaults
     ticketPersonAfterPurchase to false`.
   - `holderPending.test.ts`: `isHolderPending is true only for holderDetailsMissing === true`, `isHolderPending is false
     for a missing ticket or flag`, `hasHolderPending is true when any ticket is pending`.
   - Risk areas they cover:
     - external data shape (camel, Pascal or missing keys): the mapper tests;
     - untrusted input (blank, dash, bad email or AMKA, waived fields): `validateHolder` and `buildHolderAttributes`;
     - retry and lifecycle (a re-sent save answers 31003, so the ticket counts as not fillable): `mapHolderSaveError`;
     - unchanged Reservation payload: `reservationPayload`;
     - reachability: blocks 4 and 5.
2. **Leaf enum.** Move `export enum DataTypeCode` from `TicketFormField.tsx` to `src/screens/Reservation/dataTypeCode.ts`;
   `TicketFormField.tsx` and `ticketPersonUtils.ts` import it from there (no other importer: `rg -n DataTypeCode src`).
   In `ticketPersonUtils.ts` also export the `FieldErrors` type and add `nationalityNotSelected: string` to it: S1's
   validation reads that key, and the only caller, `TicketFormField.tsx` (`fieldErrors`, passed at `:90` and `:99`),
   already supplies it. Its line count becomes 393.
3. **Types and mappers.** `OrderTicket.holderDetailsMissing: boolean` and in `mapOrderTickets`
   `holderDetailsMissing: ticket.holderDetailsMissing ?? ticket.HolderDetailsMissing ?? false`.
   `ReservationData.ticketPersonAfterPurchase: boolean` and in `mapReservationData`
   `ticketPersonAfterPurchase: raw.ticketPersonAfterPurchase ?? raw.TicketPersonAfterPurchase ?? false`. Export
   `mapTicketPersonFormFields` from `getReservation.ts`.
4. **Pending helper** `src/screens/OrderDetails/helpers/holderPending.ts`:
   `isHolderPending(ticket?: Pick<OrderTicket, 'holderDetailsMissing'> | null): boolean` (`=== true` only) and
   `hasHolderPending(tickets?: OrderTicket[] | null): boolean`.
5. **API** `src/api/ticketHolder.ts`, re-exported from `src/api/index.ts`. It mirrors `getOrderTickets`
   (`src/api/orderDetails.ts:44-61`: `httpClient`, JSON header) at
   `${Config.BASE_URL_HOME_API}/_api/orders/${encodeURIComponent(contentId)}/tickets/${ticketId}/holder`:
   - `getTicketHolderForm(contentId: string, ticketId: number): Promise<TicketHolderForm>`, with
     `TicketHolderForm = { ticketId: number; ticketPrice: number; fields: TicketPersonFormField[] }`; fields go through
     `mapTicketPersonFormFields`. It calls `httpClient.get(url, { headers })` with no `skipAuth`: `get` takes a plain
     `AxiosRequestConfig` (`src/api/httpClient.ts:199`), so `skipAuth` there is a type error. It then attaches the bearer
     token, which the route ignores (no auth attribute, Ticketing.Web `OrderController.vb:166-170`). It throws when
     `response.data.fields` is not an array: `mapTicketPersonFormFields` would turn that silently into `[]`
     (`getReservation.ts:153`), an empty form.
   - `saveTicketHolder(contentId: string, ticketId: number, attributes: HolderAttribute[]): Promise<void>`, with
     `HolderAttribute = { attributeId: string; dynamicValue: string }` and body `{ attributes }`, through
     `httpClient.post(url, { attributes }, { headers, skipAuth: true })` (`:239`).
   - On failure both log `logEvent('ticket_holder_<load|save>_failed', { status, errorCode })` and rethrow. Never pass
     the payload to `formatApiErrorParams`: it holds personal data.
6. **Context** `src/screens/OrderDetails/holder/HolderSheetContext.tsx`:
   `HolderSheetContext = createContext<HolderSheetContextValue | null>(null)` with
   `HolderSheetContextValue = { openHolderSheet: (contentId: string, ticketId: number) => void }`, and
   `useHolderSheet()` that throws `Error('useHolderSheet must be used inside HolderSheetProvider')` when null.
   `TicketCard` has one importer, `TicketCarousel`, which mounts the provider.
7. **Lock asset.** Load the Figma design-to-code guidance, call `get_design_context` on node `I9127:21374;3643:1284`
   (file `NygfMfTust1UWs30vX3qgU`), download the `icons 24px` SVG (node `I9127:21374;3643:1287`) with
   `curl -f -L -o assets/images/holder_lock.svg <url>`, confirm it is non-empty and an `<svg`. Then replace every
   `var(--<name>, <colour>)` in it with its `<colour>` fallback: react-native-svg hands a fill or stroke to
   `processColor` (`node_modules/react-native-svg/src/lib/extract/extractBrush.ts:35-48`), which rejects a CSS
   variable, so that shape would draw unpainted. Block 5 checks none is left. Add `src/types/svg.d.ts`
   declaring `*.svg` as `FC<SvgProps>` (react-native-svg-transformer; `metro.config.js:24-28`).
8. **Check the foundation, then spawn.** Blocks 2 and 3 cannot run whole yet:
   - block 3 line 1 names S1 and S2 files that do not exist, and eslint exits 2 ("No files matching the pattern");
   - the red `holderValidation` and `nationalityCertOrder` tests import S1's missing modules, so tsc adds TS2307 lines
     to the total (block 2 line 3) and to the test arm of block 2 line 4.

   Create `$T` and write the tsc output to it as block 2 lines 1-2 do. Then run block 2 line 5 (the per-file check)
   and block 3 line 2 as written, plus:
   ```sh
   rc=0; rg -q '^(src/(screens/OrderDetails/(holder/HolderSheetContext|helpers/holderPending)|api/ticketHolder|screens/Reservation/dataTypeCode|types/svg)|__tests__/(mapOrderDetails|mapReservation|holderPending|reservationPayload)\.test)' "$T" || rc=$?; test "$rc" -eq 1
   node_modules/.bin/eslint --max-warnings 0 src/screens/OrderDetails/holder/HolderSheetContext.tsx src/screens/OrderDetails/helpers/holderPending.ts src/api/ticketHolder.ts src/screens/Reservation/dataTypeCode.ts src/types/svg.d.ts __tests__/mapOrderDetails.test.ts __tests__/mapReservation.test.ts __tests__/holderPending.test.ts __tests__/reservationPayload.test.ts src/types/orderDetails.ts src/mappings/getOrderDetails.ts src/api/index.ts
   node_modules/.bin/prettier --check --end-of-line auto src/screens/OrderDetails/holder/HolderSheetContext.tsx src/screens/OrderDetails/helpers/holderPending.ts src/api/ticketHolder.ts src/screens/Reservation/dataTypeCode.ts src/types/svg.d.ts __tests__/holderValidation.test.ts __tests__/holderPending.test.ts __tests__/mapReservation.test.ts __tests__/reservationPayload.test.ts __tests__/nationalityCertOrder.test.ts src/types/reservation.ts src/mappings/getReservation.ts src/api/index.ts __tests__/mapOrderDetails.test.ts
   ```
   The prettier line is block 6 limited to your files. Before it, format exactly those files with
   `node_modules/.bin/prettier --write --end-of-line auto`; never the drifting ones you also touch
   (`types/orderDetails.ts`, `getOrderDetails.ts`, `TicketFormField.tsx`, `ticketPersonUtils.ts`; Baseline).
   Then spawn S1 and S2 in one message with the Rule 5 preamble and their brief paths.

### Workers
- S1 builds the sheet and its Reservation extractions: `docs/plans/briefs/ticket-holder-after-purchase/phase-1/s1-holder-sheet.md`.
- S2 builds the locked card, tag, banner, gates and the Reservation box: `docs/plans/briefs/ticket-holder-after-purchase/phase-1/s2-order-details-ui.md`.

Pinned seam S1 produces and S2 consumes (`src/screens/OrderDetails/holder/HolderSheetProvider.tsx`):
```ts
export default function HolderSheetProvider(props: { onSaved: () => void; children: React.ReactNode }): React.JSX.Element;
```
It renders `HolderSheetContext.Provider` around `children`, plus the sheet. The return type is `React.JSX.Element`: this
repo's `@types/react` 19 has no global `JSX` namespace, and a bare `JSX.Element` is TS2503 (as at
`src/screens/Favourites/Header.tsx:22` in the baseline).

## Phase 2 — Verification
1. Run Acceptance blocks 1-4 and blocks 5 and 6 below; all exit 0. Wiring: block 4 greps each consumer site (`rg -q
   "<HolderLockedBox" src/screens/OrderDetails/TicketCard.tsx`, the provider and banner mounts,
   `onHolderSaved={refetchAll}`, the `openHolderSheet(` call, each `hasHolderPending(` gate, the `saveTicketHolder(`
   call). Block 5 greps what block 4 cannot see:
   - the three gated `TicketCard` branches, and `isHolderLocked` taken from `isHolderPending(ticket)`;
   - the `TicketDetails`, `TicketTitle` and `ManageOrder` reads;
   - the Reservation box between contact details and ticket information;
   - the validation call written before the save call (text order; step 3 grades that an error stops the request),
     and the sheet mount;
   - the hook calling the extracted functions, and the sheet hook calling the tested helpers (attributes, error
     mapping, Teller parser, ordering, certificate options);
   - a CSS variable left in the SVG, and an asset that is not an `<svg`;
   - the holder route path;
   - the Android keyboard wrapper in the sheet, the "Manage your order" row's pending gate, and the share label's count;
   - the 11 new strings.

   A grep proves a piece is wired, not that it behaves; steps 3 and 7 grade behaviour.
   ```sh
   [ "$(rg -c '!isHolderLocked &&' src/screens/OrderDetails/TicketCard.tsx)" -ge 3 ]
   rg -q "isHolderPending\(" src/screens/OrderDetails/TicketDetails.tsx
   # superseded by PLAN-preview-fixes-3-ticket-card: rg -q "isHolderPending\(" src/screens/OrderDetails/TicketTitle.tsx
   rg -q "isHolderPending\(" src/screens/OrderDetails/ManageOrder.tsx
   # superseded by PLAN-recipient-holder-details: rg -U -q 'validateHolder\([\s\S]*saveTicketHolder\(' src/screens/OrderDetails/holder/useTicketHolderForm.ts
   rg -U -q 'validateHolder\([\s\S]*saveHolder\(' src/screens/OrderDetails/holder/useTicketHolderForm.ts
   rg -q "<TicketHolderSheet" src/screens/OrderDetails/holder/HolderSheetProvider.tsx
   rg -q "orderNationalityCertFields\(" src/screens/Reservation/useNationalityCertPattern.ts
   rg -q "certOptionsForNationality\(" src/screens/Reservation/useNationalityCertPattern.ts
   rc=0; rg -q "var\(--" assets/images/holder_lock.svg || rc=$?; test "$rc" -eq 1
   rg -q "isHolderLocked = isHolderPending\(ticket\)" src/screens/OrderDetails/TicketCard.tsx
   rg -U -q '<ReservationContactDetails />[\s\S]*<WarningBanner[\s\S]*<ReservationTicketInformation' src/screens/Reservation/ReservationForm.tsx
   rg -q "buildHolderAttributes\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
   rg -q "mapHolderSaveError\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
   rg -q "parsePerFieldErrors\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
   rg -q "orderNationalityCertFields\(" src/screens/OrderDetails/holder/useTicketHolderForm.ts
   rg -q "certOptionsForNationality\(" src/screens/OrderDetails/holder
   rg -q "<svg" assets/images/holder_lock.svg
   rg -q 'tickets/\$\{ticketId\}/holder' src/api/ticketHolder.ts
   rg -q "listenToKeyboardEvents\(BottomSheetScrollView\)" src/screens/OrderDetails/holder/TicketHolderSheet.tsx
   rg -q "useManageOrderOptions\(" src/screens/OrderDetails/MoreInfoSection.tsx
   rg -q "hasHolderPending\(" src/screens/OrderDetails/MoreInfoSection.tsx
   rg -q "shareableTicketsCount \?\? ticketsCount" src/screens/OrderDetails/ManageOrder.tsx
   node -e "const fs=require('fs');const src=process.argv.slice(1).map((p)=>fs.readFileSync(p,'utf8')).join('\n');const s=['Holder details needed','Available once the holder details are filled in.','Fill in details','Your tickets are almost ready','Fill in the holder details and your tickets will be ready right away.','Ticket information','Fill in the holder details. Your ticket will be ready as soon as you save.','Save and get ticket','Details saved. Your ticket is ready.','Pay now, add details later','Fill in the holder details after checkout and your tickets unlock right away!'];process.exit(s.length===11&&s.every((x)=>src.includes(\"'\"+x+\"'\"))?0:1)" src/screens/OrderDetails/TicketTitle.tsx src/screens/OrderDetails/holder/HolderLockedBox.tsx src/screens/OrderDetails/TicketCarousel.tsx src/screens/OrderDetails/holder/TicketHolderSheet.tsx src/screens/OrderDetails/holder/useTicketHolderForm.ts src/screens/Reservation/ReservationForm.tsx
   ```
   Block 6 (format): the new files, and the touched files that are prettier-clean at `4dd29485` (Baseline). The other
   13 touched files drift at HEAD and are not formatted whole. `--end-of-line auto`: `core.autocrlf=true` checks out
   CRLF (Baseline of `PLAN-fix-offline-cold-start.md`).
   ```sh
   node_modules/.bin/prettier --check --end-of-line auto src/screens/OrderDetails/holder src/screens/OrderDetails/helpers/holderPending.ts src/api/ticketHolder.ts src/components/WarningBanner.tsx src/screens/Reservation/dataTypeCode.ts src/screens/Reservation/nationalityCertOrder.ts src/types/svg.d.ts src/types/keyboardAwareScrollView.d.ts __tests__/holderValidation.test.ts __tests__/holderPending.test.ts __tests__/mapReservation.test.ts __tests__/reservationPayload.test.ts __tests__/nationalityCertOrder.test.ts src/types/reservation.ts src/mappings/getReservation.ts src/api/index.ts src/hooks/useSubmitReservation.ts src/screens/OrderDetails/TicketCarousel.tsx src/screens/OrderDetails/ExportTickets.tsx src/screens/OrderDetails/Billing.tsx src/screens/OrderDetails/OrderDetailsScreen.tsx __tests__/mapOrderDetails.test.ts
   ```
2. Mutation check by the main agent, one line each in the report: drop `holderDetailsMissing` from `mapOrderTickets` →
   the three mapper tests red; make `isEmptyValue` ignore "-" → `treats a dash as empty in a required field` red;
   remove the waiver → `waives a notRequiredForFreeTickets field on a free ticket` red. Restore, green.
3. Spawn a read-only `code-reviewer` over the diff: wiring, every barcode/QR/wallet/gov/PDF/receipt/streaming gate,
   no holder values in logs, Reservation behaviour unchanged, Figma fidelity of the card, tag, banner and sheet. Name
   in its prompt what no test or grep grades: Save disabled while sending (the in-flight ref); waived fields left out
   of the rendered fields; a `fields` outcome set on rendered field ids, else the generic error; Save kept disabled
   after a success; no `contentContainerStyle` on the Android keyboard wrapper (S1 brief step 6). Fix every finding, re-run blocks 1-6, one confirming review.
4. Device regression (A4) now, on an Android debug build against production data: a normal completed order and a
   normal Reservation look and behave as in the BEFORE screenshots (Baseline); Share, Billing and the streaming code
   still show. This Windows machine cannot build iOS: you run the iOS leg of A1-A4 on a Mac.
5. Knowledge, before the commit:
   - Record in `docs/knowledge/` the app-side decisions (patterns), the `OrderDetailsScreen.tsx` size in concerns (421
     lines, not grown by this plan), and one log line.
   - The `theater-ticket.ashx` gap is already recorded (→ knowledge:concerns/ticket-pdf-bypasses-www-gate.md).
   - No README or user doc changes: the copy ships through Transifex, and no command, config or setup changes.
6. Commit at the end of the unit (Rule 4), staging by name; nothing is edited after it. The live-check results below
   are recorded later, in their own commit.
7. After your prerequisites (www on preview, flagged plays P1), on one Android and one iOS device; record each result
   here. You make the preview build: point `.env` at preview (its `BASE_URL_LOGIN`, `BASE_URL_HOME` and
   `BASE_URL_HOME_API` name `*.more.com` today), then rebuild with Gradle, or on the Mac after `yarn config-clear`
   (`package.json:11`). A Metro reload keeps the old values: the debug build reads `.env` at build time
   (`android/app/build.gradle:83-84`). The `.env` edit is never staged; `git diff --quiet -- .env` exits 0 before the
   live-check commit.
   - **A1 Reservation:** the required-field flagged play shows the box and no holder fields, and payment completes. A
     non-flagged holder play still asks for holders. The excluded play shows no box and asks for holders.
   - **A2 Order Details** (2 tickets of the required play): both locked, with the tag on the visible ticket, "Full Name
     -", the lock box and the button, no barcode, QR, wallet or gov.gr block. The banner shows. Billing has no ticket
     receipt. "Manage your order" is not shown when the play has no products and no Release seat; otherwise it opens
     without a share-tickets option. Save ticket 1: toast, barcode and wallet for ticket 1 only, banner stays (no blink
     while the order refetches), "Manage your order" shows, and its option reads "Share ticket" and lists ticket 1 only. Share ticket 1 while ticket 2 is pending: the shared file's name
     starts `ticket_<contentId>_`, never `tickets_` (the whole-order PDF, `pdfHelpers.ts` `downloadAndShareTickets`).
     Save ticket 2: banner gone, receipt back, streaming code back on a streaming play. A reload keeps the state. www
     already withholds the receipt URL and the streaming code while a ticket is pending, so those two lines grade the
     server; step 3's review grades the app's own gates.
   - **A3 Sheet:** an empty required field shows "This field is required" and sends nothing (Reactotron network log).
     An invalid AMKA is blocked. An empty save on the all-optional play unlocks it. Open the sheet for one ticket on
     two devices, save on the first, then on the second: the second closes and refetches (31003). Saves sent at the
     same moment both pass (handoff §8), so wait for the first toast. A cancelled ticket shows its label and no
     lock. 31001 and 31004 cannot be triggered from the app's UI; the unit tests grade their mapping
     (`mapHolderSaveError`), and step 3's review grades showing them under the fields.
     - Type a value, open the Nationality picker, the phone prefix and a date, and pick each: the sheet comes back
       with the value still there.
     - Focus the last text field. iOS: it stays above the keyboard. Android: record where it lands; a field left under
       the keyboard is the deferred Reservation bug (notes, `## Probes`), not a stop.
     - Scroll to the end of the required play's form: the last field and the inline error sit above Save.
   - **A4 Regression:** a non-flagged order is unchanged (step 4, repeated on preview).
   - Update → knowledge:concerns/ticket-pdf-bypasses-www-gate.md if the server fix lands.

## Coverage

| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| O1 `jest` on the six contract files in block 1 passes, with the number of tests that ran asserted. | Phase 1 / Main (tests), S1 and Main (code) | block 1 |
| O2 Typecheck stays at or under the baseline of 519 `error TS` lines, with no error in any new file or contract test. | Phase 1 / Main, S1, S2 | block 2 |
| O3 eslint is clean on every new file and adds no error to a touched file; block 6 (prettier) passes. | Phase 1 / Main, S1, S2 | blocks 3 and 6 |
| O4 Live checks A1-A4 (Phase 2) pass on preview, on one Android and one iOS device, once your prerequisites land. | Phase 2 / Main (A4 on Android), you (every iOS leg; A1-A3 with Main) | Phase 2 steps 4 and 7 |
| Artifacts: `src/api/ticketHolder.ts`; `src/screens/OrderDetails/holder/` (sheet, provider, form hook, validation, locked box); `src/screens/OrderDetails/helpers/holderPending.ts`; `src/components/WarningBanner.tsx`; `src/screens/Reservation/dataTypeCode.ts`; `src/screens/Reservation/nationalityCertOrder.ts`; the lock SVG asset. | Phase 1 / Main (API, helper, enum, asset), S1 (sheet, provider, hook, validation, ordering), S2 (locked box, banner) | files named |
| Wiring: `ReservationForm.tsx` mounts the box; `TicketCard` mounts `HolderLockedBox`, which calls `openHolderSheet(`; `TicketCarousel` mounts `HolderSheetProvider` and the banner; `OrderDetailsScreen` passes `onHolderSaved={refetchAll}`; Export, Billing and the streaming flag read `hasHolderPending(`. | Phase 1 / S2 | block 4 |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- Any www, Teller, CRM or `theater-ticket.ashx` change (you raise the PDF handler gap).
- The kids-ticket minor-AMKA and in-order AMKA uniqueness checks (deferred on the web).
- Share/Transfer recipients filling in details; the split-order page (the app has none).
- `visibleWhen` gate conditions in the sheet: the holder route carries no price-list item, and the web ignores them too.
- Bringing `OrderDetailsScreen.tsx` (421) and `src/utils/pdfHelpers.ts` (500) under the 400-line cap; this plan adds no
  line to either.
- The Android POST retry in `httpClient.ts` (→ knowledge:concerns/android-post-double-send.md).
- Android keyboard avoidance for a low field, in the sheet and on the Reservation screen: a live bug, deferred by you on
  2026-11-23 (→ knowledge:concerns/gorhom-sheet-keyboard-and-footer.md).
- Cancel tickets (commented out in `ManageOrder.tsx`). Release seat is live when `isReleaseSeatAllowed`
  (`ManageOrder.tsx:71-77`) and its list keeps pending tickets (`ReleaseSeat.tsx:33`); it stays unchanged, as on the
  web, whose `ReleaseTickets.jsx:225-227` excludes only gov tickets pending verification.
