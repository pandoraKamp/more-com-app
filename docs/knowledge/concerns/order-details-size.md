# Order details size
> `src/screens/OrderDetails/OrderDetailsScreen.tsx` is 421 lines, over the 400-line file cap; the ticket-holder plan chang

## OrderDetailsScreen is over the file cap, and TicketCard and TicketTitle are over the function cap
<!-- meta: status=current confidence=verified scope=order-details-size last-verified=2026-11-23 -->
`src/screens/OrderDetails/OrderDetailsScreen.tsx` is 421 lines, over the 400-line file cap; the ticket-holder plan changed one line and did not grow it. Two components in the same folder were already over the 50-line function cap and grew with that plan: `TicketCard` (`src/screens/OrderDetails/TicketCard.tsx:31-210`, 180 lines, was 178) and `TicketTitle` (`src/screens/OrderDetails/TicketTitle.tsx:14-88`, 75 lines, was 63). Splitting them is a separate refactor; a plan that touches them should not add more lines without extracting (for example the per-branch barcode/gov/cancelled blocks of `TicketCard` into their own components).
