# Log

> Chronological ledger of knowledge events: bootstraps, discoveries, maintenance, verifications, significant decisions.
> Append-only. Newest entry at the bottom.
>
> Each entry is **exactly two lines**:
> ```
> ## YYYY-MM-DD — event-type
> One summary line referencing the knowledge page updated (use file:line for code refs, → knowledge:file.md#section for wiki refs).
> ```
>
> Event types: `bootstrap`, `discovery`, `decision`, `mistake`, `maintenance`, `verification`, `query`.
>
> Multi-line prose, full Q&A transcripts, and full answers belong in the relevant knowledge file as a normal section, NOT here. The log is a strict ledger.
>
> Skip: procedural actions, obvious outcomes, task restatements.

Each two-line entry is itself the retrieval unit the digest tail quotes — keep it self-contained, naming the concrete page and symbol it points at.

## 2026-09-18 — bootstrap
Initial knowledge populated at depth `deep` (~56K LOC, 663 tracked files) from static analysis + 4 parallel explorers; architecture, entry-points, patterns, conventions, stack, concerns and glossary filled, mistakes.md holds one process lesson, no `scoped/` pages (no manifest-bearing subdirectories one level down).

## 2026-09-18 — mistake
Seed `App.tsx`/`InitializationWrapper.tsx` line refs were offset (+121/+27) because they were read from a concatenated multi-file dump; corrected in place with knowledge-replace.py — → knowledge:mistakes.md#bootstrap-seed-refs-for-apptsx-and-initializationwrappertsx-were-offset-because-they-were-read-from-a-concatenated-multi-file-dump.

