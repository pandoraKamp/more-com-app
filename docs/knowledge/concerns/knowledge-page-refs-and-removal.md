# Knowledge page refs and removal
> Index entries copy page descriptions and only knowledge-add rewrites them; --remove on a page's only section strands the page.

## A line ref in a topic page description cannot be corrected in its index entry, and removing a page's only section strands it
<!-- meta: status=current confidence=verified scope=knowledge-process last-verified=2026-11-24 -->
Two traps for a change that moves code a topic page cites, or that resolves a concern living on its own page. Both read in the installed kit scripts on 2026-11-24, while hardening `docs/plans/PLAN-orders-tab-reset-replay.md`.

- **Line ref in a page's `> ` line.** The stem file's index entry repeats the page's `> ` line (for example `concerns.md` § "Native stack freeze on blur noop" carries `src/navigation/MainNavigator.tsx:67`). `knowledge-replace.py` corrects the page's `> ` line with `--description`, but refuses the index entry, because an entry is a tombstone (`carry_meta` in `~/.claude/hooks/_kwrite.py`: "is a tombstone pointing at …"). Only `knowledge-add.py` rewrites an entry, from the page's `> ` line, when it appends a section to that page. Cite by symbol in a page's `> ` line where you can.
- **`--remove` on a page's only section.** The page keeps its H1 and `> ` line (the remove branch of `plan_edit` in `~/.claude/hooks/knowledge-replace.py`). Removing its index entry then makes `~/.claude/skills/knowledge-lint/check-index.py` report "page has no index entry" as BLOCKING. Deleting the page instead breaks every `→ knowledge:` link to it, which `check-refs.py` reports as BLOCKING; links in `log.md` cannot be rewritten, because `knowledge-replace.py` never targets `log.md`. `concerns/orders-tab-reset-replays-share-link.md` has three such `log.md` links.
