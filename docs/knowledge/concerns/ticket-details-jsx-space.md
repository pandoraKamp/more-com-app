# TicketDetails JSX space
> TicketDetails rows need the JSX space between label and value; Prettier keeps it as {" "}, an edit can drop it.

## TicketDetails rows rely on one JSX space between label and value
<!-- meta: status=current confidence=verified scope=order-details last-verified=2026-11-26 -->
Every row of `src/screens/OrderDetails/TicketDetails.tsx` is `{t('Label')} <Text style={ticketTextStyle}>…</Text>` inside one outer `Text`: the single space between the expression and the inner `Text` is the only gap between label and value. Prettier 2.8.8 keeps it as `{' '}` when it breaks a long row (seen on the "Full Name" row, checked 2026-11-26 at `18fde505`). An edit whose replacement text ends in that space can lose it (it happened while planning batch 3: the Edit tool's replacement `{t('Full name')} ` came out without the trailing space, and Prettier then had nothing to keep), which glues the label to the value ("Full name-"). Edit such a row with the inner `<Text` included in both the old and the new text, and check for `{t('…')}{' '}` after formatting.
