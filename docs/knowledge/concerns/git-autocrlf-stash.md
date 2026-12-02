# Git autocrlf and stash
> core.autocrlf=true rewrites LF working files as CRLF on stash pop; hash and back up before stashing.

## git stash pop turns LF working files into CRLF under core.autocrlf
<!-- meta: status=current confidence=verified scope=tooling last-verified=2026-12-02 -->
This repo runs with `core.autocrlf=true` on the Windows machine, while many files are LF in the working tree (`git ls-files --eol`: `i/lf w/lf` for `src/screens/OrderDetails/holder/*`, `TicketCarousel.tsx`, `src/api/ticketHolder.ts`). `git stash push -- <files>` then `git stash pop` restores their content but checks them out as CRLF: on 2026-12-02 8 of 11 stashed source files failed their pre-stash `sha256sum` and matched with CR stripped. Prettier `--end-of-line auto` hides it, but the diff and later checks see the whole file changed. How to avoid: before stashing a working tree to show the old code (for example a BEFORE device run through Metro), hash and `tar` the files to the scratchpad; after the pop, `sha256sum -c`, and copy the backed-up bytes back for any file that fails.
