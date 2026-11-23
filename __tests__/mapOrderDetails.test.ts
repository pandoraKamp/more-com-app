import { mapOrderDetails, mapOrderTickets } from '../src/mappings/getOrderDetails';

const IMAGE_URL = 'https://www.more.com/a.jpg';

describe('mapOrderDetails imageUrl', () => {
  it('maps imageUrl from the camelCase field', () => {
    expect(mapOrderDetails({ imageUrl: IMAGE_URL }).imageUrl).toBe(IMAGE_URL);
  });

  it('maps imageUrl from the PascalCase field', () => {
    expect(mapOrderDetails({ ImageUrl: IMAGE_URL }).imageUrl).toBe(IMAGE_URL);
  });

  it('defaults imageUrl to an empty string', () => {
    expect(mapOrderDetails({}).imageUrl).toBe('');
  });
});

describe('mapOrderTickets holderDetailsMissing', () => {
  it('maps holderDetailsMissing from the camelCase field', () => {
    expect(mapOrderTickets([{ holderDetailsMissing: true }])[0].holderDetailsMissing).toBe(true);
  });

  it('maps holderDetailsMissing from the PascalCase field', () => {
    expect(mapOrderTickets([{ HolderDetailsMissing: true }])[0].holderDetailsMissing).toBe(true);
  });

  it('defaults holderDetailsMissing to false', () => {
    expect(mapOrderTickets([{}])[0].holderDetailsMissing).toBe(false);
  });
});
