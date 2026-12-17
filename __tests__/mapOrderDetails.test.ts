import { mapOrderDetails } from '../src/mappings/getOrderDetails';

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
