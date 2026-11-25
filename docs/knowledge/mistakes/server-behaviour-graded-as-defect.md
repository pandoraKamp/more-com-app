# Server behaviour graded as defect
> On the 2026-11-25 preview device run the main agent reported two server behaviours as defects: the idempotent re-accept 

## Server behaviour graded as a defect against a plan expectation
<!-- meta: status=current confidence=verified scope=share-tickets last-verified=2026-11-25 -->
On the 2026-11-25 preview device run the main agent reported two server behaviours as defects: the idempotent re-accept of an already accepted link share (`invite/current` → `canAccept`, accept → 200 with the same `shareId`) and the holder checkbox label "?????". The owner corrected both: re-accept is designed that way, and "?????" is the field's real title in Teller. Why: the agent graded the server against `PLAN-share-tickets.md` P8 and the earlier "likely non-Unicode label" guess in `NOTES-ticket-holder-after-purchase.md` instead of asking. How to avoid: treat a plan's expectation of server behaviour as a question for the owner, not a pass/fail line, and check a field's title in Teller before calling a label an encoding bug.
