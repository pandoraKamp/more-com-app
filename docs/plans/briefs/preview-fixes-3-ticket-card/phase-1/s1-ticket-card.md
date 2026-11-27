# Brief: Subagent 1 — ticket card — PLAN-preview-fixes-3-ticket-card

Plan `docs/plans/PLAN-preview-fixes-3-ticket-card.md`, row "Subagent 1 — ticket card", agent `software-engineer`.

## Why

Batch 3 of the 2026-11-25 preview device run (`docs/handoffs/2026-11-25-preview-run-fixes.md`, batch 3), under the
owner's rulings in `docs/knowledge/patterns/design-source-precedence.md` (prototype over Figma and D7):

- **S4** `src/screens/OrderDetails/sendTickets/ShareLabel.tsx`: "Shared, not accepted yet" is plain teal text; it
  becomes a pill (`#e6fdff` background, `#00616b` text).
- **S5, H7** `src/components/ItemCard.tsx` `isHighlighted`: only accepted shares get a border; every labelled card gets
  a 1px border in its label's colour (accepted `#01e6ff`, pending `#e6fdff`, holder missing `#fee7c4`).
- **H8** `src/screens/OrderDetails/TicketTitle.tsx` `HolderTag`: padding 2/8 and the text wraps; padding 4/8, one line
  ending in "…".
- **H5** `src/screens/OrderDetails/holder/HolderLockedBox.tsx`: no box, button outside; a bordered box (`#edf1f6`,
  radius 8, padding 24/16/16) with "Fill in details" inside; text stays `body2`.
- **H6** `src/components/WarningBanner.tsx`: Figma colours `#fff4e5` / `#f5c26b`, padding 12/16, gap 4; theme orange
  50 / 500, padding 16, gap 8, title and text `#0d0c1c`; text stays `body2`.
