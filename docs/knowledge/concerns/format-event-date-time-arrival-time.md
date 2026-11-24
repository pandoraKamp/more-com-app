# Format event date time arrival time
> `formatEventDateTime` (`src/utils/orderDetailsHelpers.ts:15-35`) returns the date without the time whenever `arrivalTime

## formatEventDateTime drops the time when arrivalTime is omitted
<!-- meta: status=current confidence=verified scope=ui last-verified=2026-11-23 -->
`formatEventDateTime` (`src/utils/orderDetailsHelpers.ts:15-35`) returns the date without the time whenever `arrivalTime !== ''` (`:29`), and an omitted `arrivalTime` is `undefined`, which is not `''`. A caller that wants `ddd DD MMM YYYY, HH:mm` and has no arrival time must pass `arrivalTime: ''` explicitly, as `ShareInviteCard` does (`src/screens/ShareInvite/ShareInviteCard.tsx`). `TicketCard` passes the ticket's own `arrivalTime` (`src/screens/OrderDetails/TicketCard.tsx:95-101`).
