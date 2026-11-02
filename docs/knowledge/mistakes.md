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