- **H10** after a holder save the refetch rebuilds the carousel at ticket 1 (`OrderDetailsScreen.tsx` `refetchAll`;
  `TicketCarousel` shows `CarouselSkeleton` while `isTicketsLoading`, so `ItemCarousel` remounts). Owner's answer
  2026-11-27 (3 (c)): every rebuild (holder save, pull-to-refresh, return to the screen, a shared order's refresh)
  reopens on the ticket that was on screen, through a start option on the shared `ItemCarousel`, with "Tickets (X/Y)"
  matching. After a save that is the saved ticket, unless the user closed the sheet and swiped while the save was
  still running (the backdrop and pan-down close it mid-save: `renderBackdrop`, `enablePanDownToClose` in
  `TicketHolderSheet.tsx`; a save that lands later still calls `onDone`: `useHolderSave` in `useTicketHolderForm.ts`).
  Another order shown by the same screen (a new first ticket) starts on its ticket 1 (owner, 2026-11-27): the
  position never carries over. An order that
  polls delayed tickets shows no skeleton for that refetch (`isTicketsLoading` in `hooks/useOrderPolling.ts` counts
  `orderTicketsMutation.isPending` only `&& !isPollingDelayedTickets`), so its carousel stays mounted where it is.
- **H4** the holder sheet's invalid-email message becomes "Enter a valid email address."; the Reservation keeps
  "Invalid email address" (`TicketFormField` default).
- **O1** `src/screens/OrderDetails/TicketDetails.tsx`: "Full Name" becomes "Full name".

## Files Owned

- `src/screens/OrderDetails/helpers/ticketLabel.ts`
- `src/components/ItemCard.tsx`
- `src/components/ItemCarousel.tsx`
- `src/components/WarningBanner.tsx`
- `src/screens/OrderDetails/TicketCarousel.tsx`
- `src/screens/OrderDetails/hooks/useCurrentTicket.ts`
- `src/screens/OrderDetails/TicketCard.tsx`
- `src/screens/OrderDetails/TicketTitle.tsx`
- `src/screens/OrderDetails/TicketDetails.tsx`
- `src/screens/OrderDetails/sendTickets/ShareLabel.tsx`
- `src/screens/OrderDetails/sendTickets/useShareStatus.ts`
- `src/screens/OrderDetails/holder/HolderLockedBox.tsx`
- `src/screens/OrderDetails/holder/useTicketHolderForm.ts`
- `src/screens/OrderDetails/holder/TicketHolderSheet.tsx`
- `src/screens/Reservation/TicketFormField.tsx`

## Files Read-Only

- The four contract tests the main agent wrote before you start: `__tests__/ticketLabel.test.ts`,
  `__tests__/itemCarousel.test.tsx`, `__tests__/ticketFormField.test.tsx`, `__tests__/currentTicket.test.tsx`.
- `src/helpers/ticketShareRules.ts` (`getOwnerLabel`), `src/screens/OrderDetails/helpers/holderPending.ts`,
  `src/theme/index.ts` (every colour below is a theme token), `src/screens/OrderDetails/holder/HolderSheetContext.tsx`.
- Do not edit: `src/screens/OrderDetails/holder/HolderSheetProvider.tsx` (`TicketCarousel` keeps passing it
  `onSaved={onHolderSaved}`), `src/screens/OrderDetails/ProductCarousel.tsx`, `ProductCard.tsx`, `sendTickets/SelectTicketRow.tsx`,
  `src/screens/Reservation/ReservationForm.tsx`, `ReservationTicketInformation.tsx`, `OrderDetailsScreen.tsx`
  (consumers that must keep working unchanged), any test file, the plan, this brief.

## What exists today

- `TicketTitle` picks the visible ticket's label: `useOwnerLabel(tickets[currentTicket - 1])`, else `HolderTag` when
  `isHolderPending(...)` (a share label wins, D16). `useOwnerLabel` (`sendTickets/useShareStatus.ts`, last export) has
  no other user.
- `TicketCarousel.renderTicket` passes `isHighlighted={getOwnerLabel(ticket, shareStatus)?.kind === 'accepted'}` to
  `TicketCard`, which passes it to `ItemCard`; `ItemCard` puts `highlightedContainer` last in its style array, so it wins
  over the cancelled, pending and delayed borders. Keep that order: the label border stays last.
- `ItemCarousel` renders a horizontal `FlatList` with `ListHeaderComponent` (16), `ItemSeparatorComponent` (16), cells
  `screenWidth - 32` wide and `snapToInterval={screenWidth - 16}`. Its index comes only from `onViewableItemsChanged`.
  RN 0.81's list holds viewability callbacks back until the first scroll event when `initialScrollIndex > 0`, scrolls to
  the CELL offset (no gutter), and, once `getItemLayout` is set, takes every offset from it (cells then report no
  layout: `shouldListenForLayout` in `node_modules/@react-native/virtualized-lists/Lists/VirtualizedList.js`), while
  the cells really sit where flex layout puts them. So a start index needs every cell to begin exactly on a snap page:
  one cell = one page `screenWidth - 16` with `paddingLeft: 16`, no header, no separator. On-screen positions do not
  change.
- `CarouselDots` wraps `react-native-animated-dots-carousel`, which sizes its dots from the index it MOUNTS with
  (`state: 1` at mount, `node_modules/react-native-animated-dots-carousel/src/CarouselDots/index.tsx`, `carouselState`
  and its effect): mounted on the second of four items it draws the first dot smaller and the fourth full size, the
  reverse of a swipe there (`Dot/utils.ts`, `getDotStyle`). So
  the dots mount on index 0 and step to the start index in the mount effect, which gives the same sizes and dot scroll
  as swiping there.
- `HolderSheetProvider` passes `onSaved` straight to `TicketHolderSheet` as `onDone`, which is called with no
  arguments after a save or a "no longer fillable" answer. It stays as it is.
- `TicketCarousel` keeps its `currentTicket` state (1-based) while the skeleton shows: only the `ItemCarousel` inside
  it remounts (`TicketCarousel` renders the skeleton itself, and `OrderDetailsScreen`'s main return always renders
  `TicketCarousel`; only its error screen replaces it, so after "Try again" the carousel opens on ticket 1). So
  `currentTicket` still names the ticket that was on screen when the rebuilt carousel mounts.
- `TicketFormField` builds `fieldErrors` with `invalidEmail: t('Invalid email address')`; its `rules.validate` and the
  re-check in `handleChange` (`trigger`) use it. The holder sheet's Save path uses `holderMessages` in
  `useTicketHolderForm.ts`, whose comment says the messages are identical to `TicketFormField`'s.

## Steps

Anchor every edit by symbol, not line number. Keep each string inside a literal `t('…')` call (Transifex extracts only
literals).

1. Create `src/screens/OrderDetails/helpers/ticketLabel.ts` with exactly:

```ts
import { Theme } from '@theme';
import { getOwnerLabel } from '../../../helpers/ticketShareRules';
import type { OrderTicket } from '../../../types/orderDetails';
import type { ShareStatus } from '../../../types/ticketShares';
import { isHolderPending } from './holderPending';

export type TicketLabel = { kind: 'accepted'; name: string } | { kind: 'pending' } | { kind: 'holder' } | null;

/** The one label a ticket shows: a share label wins over the holder label (D16); a cancelled one has no share label. */
export const getTicketLabel = (ticket: OrderTicket | undefined, status: ShareStatus | null): TicketLabel =>
  getOwnerLabel(ticket, status) ?? (isHolderPending(ticket) ? { kind: 'holder' } : null);

/** Every label is a pill in these colours (prototype `.lbl`, owner ruling 2026-11-25). */
export const TICKET_LABEL_COLORS = {
  accepted: { background: Theme.colors.oceanBlue[500], text: Theme.colors.darkBlue[900] },
  pending: { background: Theme.colors.oceanBlue[50], text: Theme.colors.oceanBlue[900] },
  holder: { background: Theme.colors.orange[100], text: Theme.colors.orange[900] },
};

/** A labelled card's 1px border takes its label's pill colour; an unlabelled card has none. */
export const labelBorderColor = (label: TicketLabel): string | undefined =>
  label ? TICKET_LABEL_COLORS[label.kind].background : undefined;
```

2. `ShareLabel.tsx`: import `TICKET_LABEL_COLORS` from `'../helpers/ticketLabel'`; replace everything from the
   `/** D7: …` JSDoc above the component through the end of `styles` so both kinds render the same pill (delete
   `pendingText` and the pill's fixed `backgroundColor`; the old JSDoc describes the retired teal text):

```tsx
/** Both share labels are pills (owner, 2026-11-25, over D7): cyan once accepted, light cyan while the share waits. */
const ShareLabel = ({ kind, name }: ShareLabelProps) => {
  const t = useT();
  const colors = TICKET_LABEL_COLORS[kind];
  return (
    <View style={[styles.pill, { backgroundColor: colors.background }]}>
      <Text style={[styles.pillText, { color: colors.text }]} numberOfLines={1}>
        {kind === 'accepted' ? t('Shared with {name}', { name: name ?? '' }) : t('Shared, not accepted yet')}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: { flexShrink: 1, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 },
  pillText: { fontFamily: Theme.fonts.fontFamily.normal, fontSize: Theme.fonts.fontSize.caption },
});
```

3. `TicketTitle.tsx`: import `useShareStatusValue` instead of `useOwnerLabel`, and
   `{ TICKET_LABEL_COLORS, getTicketLabel }` from `'./helpers/ticketLabel'` instead of `isHolderPending`. In
   `TicketTitle`, replace the `label` and `showHolderTag` lines with
   `const label = getTicketLabel(tickets[currentTicket - 1], useShareStatusValue());` and the array's first item with
   `label?.kind === 'holder' ? <HolderTag key="holder" /> : label ? <ShareLabel key="share" {...label} /> : null,`
   (keep the comment above it). In `HolderTag`, the `Text`'s opening tag becomes exactly
   `<Text style={styles.holderTagText} numberOfLines={1}>` (the plan's grep reads that order). Set `styles.holderTag` to
   `flexShrink: 1, backgroundColor: TICKET_LABEL_COLORS.holder.background, borderRadius: 4, paddingHorizontal: 8,
   paddingVertical: 4` (in that order) and `styles.holderTagText`'s colour to `TICKET_LABEL_COLORS.holder.text`.
4. `useShareStatus.ts`: delete `useOwnerLabel` and the imports only it used (`getOwnerLabel`, `OwnerLabel`,
   `OrderTicket`).
5. `ItemCard.tsx`: replace the `isHighlighted?: boolean` prop with
   `/** A 1px border in this colour over the status borders: a ticket label's colour (owner, 2026-11-25). */`
   `labelColor?: string;`, destructure `labelColor`, replace `isHighlighted && styles.highlightedContainer,` with
   `labelColor ? [styles.labelledContainer, { borderColor: labelColor }] : undefined,` (still last before `minHeight`),
   and replace `highlightedContainer` with `labelledContainer: { borderWidth: 1 }`.
6. `TicketCard.tsx`: rename the `isHighlighted` prop to `labelColor?: string` (destructuring, type, and
   `labelColor={labelColor}` on `ItemCard`). Nothing else.
7. `ItemCarousel.tsx`: replace the whole file with the text below (keep its JSDoc on the component). `startIndex`
   reads `initialIndex` once: a mounted list that started at 0 still scrolls to a later `initialScrollIndex` at its
   next content-size change (`_maybeScrollToInitialScrollIndex` in `VirtualizedList.js` re-reads the prop and sets its
   once-only flag only for an index above 0), so passing the live prop would move a carousel that did not remount;
   `TicketCarousel`'s start changes on every swipe. Contract case 4 pins it.

```tsx
import React, { useEffect, useRef, useState, ReactNode } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions, ViewToken } from 'react-native';

import Spacer from '@components/Spacer';
import CarouselDots from '@components/CarouselDots';

interface ItemCarouselProps<T> {
  data: T[];
  renderItem: (item: T) => ReactNode;
  keyExtractor: (item: T, index: number) => string;
  HeaderComponent?: ReactNode;
  showDots?: boolean;
  onIndexChange?: (index: number) => void;
  /** The item the carousel opens on, read once when it mounts; the first item by default. */
  initialIndex?: number;
}

/**
 * The item on screen. The list reports viewable items only after it has scrolled, so the item it opens on is reported
 * once, on mount; after that, every item the list reports. The dots mount on the first item and step to the start
 * then, as a swipe would: mounted on a later item they would draw the dots before it too small.
 */
const useVisibleIndex = (initialIndex: number, onIndexChange?: (index: number) => void) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems.length > 0 && viewableItems[0].index !== null) {
      const newIndex = viewableItems[0].index;
      setCurrentIndex(newIndex);
      onIndexChange?.(newIndex);
    }
  }).current;
  const startRef = useRef({ index: initialIndex, onIndexChange });
  useEffect(() => {
    setCurrentIndex(startRef.current.index);
    startRef.current.onIndexChange?.(startRef.current.index);
  }, []);
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 50 }).current;
  return { currentIndex, onViewableItemsChanged, viewabilityConfig };
};

// Item i starts at i pages, exactly where the list snaps, so a start index lands on its page
const pageLayout = (pageWidth: number) => (_: unknown, index: number) => ({
  length: pageWidth,
  offset: pageWidth * index,
  index,
});

/**
 * Generic carousel component for displaying items (tickets, products, etc.)
 * Provides horizontal scrolling with pagination and optional dot indicators
 */
const ItemCarousel = <T,>({
  data,
  renderItem,
  keyExtractor,
  HeaderComponent,
  showDots = true,
  onIndexChange,
  initialIndex = 0,
}: ItemCarouselProps<T>) => {
  const startIndex = useRef(initialIndex).current;
  const { currentIndex, onViewableItemsChanged, viewabilityConfig } = useVisibleIndex(startIndex, onIndexChange);
  // One page is a card (screenWidth - 32) and the 16 gap before it
  const pageWidth = useWindowDimensions().width - 16;
  const flatListRef = useRef<FlatList>(null);

  const renderCarouselItem = ({ item }: { item: T }) => (
    <View style={[styles.page, { width: pageWidth }]}>{renderItem(item)}</View>
  );

  return (
    <View>
      {HeaderComponent}
      {HeaderComponent && <Spacer spacing={8} />}
      <FlatList
        ref={flatListRef}
        data={data}
        renderItem={renderCarouselItem}
        keyExtractor={keyExtractor}
        getItemLayout={pageLayout(pageWidth)}
        initialScrollIndex={startIndex}
        horizontal
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        decelerationRate="fast"
        snapToInterval={pageWidth}
        snapToAlignment="start"
        ListFooterComponent={<Spacer spacing={16} horizontal />}
        bounces={data.length > 1}
      />
      {showDots && data.length > 1 && (
        <>
          <Spacer spacing={8} />
          <CarouselDots length={data.length} currentIndex={currentIndex} />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  page: { paddingLeft: 16 },
});

export default ItemCarousel;
```

8. `HolderSheetProvider.tsx`: no change (owner's answer 3 (c), 2026-11-27): the carousel reopens on the ticket on
   screen, so no ticket id has to reach `TicketCarousel`.
9. Create `src/screens/OrderDetails/hooks/useCurrentTicket.ts` with exactly the text below. It keys on the first
   ticket's `id`, not `contentId`: a shared order's tickets all carry `contentId: ''` (the shared-ticket mapping,
   `src/mappings/getTicketShares.ts:104` at `18fde505`). An empty ticket list keeps the position: a shared order
   empties its tickets before every load (`clearOrderDetails()` in `useSharedOrderLoad.ts` `load`, run on focus and
   pull-to-refresh) while `TicketCarousel` stays mounted, so resetting on a blank would undo answer 3 (c) there.

```ts
import { useState } from 'react';

/**
 * The ticket on screen (1-based). A different order shown by the same screen (another first ticket) starts again on
 * its first ticket, so reopening where the user was (H10, owner 2026-11-27) never carries over to another order. An
 * empty ticket list (an order cleared before it reloads) keeps the position.
 */
export const useCurrentTicket = (firstTicketId: number | undefined) => {
  const [currentTicket, setCurrentTicket] = useState(1);
  const [shownFirstTicketId, setShownFirstTicketId] = useState(firstTicketId);
  if (firstTicketId !== undefined && firstTicketId !== shownFirstTicketId) {
    setShownFirstTicketId(firstTicketId);
    setCurrentTicket(1);
  }
  return [currentTicket, setCurrentTicket] as const;
};
```

   Then `TicketCarousel.tsx`: replace the whole file with the text below. Its `HolderSheetProvider` line is HEAD's.

```tsx
import React from 'react';

import { useOrdersStore } from '@store';

import ItemCarousel from '@components/ItemCarousel';
import WarningBanner from '@components/WarningBanner';
import { useT } from '@transifex/react';
import { StyleSheet, View } from 'react-native';
import TicketTitle from './TicketTitle';
import TicketCard from './TicketCard';
import CarouselSkeleton from './CarouselSkeleton';
import HolderSheetProvider from './holder/HolderSheetProvider';
import { hasHolderPending } from './helpers/holderPending';
import { getTicketLabel, labelBorderColor } from './helpers/ticketLabel';
import { useCurrentTicket } from './hooks/useCurrentTicket';
import { CarouselIndexProvider, useCarouselAlignmentProvider } from './CarouselAlignmentContext';
import { useShareStatusValue } from './sendTickets/useShareStatus';

import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';

const HolderBanner = () => {
  const t = useT();
  return (
    <View style={styles.banner}>
      <WarningBanner
        title={t('Your tickets are almost ready')}
        text={t('Fill in the holder details and your tickets will be ready right away.')}
      />
    </View>
  );
};

const TicketCarousel = ({
  tickets,
  isLoading,
  onHolderSaved,
}: {
  tickets: OrderTicket[];
  isLoading: boolean;
  // Left out on a recipient's shared order: no holder sheet, so the lock shows without "Fill in details" (D16)
  onHolderSaved?: () => void;
}) => {
  const [currentTicket, setCurrentTicket] = useCurrentTicket(tickets[0]?.id);
  const isGov = useOrdersStore()?.orderDetails?.isGovWalletEnabled;
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment;
  const barcodeType = useOrdersStore()?.orderDetails?.barcodeType;
  const shareStatus = useShareStatusValue();
  // Everything TicketCard's layout depends on; when it changes, heights are re-measured from scratch
  const layoutKey = React.useMemo(
    () => JSON.stringify([tickets, isGov, isIrisPending, barcodeType, shareStatus]),
    [tickets, isGov, isIrisPending, barcodeType, shareStatus],
  );
  const { value, Provider } = useCarouselAlignmentProvider(layoutKey);

  const keyExtractor = (item: OrderTicket, index: number) => `ticket-${index}-${item.barcode}`;
  const hasBothCanceledAndActive =
    tickets.some((ticket) => ticket.status === ORDER_STATUS.CANCELLED) &&
    tickets.some((ticket) => ticket.status === ORDER_STATUS.COMPLETED);
  const hasBothGovAndNoGov =
    tickets.some((ticket) => ticket.govShowBarcode) && tickets.some((ticket) => !ticket.govShowBarcode);

  const renderTicket = (ticket: OrderTicket) => {
    const index = tickets.indexOf(ticket);
    return (
      <CarouselIndexProvider key={layoutKey} value={index}>
        <TicketCard
          ticket={ticket}
          hasBothCanceledAndActive={hasBothCanceledAndActive}
          hasBothGovAndNoGov={hasBothGovAndNoGov}
          labelColor={labelBorderColor(getTicketLabel(ticket, shareStatus))}
        />
      </CarouselIndexProvider>
    );
  };

  // Not gated on isLoading: a refetch keeps the stored tickets, so the banner stays while a save refetches.
  const banner = onHolderSaved && hasHolderPending(tickets) ? <HolderBanner /> : null;
  const withHolderSheet = (children: React.ReactNode) =>
    onHolderSaved ? <HolderSheetProvider onSaved={onHolderSaved}>{children}</HolderSheetProvider> : <>{children}</>;

  if (isLoading) {
    return withHolderSheet(
      <>
        {banner}
        <CarouselSkeleton />
      </>,
    );
  }

  if (!tickets || tickets.length === 0) {
    return withHolderSheet(null);
  }

  const HeaderComponent = <TicketTitle totalTickets={tickets.length} currentTicket={currentTicket} />;
  // A rebuild (holder save, pull-to-refresh, return to the screen) reopens on the ticket that was on screen, which
  // after a save is usually the saved one (H10, owner 2026-11-27). Clamped if the order now has fewer tickets.
  const startIndex = Math.min(currentTicket, tickets.length) - 1;

  return withHolderSheet(
    <>
      {banner}
      <Provider value={value}>
        <ItemCarousel
          data={tickets}
          renderItem={renderTicket}
          keyExtractor={keyExtractor}
          HeaderComponent={HeaderComponent}
          showDots={tickets.length > 1}
          initialIndex={startIndex}
          onIndexChange={(index) => setCurrentTicket(index + 1)}
        />
      </Provider>
    </>,
  );
};

const styles = StyleSheet.create({
  banner: { paddingHorizontal: 16, paddingBottom: 16 },
});

export default TicketCarousel;
```

10. `HolderLockedBox.tsx`: JSDoc first sentence becomes "Replaces the barcode area of a ticket whose holder details
    are still missing: the prototype's bordered lock box with "Fill in details" inside (owner, 2026-11-25)." (keep the
    D16 sentence). Replace everything from `<View style={styles.lockedArea}>` to the end of the `holderSheet` block
    with one box that holds the lock, the text and the button:

```tsx
      <View style={styles.lockBox}>
        <HolderLock width={32} height={32} />
        <Spacer spacing={8} />
        <Text style={styles.text}>{t('Available once the holder details are filled in.')}</Text>
        {holderSheet ? (
          <>
            <Spacer spacing={16} />
            <PrimaryButton
              primaryLabel={t('Fill in details')}
              onPress={() => holderSheet.openHolderSheet(ticket.contentId, ticket.id)}
              containerStyle={styles.button}
            />
          </>
        ) : null}
      </View>
```

    In the styles, delete `lockedArea` and `buttonContainer`, drop `width: 249` from `text`, keep `dashedLine` and
    `button` (height 40), and add this entry with its comment, keys in this order (Prettier splits the line). The 16
    spacer is the prototype's gap 8 plus the button's margin-top 8.

```ts
  // Prototype `.a-tk .tk-lock`: grey 500 border, radius 8, padding 24/16/16; the text keeps body2 (owner, 2026-11-25)
  lockBox: { borderWidth: 1, borderColor: Theme.colors.grey[500], borderRadius: 8, paddingTop: 24, paddingHorizontal: 16, paddingBottom: 16, alignItems: 'center' },
```

11. `WarningBanner.tsx`: delete `BANNER_BACKGROUND`, `BANNER_BORDER` and their Figma comment; set `container` to
    `backgroundColor: Theme.colors.orange[50], borderWidth: 1, borderColor: Theme.colors.orange[500], borderRadius: 8,
    padding: 16, gap: 8` (in that order) and both `title` and `text` colours to `Theme.colors.darkBlue[900]`; above
    `styles` add this comment:

```ts
// Prototype `.banner` (owner, 2026-11-25): theme orange 50 and 500, padding 16, gap 8, ink 900 text; body2 stays
```

12. `TicketDetails.tsx`: change only the label: match `{t('Full Name')} <Text style={ticketTextStyle}>` and replace it
    with `{t('Full name')} <Text style={ticketTextStyle}>`. Include the inner `<Text` in both strings: an edit whose
    text ends in the space can drop it, which glues the label to the value. After Prettier the row reads
    `{t('Full name')}{' '}` (the plan's Acceptance block 6, line 2 checks it).
13. `TicketFormField.tsx`: add the prop after `certificateType`
    `/** The invalid-email message; the holder sheet passes its own (H4). Defaults to the Reservation's. */`
    `invalidEmailMessage?: string;`, destructure it, and set `invalidEmail: invalidEmailMessage ?? t('Invalid email address'),`.
14. `useTicketHolderForm.ts`: in `holderMessages`, `invalidEmail: t('Enter a valid email address.'),` and the comment
    above `fieldErrors` becomes `// TicketFormField's own format messages, except the email message the sheet also
    gives the field (H4).`
15. `TicketHolderSheet.tsx`: in `HolderField`, add `const t = useT();` as its first line (before the Phone early
    return), the comment `// The same email message as Save gives (useTicketHolderForm), for the re-check while typing
    (H4)` above the final `return` (the one that renders `TicketFormField`, not the Phone early return), and `invalidEmailMessage={t('Enter a valid email address.')}` as the last prop of its
    `TicketFormField`. `HolderPhoneField` gets nothing.
16. Format your 15 files: `npx prettier --write --end-of-line auto <the 15 paths>` (this also formats
    `TicketCard.tsx`, `TicketTitle.tsx`, `TicketDetails.tsx` and `TicketFormField.tsx`, unformatted at HEAD).

## Tests (binding names)

The main agent wrote these before you start; never edit or rename them. Red proof: apply the mutation, run the
Done-when command, record the red line, revert, record the green line.

- `__tests__/ticketLabel.test.ts`
  - `a share label wins over the holder label` — mutation: check `isHolderPending` before `getOwnerLabel`.
  - `a ticket missing holder details that is not shared gets the holder label` — drop the holder branch.
  - `a ready ticket that is not shared, a cancelled ticket and no ticket get no label` — return `{ kind: 'holder' }`
    when `isHolderPending` is false.
  - `each label has the prototype pill colours` — pending text `Theme.colors.oceanBlue[700]`.
  - `a labelled card's border is its label's pill colour, and an unlabelled card has none` — return `.text`.
- `__tests__/itemCarousel.test.tsx`
  - `starts on the first item and reports it when no start is given` — delete the
    `startRef.current.onIndexChange?.(startRef.current.index);` line.
  - `starts on the given item, at its snap page, and reports it` — delete `getItemLayout`; its first-dots assertion
    also turns red under `useState(initialIndex)` in `useVisibleIndex` (the dots must mount on 0).
  - `each item is one page wide with no header or separator, so laid-out items match getItemLayout` — put back
    `ListHeaderComponent={<Spacer spacing={16} horizontal />}`.
  - `reads its start once: a new start on a mounted carousel moves nothing` — pass the live prop,
    `initialScrollIndex={initialIndex}`.
- `__tests__/currentTicket.test.tsx`
  - `keeps the ticket on screen while the order stays the same, even through a reload's empty list` — drop the
    `firstTicketId !== undefined &&` guard.
  - `starts a different order on its first ticket` — delete the `setCurrentTicket(1);` line.
- `__tests__/ticketFormField.test.tsx`
  - `keeps the Reservation message when the caller gives none` — default `t('Enter a valid email address.')`.
  - `shows the message the holder sheet gives` — ignore the prop.

## Done when

`npx jest --ci __tests__/ticketLabel.test.ts __tests__/itemCarousel.test.tsx __tests__/ticketFormField.test.tsx __tests__/currentTicket.test.tsx`
prints `Tests:       13 passed, 13 total` (5 + 4 + 2 + 2; planning dry runs on the same texts, file by file).

## Constraints and traps

- Run only the Done-when command (plus Prettier in step 16); the main agent runs ESLint, tsc and the grep blocks.
- No `build/probe-b3*` folder may exist (planning probes, deleted by the main agent before you start): jest's
  positional paths also match their `__tests__`, so the Done-when would count more than 13. If it does, stop and report.
- Never stage, commit, move refs, or edit the plan, a test or this brief. A step that cannot be done as written: stop
  and report with evidence (→ the plan's Risks).
- Function cap 50: `ItemCarousel` ends at 49 lines only with `useVisibleIndex` and `pageLayout` outside it;
  `TicketCarousel` (88 at HEAD, over the cap already) shrinks to 83 with `HolderBanner` outside it
  (→ knowledge:concerns/order-details-size.md). Add nothing else to `TicketCard` (over the cap already).
- Keep `react-native/no-inline-styles` quiet: literal style values go in `StyleSheet.create` (hence `styles.page`,
  `styles.banner`, `styles.labelledContainer`); computed values (`pageWidth`, colours) may stay inline.
- No new string: "Enter a valid email address." already exists (`ShareStep.tsx`); "Full name" is the only changed
  source string. Never run `yarn tx-push` or `txjs-cli push` (owner decides).
- Transifex: "Full Name" is translated today; "Full name" and "Enter a valid email address." are not in Transifex
  (→ knowledge:concerns/transifex-push-credentials.md). Expected, not yours to fix.
- `TicketHolderSheet.tsx`: hooks before the early return (`useT` first in `HolderField`).
- Gotchas: → knowledge:concerns/ticket-details-jsx-space.md, → knowledge:concerns/prettier-crlf-windows.md,
  → knowledge:concerns/holder-sheet-reservation-store.md.

## Report

Files changed; the Done-when output verbatim; one `Red proof` line per test above (red line, then green line after the
revert, or `red proof not run: <reason>`); any step you could not follow as written, with evidence; assumptions;
mistakes and how you corrected them; anything unresolved.
