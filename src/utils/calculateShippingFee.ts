import { EUROPEAN_COUNTRY_CODES } from './shippingCountries';
import type { ShippingLocation, StoreProduct } from '../types/reservation';

function getShippingLocation(countryCode: string): ShippingLocation {
  if (countryCode === 'GR') return 1;
  if (EUROPEAN_COUNTRY_CODES.has(countryCode)) return 2;
  return 3;
}

export function calculateShippingFee(productsInCart: StoreProduct[], countryCode: string): number {
  if (!countryCode) return 0;

  const location = getShippingLocation(countryCode);

  const feeData = productsInCart
    .filter((p) => p.canBeShipped && p.shippingInfo)
    .map((p) => {
      const info = p.shippingInfo!.find((si) => si.location === location);
      const qty = p.optionQuantities.reduce((sum, q) => sum + q.quantity, 0);
      return info && qty > 0
        ? { qty, priceSingleUnit: info.priceSingleUnit, priceAdditionalUnit: info.priceAdditionalUnit }
        : null;
    })
    .filter(Boolean) as { qty: number; priceSingleUnit: number; priceAdditionalUnit: number }[];

  return feeData.reduce(
    (total, p) => total + p.priceSingleUnit + (p.qty - 1) * p.priceAdditionalUnit,
    0,
  );
}
