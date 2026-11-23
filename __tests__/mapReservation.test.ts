import { mapReservationData } from '../src/mappings/getReservation';

describe('mapReservationData ticketPersonAfterPurchase', () => {
  it('maps ticketPersonAfterPurchase from the camelCase field', () => {
    expect(mapReservationData({ ticketPersonAfterPurchase: true }).ticketPersonAfterPurchase).toBe(true);
  });

  it('maps ticketPersonAfterPurchase from the PascalCase field', () => {
    expect(mapReservationData({ TicketPersonAfterPurchase: true }).ticketPersonAfterPurchase).toBe(true);
  });

  it('defaults ticketPersonAfterPurchase to false', () => {
    expect(mapReservationData({}).ticketPersonAfterPurchase).toBe(false);
  });
});
