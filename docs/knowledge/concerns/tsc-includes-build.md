# tsc includes build
> tsconfig has no include: tsc reads build/ copies; anchor per-file tsc filters at ^src/.

## tsc type-checks the git-ignored build folder, so copies there inflate per-file gates
<!-- meta: status=current confidence=verified scope=quality last-verified=2026-11-26 -->
`tsconfig.json` sets no `include`, so `npx tsc --noEmit -p .` type-checks every `.ts`/`.tsx` under the repo except `node_modules`, including the git-ignored `build/`. On 2026-11-26 at `18fde505` it reported 544 errors instead of 514 because `build/headcopy/src/…` (three copies left by the sheets batch's dry runs) adds 30, each also named after a real `src/` file. A plan's tsc gate that filters by file name must anchor the pattern at the line start (`^src/…\(`, `^__tests__/…\(`), or a copy under `build/` is counted as the real file; a probe that copies files under `build/` also changes the repo-wide total while it exists.
