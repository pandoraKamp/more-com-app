# Notes: PLAN-ticket-holder-after-purchase

Evidence the executor does not need. Gathered 2026-11-22 at `4dd29485` (`release/1.6.0`).

## Sources
- Handoff brief: `C:\Users\GeorgeMatikas\Desktop\Ticketing.Web\docs\plans\briefs\ticket-holder-after-purchase\mobile-app-handoff.md`.
- Web plan sections read: `## What you are approving`, `## Exact wording`, `### Shared contract`, `## Amendments`, Phase 2
  step 4 (L0-L4).
- Web decisions and deferred gaps: Ticketing.Web `docs/knowledge/patterns/ticket-holder-after-purchase-decisions.md`,
  `docs/knowledge/concerns/holder-after-purchase-deferred-gaps.md`.
- Web reference read in full: `holder/holderValidation.ts`, `holder/TicketHolderDrawer.tsx`. Placement of the
  Reservation box: `reservation-page.tsx:438-443` (after `ContactInformation`, before `TicketInfo`).

## Figma (file `NygfMfTust1UWs30vX3qgU`, page "✅ Send tickets" `9127:13349`)
Only section "Ticket holder info (After purchase)" `9127:21358` was used. Frames: Order details `9127:21359`, Ticket
information `9127:21432`, Keyboard `9127:21529`, Default sheet `9127:21626`, Mandatory fields `9127:21648`, One ticket
ready `9127:21667`, All tickets ready `9127:21806`.
- Banner (`App / Banner / Warning`, `9127:21363`): bg `#fff4e5`, 1px border `#f5c26b`, radius 8, padding 12/16, gap 4,
  text `#1f1c43` 16 (title Semibold, text Regular), no icon. No Theme token has these two colours (orange 50 is
  `#fff7ec`, orange 300 `#fdca80`).
- Tickets header (`9127:21370`): label bg `#fee7c4` (orange 100), text `#6a4a1b` (orange 900) 14 Regular, padding 2/8,
  radius 4, right of "Tickets (1/5)".
- Locked area (`I9127:21374;3643:1284`): lock icon 32×32 (`I9127:21374;3643:1287`), gap 8, text `#696781`
  (darkBlue 300) 16 Regular centred, width 249, area height 105; button `#703eff` (purple 500) height 40, radius 24,
  label white 16 Semibold, full width; 9 px between area and button.
- Frame 1 shows "Pay now, add details later" on Order Details; frames 2 and 4 show "Your tickets are almost ready".
  The user chose the brief's placement on 2026-11-22.
