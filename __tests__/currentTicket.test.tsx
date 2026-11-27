import React from 'react';
import { act, create } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';

import { useCurrentTicket } from '../src/screens/OrderDetails/hooks/useCurrentTicket';

let current = 0;
let setCurrent: (ticket: number) => void = () => undefined;

const Probe = ({ firstTicketId }: { firstTicketId: number | undefined }) => {
  const [ticket, setTicket] = useCurrentTicket(firstTicketId);
  current = ticket;
  setCurrent = setTicket;
  return null;
};

let renderer: ReactTestRenderer | undefined;

const show = (firstTicketId: number | undefined) =>
  act(() => {
    if (renderer) renderer.update(<Probe firstTicketId={firstTicketId} />);
    else renderer = create(<Probe firstTicketId={firstTicketId} />);
  });

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
});

test("keeps the ticket on screen while the order stays the same, even through a reload's empty list", () => {
  show(10);
  expect(current).toBe(1);
  act(() => setCurrent(3));
  show(10);
  expect(current).toBe(3);
  show(undefined);
  show(10);
  expect(current).toBe(3);
});

test('starts a different order on its first ticket', () => {
  show(10);
  act(() => setCurrent(3));
  show(20);
  expect(current).toBe(1);
});