## 2026-09-18 — discovery
"Olympiacos cases" are `FinalizeErrorCode` 70001 / `TicketPersonReasonCode` domain codes, not HTTP 401/402 (glossary `## Terms` rewritten → knowledge:glossary.md#terms); `.env.staging` is selected only by Android Gradle task name, iOS has no hook (→ knowledge:stack.md#env-file-selection-android-switches-on-gradle-task-name-ios-has-no-equivalent-mechanism-at-all).

## 2026-09-18 — bootstrap
Synthesis pass complete: 1 framing inconsistency flagged (store-persistence wording, → knowledge:architecture.md#synthesis--cross-cutting-persisted-state-map-across-the-six-zustand-stores), 4 explorer discrepancies corrected during append (Teller-key file, MMKV shared-id count, banner-tracking bug status, empty-catch count), 5 cross-cutting themes linked in architecture.md.

## 2026-09-21 — verification
Auth-cookie trace: token-signin sends tokens in the JSON body and returns the cookie value as the response body, never via Set-Cookie (→ knowledge:architecture.md#bearer-token-to-session-cookie-exchange-tokens-go-in-the-json-body-the-cookie-comes-back-as-the-response-body-no-set-cookie-parsing-anywhere); Android native HttpModule path lacks HTML-login detection (→ knowledge:concerns.md#android-native-httpmodule-path-has-no-html-login-page-detection-so-cookie-expiry-recovery-only-covers-axios-traffic).

## 2026-09-23 — verification
Ticket-holder Phone field trace: dial code is stored under a synthetic `<attributeId>_prefix` key, never merged into the number, and is serialised to finalize as a server-unknown attribute (→ knowledge:concerns.md#ticket-holder-phone-field-country-code-is-never-combined-with-the-number-and-the-selected-prefix-leaks-out-as-a-synthetic-attributeid_prefix-attribute).

## 2026-09-25 — verification
tsc (529 errors), eslint (375 errors) and jest (smoke suite fails on the NetInfo import, 0 tests run) are all red at HEAD 264e9d80; plans must scope their gates per file (→ knowledge:concerns.md#all-three-repo-gates-tsc-eslint-jest-are-red-at-head-264e9d80--scope-any-plans-gate-to-the-files-it-writes).

## 2026-11-02 — feature
Vending-machine order link shipped: `morecom://link-order/{guid}` and `https://…/_api/orders/{guid}/link-order` open `LinkOrderScreen` in SearchStack, which claims the order via `POST /_api/orders/{guid}/link-user` (→ knowledge:patterns.md#link-order-screen-in-search-stack).

## 2026-11-02 — fix
Signed-in Android cold starts keep deep links: `linking.getInitialURL` waits up to 2 s and `subscribe` no longer re-sends the launch URL, in `1ed73b05` (→ knowledge:concerns/signed-in-cold-start-drops-deep-links.md).

## 2026-11-03 — maintenance
Committed the reviewed `yarn.lock` (`5a2fb23e`, frozen installs pass) and dropped the react-native build-from-source substitution from `android/settings.gradle` (`2a9b3d4c`) (→ knowledge:concerns/firestore-missing-from-lockfile.md).

## 2026-11-05 — discovery
LinkOrderScreen lag traced to a key-less root reset that remounts the whole tab tree and a full-screen software-rendered Lottie; also corrected the stale App.tsx bootstrap section and removed the resolved stale-closure concern (→ knowledge:concerns/root-reset-remounts-tabs.md).

## 2026-11-05 — fix
LinkOrder and reservation-leave close via the key-preserving `useLeaveToHomeTab` (Home tap 36 → 1 JS log lines), and LinkOrder uses a static SVG gradient (idle frames 490 → 0); see → knowledge:patterns/leave-to-home-tab.md and → knowledge:mistakes/nested-navigator-undefined-state.md.

## 2026-11-05 — fix
Android scans after the camera kills the app now open the scanned link (MainActivity `setIntent` + clear used link on restore); the iOS AASA now includes link-order (→ knowledge:concerns/android-new-intent-dropped-after-process-death.md).

## 2026-11-05 — change
Gradient Lotties on ErrorScreen, LoginPrompt, NoInternet and SignIn now render `AUTOMATIC` on iOS and stay `SOFTWARE` on Android (→ knowledge:concerns/software-lottie-gradient.md).

## 2026-11-12 — discovery
Offline cold start never shows NoInternetScreen: iOS goes to the Home error screen (netinfo 9.5.0 bridgeless spread) and Android stays on a white splash overlay (fade waits for NavigationContainer onReady); see → knowledge:concerns/netinfo-bridgeless-no-initial-state.md and → knowledge:concerns/offline-cold-start-splash-never-fades.md.

## 2026-11-12 — correction
stack.md's runtime-libraries section had stale App.tsx refs (QueryClient now :37, onlineManager :46-50, isHuaweiDevice in useSdkInit.ts:52), and the netinfo concern is now verified from RN's TurboModuleBinding.cpp:178-193.

## 2026-11-13 — discovery
Android offline white screen has a second cause: react-native-app-auth prefetchConfiguration deadlocks the native-modules thread so the white BootSplash dialog is never hidden; see → knowledge:concerns/app-auth-prefetch-offline-deadlock.md.

## 2026-11-13 — fix
Offline cold start fixed (netinfo + app-auth patches, NoInternetScreen onNavReady, getOnlineState); Android device legs pass, splash concern removed, netinfo iOS check pending; see → knowledge:concerns/netinfo-bridgeless-no-initial-state.md.

## 2026-11-13 — verification
No react-native-app-auth release fixes the prefetch latch (8.5.1, 9.0.0 and main match 8.1.0); upstream PR #1140 would, but it is unmerged, so the patch stays (→ knowledge:concerns/app-auth-prefetch-offline-deadlock.md).

## 2026-11-13 — verification
netinfo 12.0.1 contains the bridgeless fix and needs no JS change (the regression test passes against it), but it rebuilds native code on both platforms (→ knowledge:concerns/netinfo-bridgeless-no-initial-state.md).

## 2026-11-22 — correction
The ticket-holder Phone `_prefix` concern was stale: `7beca67c` already sends `+<prefix> <digits>` and drops `_prefix` keys; the section is marked superseded in place (→ knowledge:concerns.md).

## 2026-11-22 — discovery
App ticket PDFs call `theater-ticket.ashx` directly and skip www's download gate, so withheld tickets must be filtered on the client (→ knowledge:concerns/ticket-pdf-bypasses-www-gate.md).

## 2026-11-23 — verification
On a Galaxy A16 the Reservation's keyboard-aware scroll left the focused lowest holder field fully under the keyboard (267 px scrolled, ~510 needed) (→ knowledge:concerns/gorhom-sheet-keyboard-and-footer.md).

## 2026-11-23 — decision
Ticket holder after purchase shipped app-side: pending comes only from `holderDetailsMissing`, and PDFs, receipt and streaming code are gated on the client (→ knowledge:patterns/ticket-holder-after-purchase.md).

## 2026-11-23 — correction
Share-tickets planning corrected five claims in place: every httpClient verb double-sends on Android, the www bearer skip is dead code, BASE_URL_LOGIN is login.more.com, and tests number nine (→ knowledge:concerns/android-post-double-send.md).

## 2026-11-23 — feature
Share tickets built: owner Send tickets flow, recipient view, accept screen and `/share/<token>` links behind `share_tickets_enabled`; links stay blocked until bare more.com serves its association files (→ knowledge:patterns/share-tickets-client.md).

## 2026-11-24 — decision
`feature/share_ticket` merged into `release/1.6.0` with the D16 holder seam: share label over holder tag, recipients get the lock without the sheet, locked tickets out of PDFs but sendable (→ knowledge:patterns/ticket-holder-after-purchase.md#share-tickets-merge-seam-d16).

## 2026-11-24 — verification
Production device re-run of the merged build: V1-V3, A4 and the Order Service `includeShared` call pass; the first Orders-tab press re-mounts a closed share accept screen (→ knowledge:concerns/orders-tab-reset-replays-share-link.md).

## 2026-11-24 — correction
Orders-tab replay mechanism read in source: the partial tab reset re-derives HomeStack params from the App route, so dropping tab params does not fix it; a full-state reset does (→ knowledge:concerns/orders-tab-reset-replays-share-link.md).

## 2026-11-24 — correction
Repo-gate baseline re-measured at `fc4100b0`: App.test.tsx now fails first on untransformed `react-native-config`, not netinfo (→ knowledge:concerns.md#all-three-repo-gates-tsc-eslint-jest-are-red-at-head-264e9d80--scope-any-plans-gate-to-the-files-it-writes).

## 2026-11-24 — correction
Orders-tab replay run in jest for a warm order-details link: today's reset re-mounts `OrderDetailsScreen` through the link's `params.state` (→ knowledge:concerns/orders-tab-reset-replays-share-link.md).

## 2026-11-24 — fix
Orders-tab replay fixed by `resetOrdersTab` (device-checked; → knowledge:patterns/tab-level-reset.md), `MainNavigator.tsx` refs re-anchored; the `concerns.md` index entry "Native stack freeze on blur noop" still cites the stale `MainNavigator.tsx:67` (now `:68`) until its page gets an append.

## 2026-11-25 — verification
Preview device run of share tickets and ticket holder on the Samsung: flows work; Android sheet inset, Back, stuck-sheet and preview-link gaps recorded (→ knowledge:concerns/preview-device-run-2026-11-25.md).

## 2026-11-25 — correction
Owner: link-share re-accept and the "?????" holder label are by design, not server defects (→ knowledge:mistakes/server-behaviour-graded-as-defect.md).

## 2026-11-25 — decision
Owner ruled prototype vs Figma/plans: pills and colour borders for all ticket labels, prototype lock box and banner colours at body2 text; "ready" wording, recipient lock and recipient Manage row stay (→ knowledge:patterns/design-source-precedence.md).

## 2026-11-25 — decision
Owner put Back-on-sheet (X2) out of scope and kept the app's Manage menu items over the prototype's placeholders (S13) (→ knowledge:patterns/design-source-precedence.md).

## 2026-11-25 — decision
Owner set the preview-run fix scope: I1 in the main manifest, H4 wording only, H10 start on the saved ticket, O1 in, X3 check first; R1, S12, O2 out (→ knowledge:patterns/design-source-precedence.md).

## 2026-11-25 — verification
Device disproved the Profile-toast-host cause of H1 (frozen tabs drop their hosts; a real holder save showed its snackbar) and measured X3's clipping at 360dp (→ knowledge:concerns/preview-device-run-2026-11-25.md).

## 2026-11-25 — verification
Batch 1 of the preview-run fixes device-checked on the Samsung: I1 preview share links open the app, X3 snackbars grow to two lines, S14 shows only the system "Copied."; H11 and S15 graded by grep only (→ knowledge:concerns/preview-device-run-2026-11-25.md).

## 2026-11-26 — decision
Owner approved batch 2 (sheets, `docs/plans/PLAN-preview-fixes-2-sheets.md`): H2 is decided by a device trial before implementation, and the Manage sheet gets an open guard (→ knowledge:concerns/manage-sheet-late-close-trap.md).

## 2026-11-26 — verification
Batch 2 device-checked on the Samsung: X1 (every sheet's last control up 135px, above the bar), S1, S2, S3 and the late-close trap fixed; the H2 trial put the focused holder field under the keyboard, so H2 moved out (→ knowledge:concerns/preview-device-run-2026-11-25.md).

## 2026-11-26 — discovery
Planning batch 3 found the share and holder strings never pushed to Transifex, tsc reading `build/`, the TicketDetails JSX space trap and the carousel's `initialScrollIndex` re-read; two stale refs in design-source-precedence corrected (→ knowledge:concerns/transifex-push-credentials.md).

## 2026-11-27 — decision
Owner answered batch 3's four questions (both banners, O1 and H4 now, the carousel reopens on the ticket on screen, one holder save only); the remount page's pull-to-refresh claim corrected (→ knowledge:patterns/design-source-precedence.md).

## 2026-11-27 — verification
Batch 3 shipped and device-checked (labels, borders, lock box, banners, H4, O1, carousel reopen); recorded the Kiosk Test data fill, preview Teller's 500 holder tab, the CustomField reversed-cursor bug and a one-frame blank on reopen (→ knowledge:patterns/ticket-card-label-and-carousel-start.md).

## 2026-11-27 — decision
Batch 4 planned; owner chose the prototype's sign-in image (`login_3d.png`) and five more prototype values, test order 3565554037; recorded how to read the prototype's sheets and the probe-copy alias trap (→ knowledge:patterns/design-source-precedence.md).

## 2026-11-30 — verification
Batch 4 shipped and device-checked (S6-S11, E1-E5, step 2 draws `HolderTag`); recorded the 48-hour email-share expiry and the guest sign-in that lands on Orders with no continuation (→ knowledge:concerns/preview-device-run-2026-11-25.md).

## 2026-11-30 — decision
Batch 5 planned and approved; owner chose bottom alignment for shared orders' Order Details header only (R3); recorded that `orders_3d.png` is the prototype's tickets picture, account B's accepted shares of 5305818380 and the detached-worktree dry run (→ knowledge:patterns/design-source-precedence.md).

## 2026-11-30 — verification
Batch 5 shipped and device-checked (I2-I5, R3 count alignment, R4; R3's "…" not reproducible with "George M."); recorded the accept page's unchecked no-scroll risk on short screens (→ knowledge:concerns/share-invite-page-no-scroll.md).

## 2026-11-30 — decision
Owner superseded H9: recipients fill holder details through the share routes, the shared order reloads whole after a save, device data 3565554037 tickets 1, 3, 4 (→ knowledge:patterns/design-source-precedence.md#recipients-fill-holder-details-through-the-share-routes-h9-superseded).

## 2026-11-30 — verification
Pressure on PLAN-recipient-holder-details (two rounds, 25 folds, fix-check passed) recorded five sibling acceptance reds and the shared order's clear-before-guard store wipe, and corrected the batch 2 `:122` concern (→ knowledge:concerns/stale-plan-acceptance-lines.md).

## 2026-12-01 — decision
Owner approved PLAN-recipient-holder-details after its 2026-12-01 fold gave Subagent 1 `src/api/index.ts` to delete the dead `getTicketHolderForm`/`saveTicketHolder` re-exports; the sibling lines that fold surfaced are recorded (→ knowledge:concerns/stale-plan-acceptance-lines.md).

## 2026-12-02 — verification
PLAN-recipient-holder-details implemented and device-verified (BEFORE plus D1-D5 on the Samsung, 31003 and 32001 close-and-reload, no holder value logged); holder and share-client pages corrected (→ knowledge:patterns/ticket-holder-after-purchase.md#share-tickets-merge-seam-d16).

## 2026-12-03 — decision
Owner chose to hide the holder banner during the owner's refetch and to give a shared order's header skeleton a Shared by bar (draft PLAN-holder-banner-and-shared-header-skeleton); stale sibling line refs and the repeated sibling-sweep miss corrected (→ knowledge:concerns/stale-plan-acceptance-lines.md).

## 2026-12-03 — decision
Owner approved PLAN-holder-banner-and-shared-header-skeleton after its plan-review fixes passed their fix-checks, without a /pressure run; implementation follows in a new session (→ knowledge:patterns/design-source-precedence.md#holder-banner-hides-during-the-owner-refetch-a-shared-order-header-skeleton-gets-a-shared-by-bar).

## 2026-12-03 — implementation
PLAN-holder-banner-and-shared-header-skeleton implemented and device-checked on a production build (D1-D4 pass, D2 at 3 px of ±3); banner and skeleton rules added to patterns/ticket-holder-after-purchase.md, order-details-size corrected in place (OrderDetails 99, TicketCarousel 79), env-baked-at-build concern added.

## 2026-12-03 — decision
Owner renamed the Manage menu tickets row to Download ticket(s) with the prototype download glyph, and the iOS tickets sheet button to Download (→ knowledge:patterns/design-source-precedence.md#manage-menu-tickets-row-reads-download-tickets-with-the-prototype-download-glyph).

## 2026-12-03 — decision
Owner removed the Android Share button from the tickets sheet, leaving Download as its primary and only button; tickets now always toast "saved" (→ knowledge:patterns/design-source-precedence.md#manage-menu-tickets-row-reads-download-tickets-with-the-prototype-download-glyph).

## 2026-12-03 — decision
Owner ordered the Manage your order menu with Send tickets always first and Download ticket(s) always last (→ knowledge:patterns/design-source-precedence.md#manage-menu-tickets-row-reads-download-tickets-with-the-prototype-download-glyph).

## 2026-12-03 — decision
Owner placed Share product(s) always second to last in the Manage your order menu, after Release seat (→ knowledge:patterns/design-source-precedence.md#manage-menu-tickets-row-reads-download-tickets-with-the-prototype-download-glyph).