- Figma copy differs from the brief (lock text without "the", "unlock right away.", "issued once you save", "This field
  is mandatory."). The user chose the brief's strings.

## Census (two read-only explorers, then spot reads)
- `mapOrderTickets` keeps `id` (`getOrderDetails.ts:93`) and drops the raw `ticketId`; wallet calls pass `ticket.id`
  (`TicketCard.tsx:125`, `GovBarcode.tsx:74,102`). So `ticket.id` is the route's `{ticketId}`, as the brief requires.
- Barcode consumers: `BarcodeDisplay` (returns null on `""`), `TicketCard` non-gov branch (`:110-134`), gov branches
  (`:135-155`, `:183-203`, `GovBarcode` has no empty guard). Products have their own barcodes (out of scope).
- No local ticket PDF exists. `CashPaymentPDFView.tsx` draws the pay-with-cash code ("This is not an actual ticket",
  `:108-110`); ticket PDFs come from `theater-ticket.ashx` (`pdfHelpers.ts:399-458`). The Ticketing.Web knowledge line
  "It draws barcodes into local PDFs (`CashPaymentPDFView.tsx`)" is wrong; not edited (another repo).
- `InvoiceService.vb:213-233`: `_api/invoice/download` checks `GetIncompleteTicketIds` and then redirects to
  `theater-ticket.ashx`. The app calls that handler directly, so the server check is skipped on the app's path.
- No "add all to wallet" or wallet count exists (`rg -i "allTickets|addAll|walletCount"`); `allTickets` is passed to
  `WalletButtons` but unused.
- Tickets are refetched only through the screen-local `orderTicketsMutation`; the `['orderTickets', id]` query key
  has no `useQuery`, so invalidating it does nothing. `refetchAll` (`OrderDetailsScreen.tsx:214-226`) refetches
  details, tickets, status, payment, products and, through `orderDetailsMutation.onSuccess`, the streaming code.
- `StreamingSection` renders null without a code (`:38`); the flag is `showStreamingBanner` (`useOrderPolling.ts:229`).
- The ticket receipt: `Billing.tsx:213-234` (`hasTicketsReceiptPdf`, `ticketsReceiptUrl`). The server fills
  `TicketsReceiptUrl` with `/_api/invoice/download/{contentId}` (Ticketing.Web `OrderService.vb:633`), the route that
  refuses while any ticket is pending, so the app hides it rather than offer a download that fails.
- No cached barcode: `orderTickets` is not persisted (`useOrdersStore.ts:179-184` partialize), and the PDFs are shared
  or saved to Downloads, never cached in the app.
- Sibling `PLAN-link-order-lag.md` (status `approved`) owns `__tests__/mapOrderDetails.test.ts`,
  `src/types/orderDetails.ts` and `src/mappings/getOrderDetails.ts`, but shipped in `4953d6da`; there is no live
  conflict. It should be retired with `/plan-done`.
- `TicketTitle` already reads `orderTickets` and gets `currentTicket` (1-based) from `TicketCarousel`.
- Reservation: `ReservationTicketInformation` returns null when there are no fields and no per-ticket products
  (`:135`); validation then has nothing to check.
- `TicketFormField` needs a react-hook-form `FormProvider` and reads `countryCodes`, `producer.id` and `cities` from
  stores; `CountryCodeDropdown` reads `isExpired`. Country codes are fetched by `ReservationScreen.tsx` when empty;
  cities by `ReservationTicketInformation.tsx:70-74`.
- `validateTicketPersonField` has no `Amka` case; only `collectAmkaErrors` checks an `Amka` field, together with the
  two deferred rules.
- `parsePerFieldErrors` (`useSubmitReservation.ts:189`) is private and store-free; finalize reads errors as
  `err?.response?.data ?? err?.data` (`:247`).
- `getTicketPersons` (`reservationPayloadUtils.ts:71-117`) drops blanks and `_prefix` keys, sends phones as
  `+<prefix> <digits>` (default 30), filters names, converts dates. The knowledge-base concern saying otherwise was
  stale and was corrected in place on 2026-11-22.
- `formatApiErrorParams` adds a request body only when one is passed (`analyticsHelper.ts:47-58`).
- The icon font has no lock (81 icons, `selection.json`); `react-native-svg` is used inline in three files and the SVG
  transformer is configured but unused; there is no `*.svg` module declaration.

## Probes
- jest load probe (scratch roots, `jest --rootDir . --roots <scratch>`): importing `ticketPersonUtils.ts` fails at
  `TicketFormField.tsx:8` → `@store` → `src/api/auth.ts:2` → `react-native-config` ("Cannot use import statement
  outside a module"). A scratch copy importing `DataTypeCode` from a leaf file loads, and
  `validateTicketPersonField('Email', 'not-an-email', { invalidEmail: 'bad' })` returns `'bad'`.
  `reservationPayloadUtils`, `getReservation`, `getOrderDetails` load at HEAD (3 passed).
- Criteria dry runs: see the plan's Baseline table.
- **RHF with no registered field** (pressure R1; react-hook-form 7.71.1, `createFormControl`): without defaults
  `getValues('values')` prints `undefined undefined`; with `defaultValues: { values: {} }` it prints `{}`.
  `node -e "Object.entries(undefined)"` throws `Cannot convert undefined or null to object`.
- **useForm typing** (pressure R2; scratch `a.ts`, `tsc --strict` against the repo's react-hook-form):
  - an untyped `useForm()` gives `a.ts(5,14): error TS2345: Argument of type '`values.${string}`' is not
    assignable to parameter of type '"values" | `root.${string}` | "root"'`;
  - the `_prefix` path gives the same error (`a.ts(6,14)`);
  - `useForm<{ values: HolderValues }>` reports nothing.
- **Import-name collision** (pressure R2): importing `hasNationalityCertPattern` into the hook, which declares a local
  const of that name (`useNationalityCertPattern.ts:26`), gives `hook.ts(4,9): error TS7022: 'hasNationalityCertPattern'
  implicitly has type 'any' because it does not have a type annotation and is referenced directly or indirectly in its
  own initializer.`
- **Bare `JSX` namespace** (pressure R1): tsc at HEAD already reports
  `src/screens/Favourites/Header.tsx(22,11): error TS2503: Cannot find namespace 'JSX'` (`@types/react` 19.2.13), so
  the pinned return type is `React.JSX.Element`.
- **Type-only import under jest** (pressure R1): a scratch test with `import type` from `src/api/orderDetails` passes;
  a value import fails with `SyntaxError: Cannot use import statement outside a module`.
- **SVG colours** (pressure R1): `@react-native/normalize-colors` returns `null` for a CSS `var(...)` and a number for
  hex, so a `var()` fill draws unpainted (`extractBrush.ts:35-48`).
- **eslint on an unwritten file** (pressure R1): `No files matching the pattern "src/components/WarningBanner.tsx" were
  found.`, rc 2. This is why Foundation step 8 has its own lines.
- **Sibling eslint gates** (pressure R2): `eslint --max-warnings 0 src/types/orderDetails.ts
  src/mappings/getOrderDetails.ts src/api/index.ts` gives rc 0; a `--stdin` copy with a shadowed variable gives rc 1.
- **Prettier baseline** (pressure R2, `prettier --check --end-of-line auto`, `core.autocrlf=true`):
  - 12 touched files already drift: `types/orderDetails.ts`, `getOrderDetails.ts`, `TicketFormField.tsx`,
    `ticketPersonUtils.ts`, `useNationalityCertPattern.ts`, `reservationPayloadUtils.ts`, `TicketCard.tsx`,
    `TicketDetails.tsx`, `TicketTitle.tsx`, `useOrderPolling.ts`, `ManageOrder.tsx`, `ReservationForm.tsx`;
  - 9 are clean;
  - without `--end-of-line auto`, rc 1.
- **Exit codes at HEAD** (pressure R1/R2): block 4 lines `1 1 1 2 1 1 1 1 1 1 2 1 1 1`. Block 5's first ten lines
  give `2 1 1 1 2 2 1 1 1 1`. Every block 5 line passes on a good fixture tree and fails on a broken one.
- **Server reads** (pressure R1/R2):
  - `OrderService.vb:545` (`anyPending = TicketHolderService.GetIncompleteTicketIds(...)`), `:616`
    (`showButton = deliveryAllowed AndAlso Not anyPending`), `:633` (`TicketsReceiptUrl = If(showButton, …,
    Nothing)`);
  - `TicketHolderRules.vb` IsBlank: `String.IsNullOrWhiteSpace(value) OrElse value.Trim() = "-"`;
  - email regex: app `ticketPersonUtils.ts:9` equals server `ReservationService.vb:1656`.
- **Web reads** (pressure R1/R2): `ManageYourOrder.jsx:114-115` (`nothingToPrint`); `useHolderFieldOrder.ts:49`,
  `:94-101`; `TicketHolderDrawer.tsx:83-84`, `:166`.
- **Versions:** `@gorhom/bottom-sheet` 5.2.14 (`DEFAULT_DYNAMIC_SIZING = true`, `DEFAULT_STACK_BEHAVIOR = 'switch'`).
- **Sibling history:** `PLAN-link-order-lag`'s code shipped in `5f193819`, `2949934b` and `4953d6da`.
- **Android keyboard wrapper** (folding the owner's answers, 2026-11-23):
  - Typing: a scratch `a.tsx` (`tsc --strict`, `paths` into the repo's `node_modules`) importing
    `listenToKeyboardEvents` gives `a.tsx(1,10): error TS2305: Module '"react-native-keyboard-aware-scroll-view"' has
    no exported member 'listenToKeyboardEvents'.` (rc 2). With S1 brief step 8's augmentation, wrapping
    `BottomSheetScrollView` and rendering it with `enableOnAndroid`, `extraScrollHeight`, `enableResetScrollToCoords`,
    `keyboardShouldPersistTaps` and `enableFooterMarginAdjustment` gives rc 0. The runtime export is
    `index.js:3,9`; `index.d.ts:172-181` declares only the classes.
  - Padding: the wrapper appends `{ paddingBottom }` to `[].concat(contentContainerStyle)` (`KeyboardAwareHOC.js:529`);
    `composeStyles` returns `[style1, style2]` when both are non-null (`react-native/src/private/styles/composeStyles.js`);
    gorhom reads `paddingBottom` from the composed value and adds the footer height
    (`useBottomSheetContentContainerStyle.ts:21-56`). Hence "no `contentContainerStyle` on the Android wrapper".
  - Ref and events: gorhom forwards the animated ScrollView ref (`createBottomSheetScrollableComponent.tsx`
    `:120`), reanimated forwards the inner component (`css/component/AnimatedComponent.tsx:97-106`), and
    gorhom calls a JS `onScroll` through `runOnJS` (`useScrollHandler.ts`). New architecture is on
    (`android/gradle.properties:37`); bridgeless `viewIsDescendantOf` answers `callback([isAncestor])`
    (`BridgelessUIManager.js:383`), an array the wrapper reads as truthy.
  - The wrapper's Android branch assumes the window already panned (`KeyboardAwareHOC.js:420-440`) and then scrolls a
    fixed extra amount; `adjustNothing` never pans.
  - **Device probe, 2026-11-23** (owner's request; Galaxy A16 `RFGL517Q14Y`, 1080×2340; installed debug build 1.5.1,
    native unchanged since — only version-bump commits after 2026-11-12 — running `4dd29485` JS through Metro;
    production; guest Reservation of "Athens Santa Run 2026", 1 adult ticket, left to expire):
    - keyboard top y 1232 (`dumpsys input_method`: `visibleTopInsets=1232`, `touchableRegion=(0,1232,1080,2240)`);
    - trial 1: "Σύλλογος/Club" (the lowest holder text field) at y 1619-1751; focused; the form scrolled 267 px; field
      at y ≈ 1352-1484, fully under the keyboard. `input text zz` landed in it (seen after the keyboard closed);
    - trial 2: the field moved back to y 1612-1743; focused; same 267 px scroll; field at y ≈ 1345-1476, under the
      keyboard, the cursor handle visible at the keyboard's edge;
    - a drag to reveal it closed the keyboard (`keyboardDismissMode: 'on-drag'`, `ReservationForm.tsx:35`).
    - Verdict: REFUTED on Android. Screenshots `s10`, `s11`, `s14` in the session scratchpad (not kept).
- **MoreInfoSection baselines** (2026-11-23, HEAD `4dd29485`): tsc 0 lines in the saved baseline; eslint 0 errors, 4
  warnings (`no-shadow` :32, :33; `no-inline-styles` :43, :80); `prettier --check --end-of-line auto` rc 1 (drifts).
- **Preview build:** `.env` and `.env.staging` both name `https://*.more.com` for `BASE_URL_LOGIN`, `BASE_URL_HOME`,
  `BASE_URL_HOME_API`. `android/app/build.gradle:78-83` maps a `preview` build type to `.env.preview`, which does not
  exist; debug reads `.env`. The owner chose to edit `.env` (2026-11-23).
- **A4 on preview:** checked by eye against the production BEFORE set (order 4846270765); no pre-change preview build
  and no pixel diff. Owner, 2026-11-23.
- **Web empty-drawer rule:** `ManageYourOrder.jsx:113-115`, `nothingToPrint` = a ticket pending, no dropdown option,
  no printable ticket, no product.

## Open review findings
Verdict: NEEDS REVISION (plan-review, 2026-11-22, plan bd3f6e337902)
- [folded] Phase 2 has no labeled Wiring assertion (lint `verification-mentions-wiring`) (plan-review, 2026-11-22)
- [folded] Acceptance block 2 line 1 is a non-final `&&` chain without `|| exit 1` (lint `acceptance-hazard`) (plan-review, 2026-11-22)
- [folded] 12 of block 1's 33 tests (mapOrderDetails 3 new, mapReservation 3, holderPending 3) are named nowhere, so the count cannot be checked against the foundation (plan-review, 2026-11-22)
- [folded] S1 brief step 4 hedges "mirror any date rule"; `TicketFormField.tsx:80-92` has none, and the TypeOfCertificate-without-options message (`:82-83`) is not carried over (plan-review, 2026-11-22)
- [folded] Phase 2 records knowledge (step 7) after the commit (step 5), so files change after the confirming review (plan-review, 2026-11-22)
- [folded] Contract tests name no risk-checklist area (plan-review, 2026-11-22)
- [folded] Phase 2 does not say why no README/user doc changes (plan-review, 2026-11-22)
Folded 2026-11-22; lint re-run: PASS, no warnings. The judgment folds are checked by `/pressure`'s fix-check.
Verdict: NOT READY (pressure, 2026-11-23, plan bb77a09b1385)
- [folded] Decide: `PLAN-link-order-lag`. Owner, 2026-11-23: "Ignore". It stays untouched; Foundation step 1 says its count line fails from then on (pressure, 2026-11-22)
- [folded] Decide: Android keyboard. Owner: "OK". S1 brief step 6 (platform split, no `contentContainerStyle` on the wrapper), step 8 (module declaration); page Risks (pressure, 2026-11-22)
- [folded] Decide: empty "Manage your order" drawer. Owner: "OK". S2 step 11 (`useManageOrderOptions`), step 13 (`MoreInfoSection.tsx`, scoped to orders with a pending ticket, as the web); A2; page (pressure, 2026-11-22)
- [folded] Decide: required-error copy. Owner: "OK". Page Strings bullet; Exact wording row and note (pressure, 2026-11-22)
- [folded] Decide: reaching preview. Owner: "We will create a Preview build by modifying the .env file". Phase 2 step 7 (pressure, 2026-11-22)
- [folded] Repairs R1-6, R1-33, R1-9/R2-19/R2-24. Owner: "OK" (pressure, 2026-11-22)
- [folded] Not blocking, folded on the owner's request 2026-11-23: S1 Done when gains the `saveTicketHolder(` grep; Foundation step 8 gains a prettier line for the main agent's files; the BEFORE screenshots open the Foundation; validation-before-save is a multiline order grep (block 5, S1); the share label counts shareable tickets on a pending order (S2 step 11, block 5, A2); the banner is not gated on `isLoading` (S2 step 7, A2); the header's row 2 layout is specified (S2 step 6) (pressure, 2026-11-22)
- [folded] Decide: Android keyboard in the sheet, again (the probe refuted the wrapper: 267 px scrolled, ~510 needed). Owner, 2026-11-23: "Since it is a live bug defer it for now". The sheet keeps the Reservation's wrapper (parity); page Risks, A3 and S1 Constraints treat a hidden low field on Android as the deferred bug, not a stop; Out of scope lists it. The measured-scroll fix stays on record here for later (pressure, 2026-11-23)
- [open] Claim: on iOS, `automaticallyAdjustKeyboardInsets` on `BottomSheetScrollView` keeps the focused field above the keyboard. Probe: A3 "Focus the last text field" on an iOS device (Mac leg) (pressure, 2026-11-23)

## Run log (pressure, 2026-11-22)
- **Round 1** (runner stopped once on a usage limit; resumed, and the tree was unchanged in between):
  - three `code-reviewer`s, every dimension owned;
  - 40 folds, 4 rejected: `/tmp`+jest pattern on Git Bash (probe rc 0); `mapOrderDetails.test` warnings (eslint rc 0);
    Release seat dropping pending tickets (the web keeps them); "existing translation" for two strings (static `t()`
    sources exist);
  - 0 open; 10 PLAUSIBLE claims settled (5 by probe, 3 by read, 2 by folds); lint PASS; the page changed, still 149
    lines. Codex leg skipped (no CLI).
  - Knowledge: `concerns/bare-jsx-namespace-ts2503.md`, `svg-css-var-unpainted.md`, `gorhom-nested-modal-switch.md`.
- **Round 2:**
  - four reviewers, every dimension owned;
  - 27 folds, 1 rejected: "31001 cannot be triggered from the UI" is sound, because the email regexes match;
  - 1 open (the iOS keyboard); 2 probed; lint PASS; the page changed, still 149 lines. Codex leg skipped.
  - Knowledge: `concerns/gorhom-sheet-keyboard-and-footer.md`.
- **External pass:** off. **Unowned dimensions:** none.
- **Fix-check:** 67 folds.
  - 60 pass, 2 superseded (R1-14's save-path cancel by R2-22; R1-27 by R2-2).
  - 5 fail: R1-6, R1-9, R1-33, R2-19, R2-24. Each was repaired once by the main agent and is listed above for
    acceptance.
  - Its other notes (non-blocking, not folded):
    - S1 Done-when lacks block 4's `saveTicketHolder(` grep;
    - Foundation runs no prettier on the main agent's block-6 files;
    - the BEFORE device screenshots are in the Baseline but in no Foundation step;
    - Phase 2 step 1's "validation before the save" is proven only as a call, not as an order;
    - the page's `Yours to decide:` names only the sibling-plan choice.
- **Lint after repairs:** PASS. Fold marker at line 150. Any earlier page-sufficiency result is out of date; none had
  run.
- **Owner answers folded (2026-11-23):** five decisions and the repairs, by the main agent. Two new facts were found while
  folding, both probed or read (`## Probes`, Android keyboard wrapper): the wrapper needs a module declaration (TS2305),
  and a `contentContainerStyle` on it loses the keyboard padding. One claim was widened to Android. The page changed
  (drawer, strings, keyboard risk, decisions line), still 149 lines. Changed acceptance lines dry-run at HEAD and on
  broken fixtures (Baseline). Lint: `VERDICT: PASS`, no notes.
- **Not-blocking points folded (2026-11-23, owner's request):** seven, below the fold and in the briefs; the page did not
  change. New and changed acceptance lines dry-run at HEAD and on good and bad fixtures (Baseline). The banner fold
  rests on a read: `refetchAll` does not clear tickets, `orderTicketsMutation.onSuccess` replaces them
  (`OrderDetailsScreen.tsx:142-150`, `:213-225`), and only the `contentId` effect clears them (`:239`). Lint:
  `VERDICT: PASS`, no notes.
- **Android keyboard probe (2026-11-23):** run on the Samsung on the owner's request; REFUTED (`## Probes`). The plan
  and S1 brief still carry the wrapper; they change only after the owner answers the new Decide item.
- **Deferral folded (2026-11-23):** the owner deferred the Android fix; page Risks line rewritten (still two lines), A3
  and S1 Constraints adjusted, Out of scope gained a line. Metro stopped and the device's port forward removed.

## Production re-run on the merged build (2026-11-24)
These are not step 7 results: step 7 still waits for www with holder support. This run checks the merged
`release/1.6.0` (`7f14b02d`, share tickets included) on production, where www is not deployed.
- **Setup:** Galaxy A16 `RFGL517Q14Y`, debug APK `d16f46fc` (native code identical to `7f14b02d`), with Metro JS.
  Account A.
- **A4 PASS on the merged build:**
  - Order 4846270765 tickets view matches `before-order-1-tickets.png` pixel for pixel. `imgdiff.py`: 0.0489%, only
    the translucent system nav bar at y 2249-2295.
  - Its Manage sheet shows "Share ticket" only.
  - Order 5360064751 (2 tickets, holders saved on dev): both cards show the holder name, QR and both wallet buttons.
    No holder tag, lock, banner or share label. Manage: "Share tickets separately". Billing: "Download receipts".
- **Reservation on production (Kiosk Test, 1 ticket, reservation `06ab634a-…`, left to expire unpaid):**
  - Play 131952 carries `ticket-person-after-purchase=true` in the production DB since the dev run. Production www does
    not read it yet.
  - So the app shows the holder fields (Όνομα, Επίθετο, a checkbox, required Email) and no "Pay now, add details
    later" box. This is the A1 "non-flagged holder play still asks for holders" path.
  - Pay now with an empty Email shows "This field is required." and the Terms error, and sends no request.
  - With the Email filled, `POST _api/reservations/{id}/finalize` → 200, and the Viva payment page (€1,00) opens.
    Payment was not made.
  - The existing checkout step also sent `PUT login.more.com/api/Users`. It rewrites the profile with its stored values
    (`ReservationPaymentMethods.tsx:122-149`, `shouldUpdateMobile`). This is pre-existing, not this feature.
- **Observation for the owner:** the play's checkbox holder field shows the label `?????` in the app. Likely a
  non-Unicode label on the attribute (set up on dev). The JSON body was not logged, so the label source is unverified.
- **Not runnable until www is deployed:** A1 box, A2, A3, the merge-seam checks (recipient lock, share label over the
  holder tag), and the PDF filename check.
