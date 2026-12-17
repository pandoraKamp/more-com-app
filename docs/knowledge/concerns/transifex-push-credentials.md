# Transifex push credentials
> `package.json:12` runs `txjs-cli push src/ --token=$TX_TOKEN_MORE --secret=$TX_SECRET_MORE`. Neither variable is in `.en

## yarn tx-push needs a secret that is in no file, and may not expand on Windows
<!-- meta: status=current confidence=inferred scope=transifex last-verified=2026-11-02 -->
`package.json:12` runs `txjs-cli push src/ --token=$TX_TOKEN_MORE --secret=$TX_SECRET_MORE`. Neither variable is in `.env`, `.env.staging`, or the Windows User/Machine environment (checked 2026-11-02); `.env` holds only the public `TX_TOKEN` the app uses at `App.tsx:33`. The project secret lives with whoever owns the Transifex project, so an agent cannot push on its own.
On Windows, yarn 1.22.22 with no `script-shell` set runs scripts through cmd.exe, which does not expand `$VAR`, so `yarn tx-push` likely passes the literal text `$TX_TOKEN_MORE` (not run, inferred from yarn 1 behaviour). Call the CLI directly instead; it reads `TRANSIFEX_TOKEN` and `TRANSIFEX_SECRET` itself (`txjs-cli push --help`). The CLI is installed globally (`@transifex/cli@8.0.3`), not in `node_modules`.
`txjs-cli push src/ --dry-run --verbose` works with no credentials and lists every extracted phrase (720 phrases in 156 files on 2026-11-02), so use it to preview a push.
