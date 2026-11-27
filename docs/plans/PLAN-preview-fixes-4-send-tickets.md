# Fix: preview-run batch 4, Send tickets layout (S6, S7, S8, S9, S10, S11)

> status: approved 2026-11-27 — earlier review verdicts out of date; the fold's fix-check of 2026-11-27 replaced a re-review
> scope: confirmed 2026-11-27 — "Fix batch 4 of the preview-run issues (S6, S7, S8, S9, S10, S11) on release/1.6.0"
> (owner's decisions in `docs/handoffs/2026-11-25-preview-run-fixes.md`, batch 4, and
> `docs/knowledge/patterns/design-source-precedence.md`)

## Problem
Batch 4 of the preview device run (→ knowledge:concerns/preview-device-run-2026-11-25.md). The prototype
(`docs/design/prototype.html`) draws its sheets outside the `.mc.a` app frame, so their text is 16px like the app's
`body2`; values in brackets below are the prototype's. Files: `src/screens/OrderDetails/sendTickets/`.

| # | What is wrong, and the evidence | Cost of doing nothing |
| --- | --- | --- |
| S6 | Step 2 draws a label only on a shared row (`SelectTicketRow`, `row.state !== 'available'`); the prototype's step 2 uses the card's label, so a ticket missing holder details shows "Holder details needed". | The pending ticket looks ready in step 2. |
| S7 | Step 2: every row ends in a divider, the last too; the footer has no top border [`#edf1f6`]; checkbox 20 [24] (`SelectTicketRow`, `SelectStep` `footer`). | A stray line over the footer. |
| S8 | Step 1 (`MethodStep`): card title 18 [16]; description `#696781` [`#0d0c1c`]; title gap 4 [8]; the disabled Transfer card has no arrow [arrow at 60%]. | Cards unlike the design. |
| S9 | Step 3 (`ShareStep`): field-to-Share gap 8 [24]; intro gap 24 [16]; "or" margins 24 [16], colour `#696781` [`#a8abaf`]; descriptions `#696781` [`#0d0c1c`]; field error 4 [8] under the field. | Step 3 unlike the design. |
| S10 | Cancel confirm (`CancelShareConfirm`): `ButtonPair horizontal` puts "No" left of "Yes, cancel"; the app frame stacks them, "Yes, cancel" on top, gap 8 (`.dev.app .m-btns`). | Unlike the design. |
| S11 | Signed-out step (`SendTicketsFlow`, `GuestStep`): plain 16 text, no image [96 image, centred 18 extrabold heading, gaps 16]. | A bare prompt. |

## Goal
- **Observables:**
  - Block 1: `__tests__/sendTicketsLayout.test.tsx` passes 3 of 3 (3 of 3 red at HEAD); the jest suite without
    `App.test.tsx` passes with at least 135 tests.
  - Block 2: the eight written files stay ESLint- and Prettier-clean with no tsc error (as at HEAD); repo tsc ≤ 509.
  - Device, AFTER in Phase 2 against Phase 1's BEFORE (Samsung, bounds, screenshots, pixels; 1dp = 2.8125px):
    - S6: on order 3565554037 step 2, tickets 1 and 4 show "Holder details needed", ticket 3 "Shared, not accepted
      yet", ticket 2 no label; the ticket header's holder pill is unchanged.
    - S7: no divider under the last row; the footer's top border `#edf1f6` reaches both sheet edges; checkboxes
      24dp (BEFORE 20dp).
    - S8: step 1 title-to-description gap 8dp, a dark description, a smaller title, an arrow on Transfer.
    - S9: step 3 gaps change by the dp the table names; "or" `#a8abaf`; the empty-email error 8dp under the field.
    - S10: "Yes, cancel" above "No", both full width, 8dp apart; "No" returns to step 2; "Yes, cancel" cancels.
    - S11: signed out, the guest step shows a 96dp image centred over a centred extrabold heading and Sign in.
    - E1-E5 (answer 2 (a)): "Select all", step 3's description-to-field and the confirm's text-to-buttons gaps 8dp
      smaller; the row divider `#d8dbe0`; step 3's block titles smaller.
  - BEFORE: Phase 1 step 1 records each symptom on the device; block 1 is red at HEAD and every line of blocks 3-6
    exits 1 (Baseline).
