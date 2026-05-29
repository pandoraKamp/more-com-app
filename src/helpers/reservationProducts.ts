import { ProductOption } from '../types/reservation';

export function getMaxAllowedQty(option: ProductOption | undefined): number {
  if (!option) return 0;
  return option.maximumOrder > 0 ? Math.min(option.maximumOrder, option.quantity) : option.quantity;
}

export function getMinQty(option: ProductOption | undefined): number {
  return option?.minimumOrder > 0 ? option.minimumOrder : 1;
}
