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
