# Mistakes & Lessons Learned

> Record mistakes made during development and how to avoid them.
> Guarded, not frozen — add discoveries as new sections; correct a wrong claim in place with knowledge-replace.py; never hand-delete.
>
> Format: What happened, why, how to avoid next time.

Write one self-contained `##` section per finding, naming concrete symbols and paths inline — the injected digest quotes only each heading's first content line, so a finding split across sections may never surface.

## Bootstrap seed refs for App.tsx and InitializationWrapper.tsx were offset because they were read from a concatenated multi-file dump
<!-- meta: status=current confidence=verified scope=knowledge-process last-verified=2026-09-18 -->
During the 2026-09-18 bootstrap the main agent `cat`-ed `index.js`, `InitializationWrapper.tsx` and `App.tsx` in one command, read the saved combined output with `Read` (which numbers the combined file), and copied those numbers into `architecture.md` / `stack.md` as `App.tsx:NNN` refs — every App.tsx ref was +121 and every InitializationWrapper.tsx ref +27 off, and several other refs (RootNavigation, MainApplication.kt, metro/babel configs) were estimated from unnumbered `cat` output. A subagent's independently derived numbers exposed the drift. Why: file:line refs are only trustworthy when produced by a tool that numbers *that file* (`Read` on the single file, or `grep -n`). How to avoid: never cite a line number from a multi-file dump or from unnumbered output; when batching reads for speed, cite by symbol only and add line numbers afterwards from `grep -n <symbol> <file>`. Corrections were applied in place with `knowledge-replace.py` the same day.

## Figma export opaque icon
<!-- meta: status=current confidence=verified scope=figma-export-opaque-icon last-verified=2026-11-02 -->
For the vending link-order success state, `assets/images/payment_3d.png` was first produced from the Figma MCP `download
1 sections; last added 2026-11-02.
Moved to → knowledge:mistakes/figma-export-opaque-icon.md.

## Nested navigator undefined state
<!-- meta: status=current confidence=verified scope=nested-navigator-undefined-state last-verified=2026-11-05 -->
state: undefined on a deep-link-mounted stack re-initialises to params.screen.
1 sections; last added 2026-11-05.
Moved to → knowledge:mistakes/nested-navigator-undefined-state.md.

## Tab press resets confound probes
<!-- meta: status=current confidence=verified scope=tab-press-resets-confound-probes last-verified=2026-11-24 -->
Profile, Orders and Search tabPress listeners reset their stacks; probe history through Favourites or JS logs.
2 sections; last added 2026-11-24.
Moved to → knowledge:mistakes/tab-press-resets-confound-probes.md.

## White screen diagnosis
<!-- meta: status=current confidence=verified scope=white-screen-diagnosis last-verified=2026-11-13 -->
**What happened.** `docs/plans/PLAN-fix-offline-cold-start.md` blamed Android's offline white screen only on the Lottie 
1 sections; last added 2026-11-13.
Moved to → knowledge:mistakes/white-screen-diagnosis.md.

## Git merge of knowledge files
<!-- meta: status=current confidence=verified scope=git-merge-knowledge-files last-verified=2026-11-24 -->
Merging `feature/share_ticket` into `release/1.6.0` (2026-11-24) left conflict markers in `docs/knowledge/concerns.md`, 
1 sections; last added 2026-11-24.
Moved to → knowledge:mistakes/git-merge-knowledge-files.md.

## Server behaviour graded as defect
<!-- meta: status=current confidence=verified scope=server-behaviour-graded-as-defect last-verified=2026-11-25 -->
On the 2026-11-25 preview device run the main agent reported two server behaviours as defects: the idempotent re-accept 
1 sections; last added 2026-11-25.
Moved to → knowledge:mistakes/server-behaviour-graded-as-defect.md.

## Plan baseline miscount
<!-- meta: status=current confidence=verified scope=plan-baseline-miscount last-verified=2026-11-26 -->
Record lint baselines as one command over HEAD text at the real path, with the findings listed
1 sections; last added 2026-11-26.
Moved to → knowledge:mistakes/plan-baseline-miscount.md.

## Sibling plan acceptance
<!-- meta: status=current confidence=verified scope=sibling-plan-acceptance last-verified=2026-11-30 -->
A new plan must grep sibling plans acceptance lines over every file it writes.
1 sections; last added 2026-11-30.
Moved to → knowledge:mistakes/sibling-plan-acceptance.md.

## Device tap coordinates
<!-- meta: status=current confidence=verified scope=device-tap-coordinates last-verified=2026-12-02 -->
Reused screen coordinates on adb device runs hit the wrong control; tap only nodes from the current dump.
1 sections; last added 2026-12-02.
Moved to → knowledge:mistakes/device-tap-coordinates.md.
