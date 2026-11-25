# Notes: preview-run fixes, batch 1 (snackbars and preview share links)

Evidence for `docs/plans/PLAN-preview-fixes-1-snackbars-links.md`. Device: Samsung `RFGL517Q14Y` (SM-A165F, API 37,
1080x2340, density 450 = 384dp wide, font scale 1.0, status-bar inset 100px = 35.6dp), debug build with Metro, tree at
`8377fdde` (no source change since `cc80188d`; `app:processDebugMainManifest` UP-TO-DATE, so the installed APK carries
today's manifest). Screenshots were taken with `adb exec-out screencap`; 1dp = 2.8125px.

## 2026-11-25 — H1: the hidden Profile-host cause does not hold

- **Control.** Profile tab at its root (no screen host mounted). Orders → Kiosk Test order 5305818380 → Manage →
  Send tickets → Share → ticket 1 (TestOwner) → Copy link. "Link copied." showed at y 140-230px (50dp, the App host),
  and the system "Copied." chip showed at the bottom.
- **Negative probe.** Profile → Account Settings (`SettingsLandingScreen`, own `<Toast>` at `:55`). The tab bar is
  hidden there (`tabBarVisibility`, `src/navigation/MainNavigator.tsx:200-218`), so the Orders tab was reached with
  `adb shell am start -a android.intent.action.VIEW -d "morecom://orders" -p com.more.morecom`. Re-run with logcat
  cleared just before the link: 8 JS lines (lifecycle, "Viewed screen: Orders", store hydration, analytics), no
  `fetchAndActivate`, no `banner_view`, so no `MainNavigator` remount and the Profile stack kept Account Settings.
  The same Copy link then showed "Link copied." at 50dp again. The inferred cause predicted no toast.
- **Why.** `ToastRoot` calls `useImperativeHandle` with no deps (`node_modules/react-native-toast-message/lib/src/Toast.js:11-14`)
  and `show` changes every render (`useToast.js:32,51,79`), so every render re-registers the host at the end of
  `refs`. The tab navigator freezes unfocused tabs (`freezeOnBlur: true`, `MainNavigator.tsx:228`;
  `activityState={visible ? 2 : 0}`, `@react-navigation/bottom-tabs/src/views/ScreenFallback.tsx:39`); a frozen
  subtree runs its layout-effect cleanups, so its hosts leave `refs`.
- **Side proof.** Switching the language in Profile → Language showed "Η γλώσσα έχει αλλάξει επιτυχώς!" at 50dp, the
  App host's position, not at `SelectLanguage`'s own host (`insets.top + 50` = 85.6dp): `App` re-rendered on the
  locale change and took the toast.
- **Direct reproduction.** A real holder save on order 5305818380, ticket 4 (first name TestH1, last name Probe, email
  the owner's own), app in Greek: the save took about 4 s (spinner), then "Details saved. Your ticket is ready."
  slid in (English: the string has no Greek translation). H1 did not reproduce. The device run's "seen once" was
  most likely a screenshot taken outside the 3 s window.
- Seen in passing: the first tap on "Save and get ticket" at y 2227 landed in the navigation bar (X1, batch 2); after
  the save the carousel showed ticket 1 under "Εισιτήρια (4/4)" (H10, batch 3).

## 2026-11-25 — X3: long snackbars measured

Rendered through the real `Toast.show` with `OrderDetailsToastTypes`, app in Greek, from the Metro debugger (procedure
in the plan's Phase 2). Greek translations read from the app's `tx.translate`:

| Snackbar key | Greek text (chars) | 384dp | 360dp (`wm density 480`) |
| --- | --- | --- | --- |
| Ticket successfully added to Wallet. | Το εισιτήριο προστέθηκε με επιτυχία στο Πορτοφόλι. (50) | one line, box 369dp wide | second line ("Πορτοφόλι.") cut off |
| Something went wrong. Please try again. | Κάτι πήγε λάθος. Παρακαλούμε προσπαθήστε ξανά. (46) | one line | one line, edge to edge |
| No writable calendar found. Please ensure your calendar is synced. | untranslated (66) | second line cut off | not run |

Untranslated in Greek today: every share and holder snackbar (Link copied., Share cancelled., Tickets shared…,
Tickets accepted., Details saved…), Receipt downloaded successfully, Calendar permission not granted., Wallet
functionality is limited on this device. The prototype's Greek for "Details saved…" is 57 characters
(`docs/design/prototype.html:886`), longer than anything that fits at 360dp.

Prototype snackbar: `white-space:nowrap; max-width:calc(100% - 32px); overflow:hidden; text-overflow:ellipsis`,
padding 7.5/16, line height 17 (32 high), `top: 52px` in the app frame for success and error alike
(`docs/design/prototype.html:517,617`).

## 2026-11-25 — I1 and S14 before

- A Copy link made the real link `https://preview.more.com/en/share/056a551b…a36fc5` (read from the app's clipboard
  through the debugger).
- `adb shell am start -a android.intent.action.VIEW -d "<that link>" -p com.more.morecom` printed
  `Error: Activity not started, unable to resolve Intent` and still exited 0.
- `adb shell pm query-activities -a android.intent.action.VIEW -d "<that link>" -c android.intent.category.BROWSABLE --brief com.more.morecom`
  printed `No activities found`; the same token on `https://www.more.com/en/share/…` resolved
  `com.more.morecom/.MainActivity`.
- S14 before: both "Link copied." (app, top) and "Copied." (system, bottom) on API 37, in the Control screenshot above.

## 2026-11-25 — Phase 1 red proof (contracts before the helper)

Block 1 after adding the two `systemConfirmsCopy` cases, before any helper existed: `9/11`.
- `systemConfirmsCopy is true on Android 13 (API 33) and later: TypeError: (0 , _ticketShareRules.systemConfirmsCopy) is not a function`
- `systemConfirmsCopy is false before Android 13 and on iOS: TypeError: (0 , _ticketShareRules.systemConfirmsCopy) is not a function`

## 2026-11-25 — Phase 1 gates and review

- Blocks 1-14 all pass on the implemented tree: block 1 `11/11`, the suite `115/115` (`App.test.tsx` excluded), eslint
  clean files exit 0, `toastConfig.tsx` still 4 lines, tsc still 1 line in these files, Prettier clean.
- Manifest merge: `gradlew app:processDebugMainManifest -x lint` BUILD SUCCESSFUL; the merged manifest
  (`android/app/build/intermediates/merged_manifest/debug/processDebugMainManifest/AndroidManifest.xml:415-422`)
  carries both `preview.more.com` share lines (attributes split over lines, so a one-line grep counts 0 there).
- Subagent red proof: `>= 33` → `>= 32` gave `1 failed, 10 passed`; reverted, `11 passed`.
- `code-reviewer`: no findings. Four suggestions: two recorded as concerns (StreamingSection's second "Copied";
  the kill-switch fallback sends a preview token to www.more.com), one already a plan risk (S15 Dynamic Island),
  one declined (a shared 3200 constant: the plan matches `CancelShareConfirm`). No fix, so no confirming review.

## 2026-11-25 — Phase 2 device results (Samsung RFGL517Q14Y, API 37, debug build installed 20:49)

- **S14 pass.** Kiosk Test order 5305818380 → Manage your order → Send tickets → Share → ticket 1 (TestOwner) →
  Continue → Copy link. About 1 s and 1.8 s after the tap: the system "Copied." pill shows, no green "Link copied.",
  and the sheet has closed (positive control).
- **I1 pass.** The clipboard read back `https://preview.more.com/en/share/24b45f6f…56703144`. `pm query-activities` for
  it: `1 activities found … com.more.morecom/.MainActivity` (before: "No activities found"). Control on
  `https://www.more.com/en/share/<same token>`: same result. `am start -d <link> -p com.more.morecom`: "intent has been
  delivered to currently running top-most instance" (no "unable to resolve"); focus `com.more.morecom/.MainActivity`;
  the screen shows the app's share sheet, "This link is for someone else" (account A owns the share).
- **X3 pass.** App in Greek, `wm density 480` (360dp): "Το εισιτήριο προστέθηκε με επιτυχία στο Πορτοφόλι." shows on two
  centred lines inside the green box (box 150-284px, 135px tall, full width), below the status bar. `wm density reset`,
  force-stop, relaunch, "Link copied.": the box spans rows 141-229 fully green plus anti-aliased rows 140 (about 40%)
  and 230 (about 65%), about 90px = 32dp at 2.8125, top at 140px (50dp). Measured with `sharp` on the screenshots.
- **H11, S15:** not device-checked (no ticket missing holder details; iOS only). Blocks 8-10 grade them.
- Side observations: a Metro `/reload` sent while the app was still starting showed a red-box
  `NullPointerException` in `NativeWorklets` ("runtime not ready"); a force-stop and relaunch started cleanly. After
  the activity was recreated and after a force-stop, the `toast` probe did not show on Home (twice) but showed on
  Profile → Language and on a Sports listing. The language choice reverted to English after both restarts
  (→ knowledge:concerns/language-choice-lost-on-restart.md).

## Data and device changes made during Phase 2

- Kiosk Test only: one more link share on order 5305818380 ticket 1 (Copy link, 20:54).
- Device: debug APK reinstalled; app language Greek twice and back to English (English ticked at the end); display
  density 480 and reset to 450 (`wm density` shows only the physical 450); several force-stops and one JS reload.

## Data and device changes made while planning

- Kiosk Test only: two link shares on order 5305818380 ticket 1 (Copy link, 19:26 and 19:30), and holder details
  saved on ticket 4 of the same order. That was the last ticket the planning run knew to be missing holder details;
  batch 2 buys its own.
- Device: app language switched to Greek and back to English; display density set to 480 and reset to 450; a JS
  reload and one force-stop. One location prompt answered "Only this time".

## Open review findings

Verdict: NEEDS REVISION (plan-review, 2026-11-25, plan 3ade466dc18f)
- [closed] Decide X3's shape: (a) grow to two lines, recommended, or (b) the prototype's one line with "…" and 16dp
  margins (plan-review, 2026-11-25) — folded 2026-11-25: owner chose (a)
- [closed] Decide H1: (a) no change, recommended, or (b) remove the five Profile toast hosts and move
  `ProfileToastTypes` offsets (plan-review, 2026-11-25) — folded 2026-11-25: owner chose (a)