- **Artifacts:** `__tests__/sendTicketsLayout.test.tsx`; `assets/images/login_3d.png` (answer 1 (a)); `HolderTag`
  exported from `src/screens/OrderDetails/TicketTitle.tsx`.
- **Wiring:** blocks 3-5 grep each consumer (row label, row divider, footer, step 1 cards, step 3 styles, confirm
  buttons, guest step); block 6 proves the retired forms are gone.

## What you are approving
- **S6:** step 2 reuses the ticket header's holder pill (`HolderTag`, now exported from `TicketTitle.tsx`) on an
  available row whose ticket misses holder details; a share label wins, as on the card. Selection does not change: a
  pending ticket stays selectable, as in the prototype.
- **S7:** a divider between rows only (16 above and below it; 16 under the last row, before the footer); the footer
  gets a 1px `grey[500]` top border across the sheet's full width; checkbox 24 (its skeleton bone too).
- **S8:** card title `body2` semibold, title gap 8, description `darkBlue[900]`; Transfer gets the arrow at the card's
  60% opacity.
- **S9:** gaps 24 (field to Share), 16 (intro), 16 (above and below "or"); "or" `grey[700]`; descriptions
  `darkBlue[900]`; field error 8 under the field.
- **S10:** "Yes, cancel" (primary) on top, "No" (outline) below, full width, gap 8; the same handlers as today.
  `ButtonPair` itself does not change (other screens use it).
- **S11:** image 96 centred, gap 16, today's text as a centred `body1` extrabold heading (the app's sheet-title style),
  gap 16, Sign in.
