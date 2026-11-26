# Plan baseline miscount
> Record lint baselines as one command over HEAD text at the real path, with the findings listed

## A plan lint baseline counted from copies was one finding too high
<!-- meta: status=current confidence=verified scope=planning last-verified=2026-11-26 -->
`docs/plans/PLAN-preview-fixes-2-sheets.md` set its lint gate (block 4) to 12 findings over three dirty files, counting 7 in `src/screens/Reservation/ReservationProductSheet.tsx` ("2 errors"). Linting HEAD's own text in place (`git show HEAD:<f> | npx eslint --stdin --stdin-filename <f> -f compact`) gives 6 there (2 errors, 4 warnings), so the gate failed on a tree that held every count finding for finding; it was amended to 11 with that evidence. Why: the baseline was taken from copies under `build/` and from a summary, not from one recorded command over the HEAD text. How to avoid: record a lint baseline as the exact command and its verbatim output, run against HEAD's text at the real path (the `--stdin-filename` form keeps the repo's per-path config), and list the findings, not only their count, so an implementation run can diff them.
