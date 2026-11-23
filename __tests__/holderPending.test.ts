import { hasHolderPending, isHolderPending } from '../src/screens/OrderDetails/helpers/holderPending';
import type { OrderTicket } from '../src/types/orderDetails';

const ticket = (holderDetailsMissing: boolean): OrderTicket => ({ holderDetailsMissing } as OrderTicket);

describe('holderPending', () => {
  it('isHolderPending is true only for holderDetailsMissing === true', () => {
    expect(isHolderPending({ holderDetailsMissing: true })).toBe(true);
    expect(isHolderPending({ holderDetailsMissing: false })).toBe(false);
    expect(isHolderPending({ holderDetailsMissing: 1 as unknown as boolean })).toBe(false);
    expect(isHolderPending({ holderDetailsMissing: 'true' as unknown as boolean })).toBe(false);
  });

  it('isHolderPending is false for a missing ticket or flag', () => {
    expect(isHolderPending(undefined)).toBe(false);
    expect(isHolderPending(null)).toBe(false);
    expect(isHolderPending({} as OrderTicket)).toBe(false);
  });

  it('hasHolderPending is true when any ticket is pending', () => {
    expect(hasHolderPending([ticket(false), ticket(true)])).toBe(true);
    expect(hasHolderPending([ticket(false), ticket(false)])).toBe(false);
    expect(hasHolderPending([])).toBe(false);
    expect(hasHolderPending(null)).toBe(false);
    expect(hasHolderPending(undefined)).toBe(false);
  });
});
