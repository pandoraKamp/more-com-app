import { mapEntertainmentOrders } from '../src/mappings/getOrderHistory';
import type { EntertainmentOrder, EntertainmentOrderDTO } from '../src/types/orders';

jest.mock('../src/store', () => ({
  useUserStore: { getState: () => ({}) },
}));

const SHARE_ID = 'fadb1d3f-7244-420f-b551-0cc04e886ca6';
const CONTENT_ID = '3c1f0f5e-0a51-4f6c-9a39-7d9bd1e2a001';

const dto = (overrides: Partial<EntertainmentOrderDTO>): EntertainmentOrderDTO => ({
  orderId: 'O1',
  title: 'Show',
  orderDetailsPath: `/order-details/${CONTENT_ID}`,
  eventDate: '2026-12-01T20:00:00',
  orderStatus: 'CO',
  venue: 'Theatre',
  numberOfTickets: 2,
  numberOfProducts: 0,
  numberOfDeletedTickets: 0,
  numberOfDeletedProducts: 0,
  featuredImage: 'image.jpg',
  isSeasonTicket: false,
  dateCreated: '2026-11-01T10:00:00',
  ...overrides,
});

const sharedDto = (sharedBy: string) =>
  dto({ orderDetailsPath: `/shared-tickets/${SHARE_ID}`, isShared: true, sharedBy, numberOfTickets: 1 });

const rowsOf = (orders: EntertainmentOrderDTO[]) => {
  const result = mapEntertainmentOrders(orders, null);
  return { allIds: result.allIds, byId: result.byId as unknown as Record<string, EntertainmentOrder> };
};

describe('order history shared rows', () => {
  it('marks shared rows and keeps sharedBy verbatim', () => {
    const { allIds, byId } = rowsOf([sharedDto('Vasilis K.')]);
    const key = `shared:${SHARE_ID}`;

    expect(allIds).toEqual([key]);
    expect(byId[key]).toMatchObject({
      id: 'O1',
      isShared: true,
      sharedBy: 'Vasilis K.',
      orderHistoryPath: `/shared-tickets/${SHARE_ID}`,
    });
    expect(rowsOf([sharedDto('')]).byId[key].sharedBy).toBe('');
  });

  it('treats a missing isShared as false', () => {
    const { allIds, byId } = rowsOf([dto({})]);

    expect(allIds).toEqual(['O1']);
    expect(byId.O1).toMatchObject({ id: 'O1', isShared: false, sharedBy: '' });
  });

  it('keeps an owned and a shared row with the same orderId', () => {
    const { allIds, byId } = rowsOf([dto({}), sharedDto('Vasilis K.')]);
    const key = `shared:${SHARE_ID}`;

    expect(allIds).toEqual(['O1', key]);
    expect(byId.O1.isShared).toBe(false);
    expect(byId.O1.orderHistoryPath).toBe(`/order-details/${CONTENT_ID}`);
    expect(byId[key].isShared).toBe(true);
    expect(byId[key].id).toBe('O1');
  });
});
