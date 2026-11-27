# Brief: Subagent 1 — send tickets layout — PLAN-preview-fixes-4-send-tickets

Plan `docs/plans/PLAN-preview-fixes-4-send-tickets.md`, row "Subagent 1 — send tickets layout", agent `software-engineer`.

## Why
The 2026-11-25 preview run found six differences between the app's Send tickets sheet and the prototype
(`docs/design/prototype.html`), issues S6-S11 of `docs/handoffs/2026-11-25-preview-run-fixes.md`, batch 4. The plan's
`## Problem` table holds the evidence; the owner's precedence rule is → knowledge:patterns/design-source-precedence.md.
The owner chose 1 (a) (the prototype's sign-in image) and 2 (a) (five more prototype values, E1-E5) on 2026-11-27;
both are written in below.

## Files Owned
- `src/screens/OrderDetails/sendTickets/SelectTicketRow.tsx`
- `src/screens/OrderDetails/sendTickets/SelectStep.tsx`
- `src/screens/OrderDetails/sendTickets/MethodStep.tsx`
- `src/screens/OrderDetails/sendTickets/ShareStep.tsx`
- `src/screens/OrderDetails/sendTickets/CancelShareConfirm.tsx`
- `src/screens/OrderDetails/sendTickets/SendTicketsFlow.tsx`
- `src/screens/OrderDetails/TicketTitle.tsx`

## Files Read-Only
- `__tests__/sendTicketsLayout.test.tsx` (the main agent wrote it; your Done-when runs it).
- `assets/images/login_3d.png` (the main agent added it; `SendTicketsFlow` requires it).
- `src/screens/OrderDetails/helpers/holderPending.ts` (`isHolderPending`), `src/components/buttons/PrimaryButton.tsx`,
  `src/components/buttons/SecondaryButton.tsx` (props `label`, `onPress`, `isDisabled`, `outline`), `src/theme/index.ts`.
- Do not edit: `src/components/buttons/ButtonPair.tsx` (other screens use it), `src/components/Divider.tsx`,
  `sendTickets/ShareLabel.tsx`, the test, the image.

## What exists today
- `SelectTicketRow` draws `ShareLabel` only when `row.state !== 'available'`, ends every row with
  `Spacer 16 / Divider / Spacer 16`, and draws the checkbox at `size={20}`.
- `SelectStep` maps rows with no index; `styles.footer` is `{ paddingTop: 16 }`; the skeleton's check bone is 20.
- `TicketTitle.tsx` holds `const HolderTag` (the holder pill: padding 4/8, one line, `TICKET_LABEL_COLORS.holder`),
  not exported. Export it; do not move or restyle it (batch 3's acceptance greps its styles in this file).
- `CancelShareConfirm` renders `ButtonPair horizontal` ("No" left, "Yes, cancel" right).
- `SendTicketsFlow`'s `GuestStep` renders one `styles.text` line, `Spacer 24`, `PrimaryButton`. `styles.text` has no
  other user.
- The sheet content has `paddingHorizontal: 16` (`MoreInfoSection.tsx`, `actionSheetContainer`); a full-width border
  uses `marginHorizontal: -16` plus `paddingHorizontal: 16`, as `BottomSheet.tsx` `stickyTitle` does.

## Steps
Each edit is exact; the planning copy with all of them was ESLint-, Prettier- and tsc-clean.

1. `TicketTitle.tsx`: replace `const HolderTag = () => {` with
   ```tsx
   /** The holder pill: the ticket header and Send tickets step 2 (S6). */
   export const HolderTag = () => {
   ```
2. `SelectTicketRow.tsx`, imports: add `import { HolderTag } from '../TicketTitle';` after the `TicketDetails` import,
   and `import { isHolderPending } from '../helpers/holderPending';` after the `ShareRow` import.
3. `SelectTicketRow.tsx`: add `isLast: boolean;` to `SelectTicketRowProps` after `isSelected`; insert above the
   component's JSDoc:
   ```tsx
   /** A share label wins over the holder pill, as on the ticket card (prototype `ticketLabel`). */
   const rowLabel = (row: ShareRow) => {
     if (row.state !== 'available') return <ShareLabel kind={row.state} name={row.recipientName} />;
     return isHolderPending(row.ticket) ? <HolderTag /> : null;
   };
   ```
   Destructure `isLast` (`{ row, isSelected, isLast, onToggle, onCancelShare }`) and add
   `const label = rowLabel(row);` after `const isAvailable = …`.
4. `SelectTicketRow.tsx`: `size={20}` → `size={24}`. Replace the label block
   `{row.state !== 'available' ? ( <> <View style={styles.labelRow}> <ShareLabel … /> </View> <Spacer spacing={8} /> </> ) : null}`
   with
   ```tsx
             {label ? (
               <>
                 <View style={styles.labelRow}>{label}</View>
                 <Spacer spacing={8} />
               </>
             ) : null}
   ```
   Keep the "Cancel share" block's own `row.state !== 'available'` test as it is.
5. `SelectTicketRow.tsx`: replace the row's tail `<Spacer spacing={16} /> <Divider /> <Spacer spacing={16} />` with
   ```tsx
         <Spacer spacing={16} />
         {isLast ? null : (
           <>
             <Divider color={Theme.colors.grey[600]} />
             <Spacer spacing={16} />
           </>
         )}
   ```
6. `SelectStep.tsx`: the `<Spacer spacing={24} />` after "Select all" → `<Spacer spacing={16} />`;
   `rows.map((row) => (` → `rows.map((row, index) => (`; add `isLast={index === rows.length - 1}` after `isSelected=…`;
   skeleton check bone `width: 20, height: 20` → `width: 24, height: 24`; `styles.footer` becomes
   `{ marginHorizontal: -16, paddingHorizontal: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: Theme.colors.grey[500] }`
   (one key per line, in that order).
7. `MethodStep.tsx`: both `<Spacer spacing={4} />` → `<Spacer spacing={8} />`; `styles.title` `fontSize` `body1` →
   `body2`; `styles.description` `color` `darkBlue[300]` → `darkBlue[900]`. In the Transfer card, after its text
   column's closing `</View>`, add
   ```tsx
           <Spacer spacing={16} horizontal />
           <View style={styles.muted}>
             <MoreIcons name={'chevron-bold'} size={24} color={Theme.colors.darkBlue[900]} />
           </View>
   ```
8. `ShareStep.tsx`: in `EmailBlock` `<Spacer spacing={8} horizontal />` → `<Spacer spacing={24} horizontal />`; in
   `ShareStep` the `<Spacer spacing={24} />` after `<ShareIntro …/>` → `16`. Styles: `blockTitle.fontSize` `body1` →
   `body2`; `blockText.color` `darkBlue[300]` → `darkBlue[900]`; delete `emailRow.paddingTop: 8`; `fieldError.marginTop`
   4 → 8; `orRow.marginVertical` 24 → 16; `orText.color` `darkBlue[300]` → `grey[700]`.
9. `CancelShareConfirm.tsx`: replace `import ButtonPair from '@components/buttons/ButtonPair';` with
   `import { PrimaryButton } from '@components/buttons';` and
   `import SecondaryButton from '@components/buttons/SecondaryButton';`. Replace `<Spacer spacing={24} />` and the
   whole `<ButtonPair … />` with
   ```tsx
         <Spacer spacing={16} />
         {/* The app stacks the pair: "Yes, cancel" on top, full width, gap 8 (prototype `.dev.app .m-btns`) */}
         <PrimaryButton primaryLabel={t('Yes, cancel')} onPress={confirm} isLoading={busy} isDisabled={busy} />
         <Spacer spacing={8} />
         <SecondaryButton label={t('No')} onPress={onNo} isDisabled={busy} outline />
   ```
10. `SendTicketsFlow.tsx`: add `Image` to the `react-native` import (first, alphabetical). Above
    `const INITIAL_FLOW` add `const signInImage = require('../../../../assets/images/login_3d.png');` and a blank line.
    In `GuestStep` replace the `Text` line and its `<Spacer spacing={24} />` with
    ```tsx
          <Image source={signInImage} resizeMode="contain" style={styles.guestImage} />
          <Spacer spacing={16} />
          <Text style={styles.guestTitle}>{t('Sign in or create an account to send tickets.')}</Text>
          <Spacer spacing={16} />
    ```
    Replace `styles.text` with
    ```tsx
      guestImage: {
        width: 96,
        height: 96,
        alignSelf: 'center',
      },
      guestTitle: {
        color: Theme.colors.darkBlue[900],
        fontFamily: Theme.fonts.fontFamily.extrabold,
        fontSize: Theme.fonts.fontSize.body1,
        textAlign: 'center',
      },
    ```
11. `npx prettier --write --end-of-line auto` on the seven files, then run the plan's blocks 3-6 (they grep your
    files; quoted in the plan's `### Acceptance`, e.g.
    `rg -U -q 'footer: \{\s*marginHorizontal: -16,\s*paddingHorizontal: 16,\s*paddingTop: 16,\s*borderTopWidth: 1,\s*borderTopColor: Theme\.colors\.grey\[500\],\s*\},' src/screens/OrderDetails/sendTickets/SelectStep.tsx`).

## Tests (binding names)
`__tests__/sendTicketsLayout.test.tsx`, written by the main agent before you start; never edit or rename it.
- `S6: a step 2 ticket missing holder details shows the holder pill, unless a share label takes its place` — red if
  `rowLabel` checks `isHolderPending` before the share state.
- `S7: step 2 draws a divider between rows only, and 24 checkboxes` — red if the row ignores `isLast`
  (`{false ? null : (`) or keeps `size={20}`.
- `S10: the cancel confirm puts "Yes, cancel" above "No", each wired to its own action` — red if "Yes, cancel" gets
  `onPress={onNo}`.

Exact text (planning dry run: 3 of 3 red on a HEAD copy of `src/`, 3 of 3 green on the edited copy, each mutation
above 1 failed and 2 passed; ESLint, Prettier and tsc clean):
```tsx
import React from 'react';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

import SelectTicketRow from '../src/screens/OrderDetails/sendTickets/SelectTicketRow';
import SelectStep from '../src/screens/OrderDetails/sendTickets/SelectStep';
import CancelShareConfirm from '../src/screens/OrderDetails/sendTickets/CancelShareConfirm';
import Divider from '@components/Divider';
import { cancelTicketShare } from '../src/api/ticketShares';
import type { ShareRow } from '../src/helpers/ticketShareRules';
import type { OrderTicket } from '../src/types/orderDetails';

const mockIcon = jest.fn();

jest.mock('@transifex/react', () => ({ useT: () => (text: string) => text }));
jest.mock('@store', () => ({}));
jest.mock('react-native-fast-image', () => () => null);
jest.mock('react-native-skeleton-content-nonexpo', () => () => null);
jest.mock('react-native-gesture-handler', () => ({ ScrollView: jest.requireActual('react-native').ScrollView }));
jest.mock('react-native-toast-message', () => ({ show: jest.fn() }));
jest.mock('@components/icons', () => ({
  MoreIcons: (props: { name: string; size: number }) => {
    mockIcon(props);
    return null;
  },
}));
jest.mock('../src/screens/OrderDetails/TicketDetails', () => () => null);
jest.mock('../src/screens/OrderDetails/sendTickets/useShareStatus', () => ({
  refreshShareStatus: jest.fn(),
  useShareStatusValue: () => null,
}));
jest.mock('../src/api/ticketShares', () => ({ cancelTicketShare: jest.fn(() => Promise.resolve()) }));
// Each button renders its label as a pressable Text, so the tests read the buttons' order and wiring.
jest.mock('@components/buttons/PrimaryButton', () => {
  const { createElement } = jest.requireActual('react');
  const { Text: MockText } = jest.requireActual('react-native');
  return (props: { primaryLabel: string; onPress: () => void }) =>
    createElement(MockText, { onPress: props.onPress }, props.primaryLabel);
});
jest.mock('@components/buttons/SecondaryButton', () => {
  const { createElement } = jest.requireActual('react');
  const { Text: MockText } = jest.requireActual('react-native');
  return (props: { label: string; onPress: () => void }) =>
    createElement(MockText, { onPress: props.onPress }, props.label);
});

const noop = () => undefined;

const row = (id: number, state: ShareRow['state'], holderDetailsMissing = false): ShareRow => ({
  ticket: { id, status: 'CO', holderDetailsMissing, imageUrl: '' } as unknown as OrderTicket,
  state,
  recipientName: state === 'accepted' ? 'Maria P.' : null,
});

const textOf = (node: ReactTestInstance) => [node.props.children].flat().join('');

/** Renders, hands the root to `read`, and unmounts. */
const withRendered = async <T,>(element: React.ReactElement, read: (root: ReactTestInstance) => T | Promise<T>) => {
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(element);
  });
  try {
    return await read(renderer!.root);
  } finally {
    act(() => renderer!.unmount());
  }
};

const rowTexts = (item: ShareRow) =>
  withRendered(<SelectTicketRow row={item} isSelected={false} isLast onToggle={noop} onCancelShare={noop} />, (root) =>
    root.findAllByType(Text).map(textOf),
  );

beforeEach(() => {
  mockIcon.mockClear();
  (cancelTicketShare as jest.Mock).mockClear();
});

test('S6: a step 2 ticket missing holder details shows the holder pill, unless a share label takes its place', async () => {
  expect(await rowTexts(row(1, 'available', true))).toContain('Holder details needed');
  expect(await rowTexts(row(2, 'available', false))).not.toContain('Holder details needed');
  const pendingShare = await rowTexts(row(3, 'pending', true));
  expect(pendingShare).toContain('Shared, not accepted yet');
  expect(pendingShare).not.toContain('Holder details needed');
});

test('S7: step 2 draws a divider between rows only, and 24 checkboxes', async () => {
  const rows = [row(1, 'available'), row(2, 'available', true), row(3, 'pending')];
  const dividers = await withRendered(
    <SelectStep rows={rows} selected={[]} onToggle={noop} onToggleAll={noop} onContinue={noop} onCancelShare={noop} />,
    (root) => root.findAllByType(Divider).length,
  );
  expect(dividers).toBe(2);
  const boxes = mockIcon.mock.calls.map(([props]) => props).filter((props) => props.name.startsWith('checkbox'));
  expect(boxes.map((props) => props.size)).toEqual([24, 24, 24]);
});

test('S10: the cancel confirm puts "Yes, cancel" above "No", each wired to its own action', async () => {
  const onNo = jest.fn();
  const onClose = jest.fn();
  await withRendered(
    <CancelShareConfirm contentId="c1" ticketId="t1" onNo={onNo} onClose={onClose} />,
    async (root) => {
      const buttons = root.findAllByType(Text).filter((node) => node.props.onPress);
      expect(buttons.map(textOf)).toEqual(['Yes, cancel', 'No']);
      const press = (index: number) => buttons[index].props.onPress();
      act(() => press(1));
      expect(onNo).toHaveBeenCalledTimes(1);
      expect(cancelTicketShare).not.toHaveBeenCalled();
      await act(async () => press(0));
      expect(cancelTicketShare).toHaveBeenCalledWith('c1', 't1');
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );
});
```

## Done when
`npx jest --ci __tests__/sendTicketsLayout.test.tsx` prints `Tests:       3 passed, 3 total` (at HEAD: 3 failed).

## Constraints and traps
- Function cap 50: `SelectTicketRow` is 49 lines after these edits; add nothing else to it.
- Files are CRLF on disk (`core.autocrlf`); format with `--end-of-line auto` (→ knowledge:concerns/prettier-crlf-windows.md).
- No new user-facing text: every `t(...)` string already exists.
- `tsc` also reads `build/` copies; filter its output with `^src/` (→ knowledge:concerns/tsc-includes-build.md).
- Never press Back with a sheet open on the device (X2); you run no device step.
- Never stage or commit; never edit the plan, this brief, the test or the image.

## Report
Files changed; the Done-when output verbatim; a `Red proof` line per test (the mutation's red line and the green
line after reverting it); the blocks 3-6 result; assumptions; mistakes and how you corrected them; anything unresolved.
