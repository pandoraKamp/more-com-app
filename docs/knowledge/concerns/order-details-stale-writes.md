# Order details stale writes
> In `src/screens/OrderDetails/OrderDetailsScreen.tsx`, the details, tickets, status and event-properties mutations drop a

## OrderDetailsScreen payment, products, producers and streaming answers have no stale-screen guard
<!-- meta: status=current confidence=verified scope=order-details-stale-writes last-verified=2026-11-24 -->
In `src/screens/OrderDetails/OrderDetailsScreen.tsx`, the details, tickets, status and event-properties mutations drop an answer when the store has moved to another order and the screen is not focused (`useOrdersStore.getState().contentId !== contentId && !navigation.isFocused()`, `:112`, `:146`, `:163`, `:207`). The payment, products, streaming and producers mutations do not: `onSuccess: setOrderPayment` (`:180`), `setOrderProducts` (`:186`), `setOrderStreamingVideo` (`:192`), `setOrderProducers` (`:199`).

- **Scenario (pre-existing, found in the share-tickets merge review 2026-11-24):** owner Order Details A stays mounted in one tab while owner Order Details B is focused in another. A late answer for A (a holder save's `refetchAll`, `:221`, or a pull-to-refresh) writes A's payment, products, producers or streaming into B's store. `isStaleData` (`:107`) is false for B, so B renders them (for example `products` at `:404`).
- **Not reachable from a recipient's shared order:** `SharedOrderScreen.tsx` mounts none of Billing, ServiceFeeWarning, Organiser, StreamingSection or the products carousel, and `MoreInfoSection.tsx` hides Billing and Organiser when there is a `shareId`.
- **Fix when it matters:** give those four `onSuccess` callbacks the same first-line guard. On `release/1.6.0` before the merge, details, tickets and status leaked the same way, so the merge narrowed the window.