- **E1-E5, five more prototype values (your answer 2 (a)):** step 2 "Select all" to the first row 16 (24 today), row
  divider `grey[600]` `#d8dbe0` (`grey[500]` today), step 3 block titles `body2` (18 today, as S8's), step 3
  description to field 16 (24 today), cancel-confirm text to buttons 16 (24 today).
- No new text, no Transifex push. JS and one PNG (Metro serves it to the debug build: no rebuild). Then knowledge.

`Yours to decide:` none left. Answered 2026-11-27: 1 (a) the prototype's sign-in image (a person with tickets) as
`assets/images/login_3d.png`, cut byte for byte from the prototype, not the app's `profile_3d.png`; batch 5's I4 uses
it too. 2 (a) E1-E5 change too. Test order 3565554037 confirmed.

## Ownership and order
| Subagent | Agent | Files Owned (write) | Files Read-Only | Brief |
| --- | --- | --- | --- | --- |
| Subagent 1 — send tickets layout | `software-engineer` | `src/screens/OrderDetails/sendTickets/SelectTicketRow.tsx`, `src/screens/OrderDetails/sendTickets/SelectStep.tsx`, `src/screens/OrderDetails/sendTickets/MethodStep.tsx`, `src/screens/OrderDetails/sendTickets/ShareStep.tsx`, `src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx`, `src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx`, `src/screens/OrderDetails/TicketTitle.tsx` | `__tests__/sendTicketsLayout.test.tsx`, `assets/images/login_3d.png`, `src/screens/OrderDetails/helpers/holderPending.ts`, `src/components/buttons/*`, `src/theme/index.ts`, `docs/design/prototype.html` | `docs/plans/briefs/preview-fixes-4-send-tickets/phase-1/s1-send-tickets.md` |
| Main agent | — | `__tests__/sendTicketsLayout.test.tsx`, `assets/images/login_3d.png`, `docs/knowledge/**`, `docs/plans/NOTES-preview-fixes-4-send-tickets.md`, `docs/handoffs/2026-11-25-preview-run-fixes.md`; review and device-check fixes in Subagent 1's files only, after it reports | `docs/design/prototype.html` | — |

NO FILE OVERLAP between subagents confirmed. One subagent: small edits in seven files (grouped, not one per issue).
Sibling plans, all committed, list these files too: `PLAN-share-tickets` all seven (`sendTickets/*`, `TicketTitle`);
`TicketTitle.tsx` batch 3 and `PLAN-ticket-holder-after-purchase`; `ShareStep`, `CancelShareConfirm` batch 1;
`ShareStep`, `SendTicketsFlow` batch 2. Their 12 acceptance lines over these files give the same result after the edits.
Order: BEFORE on the device; contract test red and the image (main agent); Subagent 1; blocks 1-6 and review; Phase 2.
Only the main agent commits: plan, notes, brief and the planning knowledge at approval; after Phase 2 `fix [send
tickets]` (seven files, the test, the image) and `docs [knowledge]`. Never `.env`, the handoff, `docs/design/`.

## Risks and stop conditions
- **Guest path not yet run on a device** (batch 2 left it grep-only). Signed out, an order link
  (`/gr-el/order-details/<contentId>`) should open Order Details with "Send tickets" for reason `guest`
  (`DESIGN-share-tickets.md`, Visibility). If no signed-out screen offers it, S11 is graded by grep only: report it.
- **Sign-out and sign-in of account A** in a custom tab (one cycle: BEFORE ends signed out, Phase 2 signs in). Stop and
  ask you if A cannot sign in again (→ knowledge:concerns/sign-in-lost-after-custom-tab.md).
- **Footer border:** stop if it does not reach both sheet edges (a clipped negative margin); fix in `SelectStep` only.
- **Shared code:** `TicketTitle` gains only `export` (its header pill is re-checked); `Divider` and the buttons
  do not change.
- **Data (Kiosk Test 3565554037, which you confirmed):** cancel ticket 3's pending share to account B with "Yes,
  cancel", then share it again by email to B (B gets one email); an empty-email Share (no request). No purchase, no
  CVV, no Teller change. If the cancel or the new share fails: record the message, change nothing else, report.
- Stop if block 1 passes at HEAD or fails after Subagent 1. A device check needing a code change pauses Phase 2: fix in
  Subagent 1's files only, then blocks 1-6, one confirming review, Phase 2 again. Not on the device: iOS (no Mac).

## Proof
Main agent: blocks 1-6 (Git Bash, repo root; `sh -ex` names a failing line), `code-reviewer`, one confirming review.

### Acceptance
```sh
test "$(MSYS_NO_PATHCONV=1 npx jest --ci --json __tests__/sendTicketsLayout.test.tsx --testPathIgnorePatterns /build/ | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.numPassedTests+'/'+r.numTotalTests")" = 3/3
test "$(MSYS_NO_PATHCONV=1 npx jest --ci --json --testPathIgnorePatterns /node_modules/ /build/ __tests__/App.test.tsx | node -p "const r=JSON.parse(require('fs').readFileSync(0,'utf8'));r.success&&r.numTotalTests>=135")" = true
```
```sh
npx eslint --max-warnings 0 src/screens/OrderDetails/sendTickets/SelectTicketRow.tsx src/screens/OrderDetails/sendTickets/SelectStep.tsx src/screens/OrderDetails/sendTickets/MethodStep.tsx src/screens/OrderDetails/sendTickets/ShareStep.tsx src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx src/screens/OrderDetails/TicketTitle.tsx __tests__/sendTicketsLayout.test.tsx
rc=0; npx tsc --noEmit -p . | rg -q '^(src/screens/OrderDetails/(sendTickets/(SelectTicketRow|SelectStep|MethodStep|ShareStep|CancelShareConfirm|SendTicketsFlow)|TicketTitle)\.tsx|__tests__/sendTicketsLayout\.test\.tsx)\(' || rc=$?; test "$rc" -eq 1
test "$(npx tsc --noEmit -p . | rg -c '^(src|__tests__)/')" -le 509
npx prettier --check --end-of-line auto src/screens/OrderDetails/sendTickets/SelectTicketRow.tsx src/screens/OrderDetails/sendTickets/SelectStep.tsx src/screens/OrderDetails/sendTickets/MethodStep.tsx src/screens/OrderDetails/sendTickets/ShareStep.tsx src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx src/screens/OrderDetails/TicketTitle.tsx __tests__/sendTicketsLayout.test.tsx
```
```sh
rg -q '^export const HolderTag = \(\) => \{' src/screens/OrderDetails/TicketTitle.tsx
test "$(rg -c "if \(row\.state !== 'available'\) return <ShareLabel kind=\{row\.state\} name=\{row\.recipientName\} />;|return isHolderPending\(row\.ticket\) \? <HolderTag /> : null;|<View style=\{styles\.labelRow\}>\{label\}</View>|\{isLast \? null : \(|<Divider color=\{Theme\.colors\.grey\[600\]\} />|size=\{24\}" src/screens/OrderDetails/sendTickets/SelectTicketRow.tsx)" = 6
test "$(rg -c 'isLast=\{index === rows\.length - 1\}|width: 24, height: 24, marginRight: 8' src/screens/OrderDetails/sendTickets/SelectStep.tsx)" = 2
rg -U -q '</Pressable>\s*<Spacer spacing=\{16\} />\s*\{rows\.map\(\(row, index\) => \(' src/screens/OrderDetails/sendTickets/SelectStep.tsx
rg -U -q 'footer: \{\s*marginHorizontal: -16,\s*paddingHorizontal: 16,\s*paddingTop: 16,\s*borderTopWidth: 1,\s*borderTopColor: Theme\.colors\.grey\[500\],\s*\},' src/screens/OrderDetails/sendTickets/SelectStep.tsx
```
```sh
test "$(rg -c '<Spacer spacing=\{8\} />|chevron-bold' src/screens/OrderDetails/sendTickets/MethodStep.tsx)" = 4
rg -U -q "<View style=\{styles\.muted\}>\s*<MoreIcons name=\{'chevron-bold'\} size=\{24\} color=\{Theme\.colors\.darkBlue\[900\]\} />" src/screens/OrderDetails/sendTickets/MethodStep.tsx
rg -U -q 'fontSize: Theme\.fonts\.fontSize\.body2,\s*\},\s*description: \{\s*color: Theme\.colors\.darkBlue\[900\],' src/screens/OrderDetails/sendTickets/MethodStep.tsx
rg -U -q '<Spacer spacing=\{24\} horizontal />\s*<PrimaryButton' src/screens/OrderDetails/sendTickets/ShareStep.tsx
rg -U -q '<ShareIntro count=\{props\.ticketIds\.length\} />\s*<Spacer spacing=\{16\} />' src/screens/OrderDetails/sendTickets/ShareStep.tsx
rg -U -q 'blockTitle: \{\s*color: Theme\.colors\.darkBlue\[900\],\s*fontFamily: Theme\.fonts\.fontFamily\.semibold,\s*fontSize: Theme\.fonts\.fontSize\.body2,\s*\},\s*blockText: \{\s*color: Theme\.colors\.darkBlue\[900\],' src/screens/OrderDetails/sendTickets/ShareStep.tsx
rg -U -q "emailRow: \{\s*flexDirection: 'row',\s*alignItems: 'flex-start',\s*\}," src/screens/OrderDetails/sendTickets/ShareStep.tsx
rg -U -q 'fieldError: \{\s*marginTop: 8,' src/screens/OrderDetails/sendTickets/ShareStep.tsx
rg -U -q "orRow: \{\s*flexDirection: 'row',\s*alignItems: 'center',\s*marginVertical: 16,\s*\},\s*orLine: \{[^}]*\},\s*orText: \{\s*marginHorizontal: 16,\s*color: Theme\.colors\.grey\[700\]," src/screens/OrderDetails/sendTickets/ShareStep.tsx
```
```sh
rg -U -q "<PrimaryButton primaryLabel=\{t\('Yes, cancel'\)\} onPress=\{confirm\} isLoading=\{busy\} isDisabled=\{busy\} />\s*<Spacer spacing=\{8\} />\s*<SecondaryButton label=\{t\('No'\)\} onPress=\{onNo\} isDisabled=\{busy\} outline />" src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx
test "$(rg -c '<Spacer spacing=\{16\} />' src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx)" = 2
rg -q "^const signInImage = require\('\.\./\.\./\.\./\.\./assets/images/login_3d\.png'\);" src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx
rg -U -q '<Image source=\{signInImage\} resizeMode="contain" style=\{styles\.guestImage\} />\s*<Spacer spacing=\{16\} />\s*<Text style=\{styles\.guestTitle\}>' src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx
rg -U -q "guestImage: \{\s*width: 96,\s*height: 96,\s*alignSelf: 'center',\s*\},\s*guestTitle: \{\s*color: Theme\.colors\.darkBlue\[900\],\s*fontFamily: Theme\.fonts\.fontFamily\.extrabold,\s*fontSize: Theme\.fonts\.fontSize\.body1,\s*textAlign: 'center'," src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx
test "$(node -p "require('crypto').createHash('sha256').update(require('fs').readFileSync('assets/images/login_3d.png')).digest('hex')")" = fdf1c8a146382895eaf07ff80dbed917ea2bebb5d2fe34f94d56dea407b6f58f
```
```sh
rc=0; rg -q 'ButtonPair|<Spacer spacing=\{24\} />' src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'darkBlue\[300\]|<Spacer spacing=\{4\} />|fontSize\.body1' src/screens/OrderDetails/sendTickets/MethodStep.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'size=\{20\}|^      <Divider />' src/screens/OrderDetails/sendTickets/SelectTicketRow.tsx || rc=$?; test "$rc" -eq 1
rc=0; rg -q 'styles\.text\}|paddingTop: 8,|marginTop: 4,|marginVertical: 24,' src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx src/screens/OrderDetails/sendTickets/ShareStep.tsx || rc=$?; test "$rc" -eq 1
```

## Left out, and references
- Unchanged: `ButtonPair`, `Divider`, `ShareLabel`, the ticket card. Field and button heights stay 48 (the prototype's
  app frame uses 40 app-wide). Batch 5 (accept screen, Orders list); H2, H9, X2 and the handoff's out-of-scope list.
- Notes (probes, baselines, dry runs, prototype values): `docs/plans/NOTES-preview-fixes-4-send-tickets.md`.

<!-- approver-page-end -->

## Phase 1 — Implementation
### Baseline (observed at af575b65)

| Gate | Command | Where it ran | Observed |
| --- | --- | --- | --- |
| jest, contract | block 1, line 1 | Git Bash, Windows | the file does not exist at HEAD; its text on a HEAD copy of `src/` (`build/probe-b4h`): 3 of 3 red, each for its issue (notes) |
| jest, suite | block 1, line 2 | Git Bash, Windows | success, 25 suites, 132 tests (`App.test.tsx` cannot load); the 3 new cases make 135 |
| eslint | block 2, line 1 | Git Bash, Windows | the seven source files clean (rc 0); the test's text clean on the probe |
| tsc, these files | block 2, line 2 | Git Bash, Windows | no line for any of the eight files (544 in all: 509 `src/`, the rest `build/` copies, hence the `^` anchor) |
| tsc, all of `src/` | block 2, line 3 | Git Bash, Windows | 509 |
| prettier | block 2, line 4 | Git Bash, Windows | the seven files clean; the test's text clean on the probe |
| wiring greps | blocks 3-6, 24 lines | Git Bash, Windows | each exits 1 on the HEAD copy and 0 on the edited copy (`build/probe-b4`, the brief's edits, Prettier-clean) |

1. **BEFORE on the device (main agent).** Setup as Phase 2. App in English, account A, order 3565554037 → Manage your
   order → Send tickets. Never press Back with a sheet open (X2: it also pops Order Details); close by tapping outside.
   Screenshots under `build/preview-b4/`, bounds and pixels in the notes file under a dated heading.
   - **Step 1:** bounds of the "Share" title and its description, of the Transfer card and its text; the darkest pixel
     inside the description's bounds; screenshot (no arrow on Transfer).
   - **Step 2** (Share): bounds of "Select all", of every checkbox node and label text node, of each row's last node and
     of Continue; scroll to the end: screenshot of the last row, its divider and the footer.
   - **Step 3** (ticket 2 only → Continue): bounds of the intro, both block titles and descriptions, the email field,
     Share, "or" and its row; the darkest pixel of "or"; Share with the field empty: bounds of "Enter an email address.".
   - **Cancel confirm** (step 2 → ticket 3 "Cancel share"): bounds of the text, "No" and "Yes, cancel"; tap "No".
   - **Header pill** (close the sheet): ticket 1's card header: bounds of the "Holder details needed" text and its
     pill (`HolderTag`); screenshot.
   - **Guest** (S11): sign A out (Profile); `adb shell am start -a android.intent.action.VIEW -d
     "https://preview.more.com/gr-el/order-details/60451d02-0c00-43be-acee-b50f00dc40e8" -p com.more.morecom` (then the
     `www.more.com` form); Manage your order → Send tickets: screenshot and bounds. Stay signed out for Phase 2 step 1.
     If no signed-out screen offers Send tickets, record what showed, sign A in again and report (Risks).
   A symptom that does not show at HEAD is reported as such.
2. **Contract test, red (main agent).** `rm -rf build/probe-b4 build/probe-b4h` (planning copies). Write
   `__tests__/sendTicketsLayout.test.tsx` exactly as the brief's Tests section. Run `npx jest --ci` on it: 3 of 3 fail
   (S6 no holder pill; S7 three dividers; S10 "No" before "Yes, cancel"). Risk areas: external data shape (S6:
   `holderDetailsMissing` and the share state together); lifecycle and wiring (S10: each button's handler).
3. **The image (main agent; answer 1 (a)).** Cut it from the prototype; a binary file cannot go through Write:
   `node -e "const fs=require('fs');const m=fs.readFileSync('docs/design/prototype.html','utf8').match(/\"login3d\": \"data:image\/png;base64,([A-Za-z0-9+\/=]+)\"/);fs.writeFileSync('assets/images/login_3d.png',Buffer.from(m[1],'base64'))"`.
   Block 5's last line then holds (34,350 bytes, 248×248, transparent corners).
4. **Implement (Subagent 1).** Spawn `software-engineer` with the Rule 5 preamble and its brief path. Its check is the
   brief's Done-when, with one Red proof per test.
5. **Gates.** Blocks 1-6. Then a read-only `code-reviewer` over `git diff` plus the two untracked files; fix every
   finding, re-run the blocks, one confirming review.

## Phase 2 — Verification
On the Samsung `RFGL517Q14Y`, main agent, app in English. Setup: Metro (`npx react-native start`), `adb -s RFGL517Q14Y
reverse tcp:8081 tcp:8081`; LogBox silenced as in `PLAN-preview-fixes-3-ticket-card.md` Phase 2. Bounds: `adb exec-out
uiautomator dump /dev/tty` (`PYTHONIOENCODING=utf-8`); pixels: `adb exec-out screencap -p > build/preview-b4/<n>.png`,
then PowerShell `[System.Drawing.Bitmap]::new('<abs path>').GetPixel(x, y)`. dp in px: 8 = 22.5, 16 = 45, 24 = 67.5,
96 = 270; each check ±3px. Account A's password: from the conversation, typed on the device, never into a file.

0. **Wiring.** Re-run blocks 3-6 on the tree Metro serves; `curl -X POST localhost:8081/reload`.
1. **S11** (signed out from Phase 1): the order link again → Send tickets: the image node 270×270, left 405 (centred);
   heading centred, extrabold (screenshot); 45 from the image's bottom to the heading's top and from the heading's
   bottom to Sign in's top; Sign in x 45-1035. Tap Sign in, sign in as A; record whether the sheet restarts at step 1
   or the screen remounts (today's behaviour, D6 in `DESIGN-share-tickets.md`).
2. **S8** (3565554037, step 1): title-to-description gap 22.5 (BEFORE 11.25); the title's text height below BEFORE's;
   the description's darkest pixel within 0x30 per channel of `#0d0c1c`; an arrow on Transfer, muted (screenshot).
3. **S6, S7** (step 2): label nodes: tickets 1 and 4 "Holder details needed" (pill pixel `#fee7c4` ±8), ticket 3
   "Shared, not accepted yet", ticket 2 none. Checkbox nodes 67.5 (BEFORE 56.25). At the end of the list no divider
   under ticket 4 (white pixels down to the footer); the footer border `#edf1f6` at x 5 and x 1075. E1, E2:
   "Select all" to the first row 22.5 less than BEFORE; the divider between rows `#d8dbe0` ±8.
4. **S9** (ticket 2 → Continue): field-to-Share gap 45 more than BEFORE; intro to "Send by email" 22.5 less; above and
   below "or" 22.5 less each; "or" darkest pixel within ±16 of `#a8abaf`; descriptions dark as step 2; empty Share: the
   error 11.25 lower under the field than BEFORE. E3, E4: block title height below BEFORE's; description to field
   22.5 less.
5. **S10** (step 2 → ticket 3 "Cancel share"): "Yes, cancel" above "No", both x 45-1035, 22.5 apart; E5: the
   text-to-buttons gap 22.5 less than BEFORE. "No": step 2 again. "Cancel share" → "Yes, cancel": "Share cancelled.",
   the sheet closes; reopen step 2: ticket 3 now shows "Holder details needed". Select ticket 3 → Continue → account
   B's email → Share: "Tickets shared. We’ve let them know."; ticket 3 shows "Shared, not accepted yet" again. If the
   cancel or the share fails, record the message, change nothing else and report (Risks, Data).
6. **Header pill** (S6's export): ticket 1's card header shows "Holder details needed" with the text and pill bounds
   of Phase 1 step 1 (±3) (screenshot).
7. **Docs and knowledge.** The owner's answers and the image are recorded at planning (design-source-precedence page;
   prototype-reading page). Via `knowledge-add.py`: a "Batch 4 fixed and device-checked" section on the
   preview-device-run page. Via `knowledge-replace.py`: the ticket-card-label page's section "One ticket label drives
   the header pill and the card border" gains that step 2 draws `HolderTag` too; the prototype-reading page's image
   section, if what shipped differs from it. One `log.md` entry. Handoff: batch 4 "done" with results; batch 5 notes:
   3565554037 ticket 3's new email share to B, and `login_3d.png` at 96 for I4 (answer 1 (a)). No README change.

Regression test: block 1 (`__tests__/sendTicketsLayout.test.tsx`), each case with its mutation (brief, Tests). The
look is grep-pinned (blocks 3-6) and device-checked against Phase 1's BEFORE. Grep only, no device step (the report
says so): iOS; the guest step if Risks' path fails.

## Coverage

| Requirement (verbatim from ## Goal) | Owning phase / subagent | Built by (file or command) |
| --- | --- | --- |
| Block 1: `__tests__/sendTicketsLayout.test.tsx` passes 3 of 3 (3 of 3 red at HEAD); the jest suite without `App.test.tsx` passes with at least 135 tests. | Phase 1 / main agent (step 2) and Subagent 1 | the test; `SelectTicketRow.tsx`, `SelectStep.tsx`, `CancelShareConfirm.tsx`, `TicketTitle.tsx` |
| Block 2: the eight written files stay ESLint- and Prettier-clean with no tsc error (as at HEAD); repo tsc ≤ 509. | Phase 1 / Subagent 1 and main agent (test) | the seven owned files, the test |
| Device, AFTER in Phase 2 against Phase 1's BEFORE (Samsung, bounds, screenshots, pixels; 1dp = 2.8125px): | Phase 1 / main agent (step 1); Phase 2 / main agent | the sub-rows below |
| S6: on order 3565554037 step 2, tickets 1 and 4 show "Holder details needed", ticket 3 "Shared, not accepted yet", ticket 2 no label; the ticket header's holder pill is unchanged. | Phase 1 / Subagent 1; Phase 2 steps 3, 6 | `SelectTicketRow.tsx`, `TicketTitle.tsx` |
| S7: no divider under the last row; the footer's top border `#edf1f6` reaches both sheet edges; checkboxes 24dp (BEFORE 20dp). | Phase 1 / Subagent 1; Phase 2 step 3 | `SelectTicketRow.tsx`, `SelectStep.tsx` |
| S8: step 1 title-to-description gap 8dp, a dark description, a smaller title, an arrow on Transfer. | Phase 1 / Subagent 1; Phase 2 step 2 | `MethodStep.tsx` |
| S9: step 3 gaps change by the dp the table names; "or" `#a8abaf`; the empty-email error 8dp under the field. | Phase 1 / Subagent 1; Phase 2 step 4 | `ShareStep.tsx` |
| S10: "Yes, cancel" above "No", both full width, 8dp apart; "No" returns to step 2; "Yes, cancel" cancels. | Phase 1 / Subagent 1; Phase 2 step 5 | `CancelShareConfirm.tsx` |
| S11: signed out, the guest step shows a 96dp image centred over a centred extrabold heading and Sign in. | Phase 1 / main agent (step 3) and Subagent 1; Phase 2 step 1 | `login_3d.png`, `SendTicketsFlow.tsx` |
| E1-E5 (answer 2 (a)): "Select all", step 3's description-to-field and the confirm's text-to-buttons gaps 8dp smaller; the row divider `#d8dbe0`; step 3's block titles smaller. | Phase 1 / Subagent 1; Phase 2 steps 3-5 | `SelectStep.tsx`, `SelectTicketRow.tsx`, `ShareStep.tsx`, `CancelShareConfirm.tsx` |
| BEFORE: Phase 1 step 1 records each symptom on the device; block 1 is red at HEAD and every line of blocks 3-6 exits 1 (Baseline). | Phase 1 / main agent (steps 1-2) | device run; Baseline table |
| `__tests__/sendTicketsLayout.test.tsx`; `assets/images/login_3d.png` (answer 1 (a)); `HolderTag` exported from `src/screens/OrderDetails/TicketTitle.tsx`. | Phase 1 / main agent (steps 2-3) and Subagent 1 | the test, the image, `TicketTitle.tsx` |
| blocks 3-5 grep each consumer (row label, row divider, footer, step 1 cards, step 3 styles, confirm buttons, guest step); block 6 proves the retired forms are gone. | Phase 1 / Subagent 1 | the seven owned files |

Every Goal requirement above has an owning phase. Nothing is unmapped.

## Out of scope
- Batch 5 (I2-I5, R3, R4); H2, H9, H3, R1, R2, S12, S13, X2, O2 (the handoff's out-of-scope list).
- Field and button heights (48 in the app, 40 in the prototype's app frame): an app-wide size, not this batch's.
- The "Coming soon" tag tint (`purple[50]` `#f1ecff` against the prototype's `#f1e8ff`): too close to see.
- `ButtonPair`: its other callers keep it; S10 renders its two buttons directly instead.
- iOS spacing (no Mac).
