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
  // Dividers per row, in order: each row but the last ends in one.
  const dividers = await withRendered(
    <SelectStep rows={rows} selected={[]} onToggle={noop} onToggleAll={noop} onContinue={noop} onCancelShare={noop} />,
    (root) => root.findAllByType(SelectTicketRow).map((item) => item.findAllByType(Divider).length),
  );
  expect(dividers).toEqual([1, 1, 0]);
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
