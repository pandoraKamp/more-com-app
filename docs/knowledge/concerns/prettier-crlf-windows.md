# Prettier crlf windows
> core.autocrlf=true checks files out CRLF; prettier 2.8.8 defaults endOfLine lf, so gates need --end-of-line auto.

## prettier --check fails on every CRLF checkout unless --end-of-line auto is passed
<!-- meta: status=current confidence=verified scope=quality last-verified=2026-11-23 -->
On this Windows machine `git config core.autocrlf` is `true`, so every tracked file is checked out with CRLF line endings (for example `src/navigation/linkOrderDeepLink.ts`). Prettier 2.8.8 defaults `endOfLine` to `lf`, and `.prettierrc.js` does not override it, so `node_modules/.bin/prettier --check <file>` reports "Code style issues found" (rc 1) for files whose only difference is CRLF. `prettier --check --end-of-line auto <file>` passes the same file (rc 0, probe 2026-11-23 at `4dd29485`). A plan's prettier gate on Windows must pass `--end-of-line auto`, or it is red for every checked-out file regardless of formatting. `docs/plans/PLAN-share-tickets.md` block 4 does this.
