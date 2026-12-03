import React from 'react';
import { Text } from 'react-native';
import { act, create } from 'react-test-renderer';
import type { ReactTestInstance } from 'react-test-renderer';

import TicketCarousel from '../src/screens/OrderDetails/TicketCarousel';
import OrderDetails from '../src/screens/OrderDetails/OrderDetails';
import { SharedOrderProvider } from '../src/screens/OrderDetails/SharedOrderContext';
import type { OrderTicket } from '../src/types/orderDetails';

const mockSkeleton = jest.fn();
// The order store while an order loads: no order yet, tickets as the screen passes them.
const mockState = { contentId: 'c1', orderDetails: null, orderTickets: [] };

jest.mock('@transifex/react', () => ({ useT: () => (text: string) => text }));
jest.mock('@store', () => ({
  useOrdersStore: (selector?: (state: unknown) => unknown) => (selector ? selector(mockState) : mockState),
  useUserStore: () => ({ fontScale: 1 }),
}));
jest.mock('react-native-skeleton-content-nonexpo', () => (props: { layout: object[] }) => {
  mockSkeleton(props);
  return null;
});
jest.mock('@components/icons', () => ({ MoreIcons: () => null }));
jest.mock('@components/ItemCarousel', () => () => null);
jest.mock('../src/screens/OrderDetails/TicketTitle', () => () => null);
jest.mock('../src/screens/OrderDetails/TicketCard', () => () => null);
jest.mock(
  '../src/screens/OrderDetails/holder/HolderSheetProvider',
  () =>
    ({ children }: { children: React.ReactNode }) =>
      children,
);
jest.mock('../src/screens/OrderDetails/sendTickets/useShareStatus', () => ({ useShareStatusValue: () => null }));

const BANNER = 'Your tickets are almost ready';
const pendingTickets = [{ id: 1, barcode: 'b1', status: 'CO', holderDetailsMissing: true }] as unknown as OrderTicket[];
const noop = () => undefined;

/** Renders, returns every Text's content, and unmounts. */
const textsOf = (element: React.ReactElement) => {
  let renderer: ReturnType<typeof create> | undefined;
  act(() => {
    renderer = create(element);
  });
  const texts = renderer!.root
    .findAllByType(Text)
    .map((node: ReactTestInstance) => [node.props.children].flat().join(''));
  act(() => renderer!.unmount());
  return texts;
};

/** The bars of every skeleton the element draws. */
const skeletonLayouts = (element: React.ReactElement) => {
  textsOf(element);
  return mockSkeleton.mock.calls.map(([props]) => props.layout);
};

beforeEach(() => mockSkeleton.mockClear());

test('hides the holder banner while the ticket carousel shows its skeleton', () => {
  expect(textsOf(<TicketCarousel tickets={pendingTickets} isLoading onHolderSaved={noop} />)).not.toContain(BANNER);
});

test('shows the holder banner with the loaded tickets', () => {
  expect(textsOf(<TicketCarousel tickets={pendingTickets} isLoading={false} onHolderSaved={noop} />)).toContain(BANNER);
});

test('adds a Shared by bar under the order number bar while a shared order loads', () => {
  const shared = (
    <SharedOrderProvider value={{ shareId: 's1', sharedBy: '' }}>
      <OrderDetails isLoading />
    </SharedOrderProvider>
  );
  expect(skeletonLayouts(shared)).toEqual([
    [
      { key: 'switch', width: 176, height: 24, borderRadius: 4 },
      { key: 'sharedBy', width: 154, height: 24, borderRadius: 4, marginTop: 4 },
    ],
  ]);
});

test("keeps one bar while an owner's order loads", () => {
  expect(skeletonLayouts(<OrderDetails isLoading />)).toEqual([
    [{ key: 'switch', width: 176, height: 24, borderRadius: 4 }],
  ]);
});
