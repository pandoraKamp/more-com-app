import type { ProductOption, StoreProduct } from '../../types/reservation';
import { getStockHeadroom } from '../../helpers/reservationProducts';
import { Theme } from '@theme';

export const effectivePrice = (o: ProductOption): number =>
  o.discountedPrice != null ? o.discountedPrice : o.price;

export type PriceDisplay =
  | { kind: 'from'; lowest: number }
  | { kind: 'discount'; original: number; discounted: number }
  | { kind: 'plain'; price: number };

export const getPriceDisplay = (options: ProductOption[]): PriceDisplay => {
  if (options.length === 0) return { kind: 'plain', price: 0 };

  if (options.length === 1) {
    const o = options[0];
    const hasDiscount = o.discountedPrice != null && o.discountedPrice !== o.price;
    if (hasDiscount) {
      return { kind: 'discount', original: o.price, discounted: o.discountedPrice! };
    }
    return { kind: 'plain', price: o.price };
  }

  const prices = options.map(effectivePrice);
  const lowest = Math.min(...prices);
  const allSame = prices.every((p) => p === prices[0]);
  return allSame ? { kind: 'plain', price: lowest } : { kind: 'from', lowest };
};

// ─── Quantity helpers ─────────────────────────────────────────────────────────

export const getMaxQty = (o: ProductOption): number =>
  o.maximumOrder > 0 ? Math.min(o.maximumOrder, o.quantity) : o.quantity;

// ─── Tag helpers ──────────────────────────────────────────────────────────────

export type TagKind = 'offer' | 'few' | 'soldOut' | 'ageRestricted';

export const getTagKinds = (product: StoreProduct): TagKind[] => {
  const { productOptions, isAgeRestricted } = product;
  const totalStock = productOptions.reduce((sum, o) => sum + getStockHeadroom(product, o), 0);
  const tags: TagKind[] = [];

  if (totalStock <= 0) {
    tags.push('soldOut');
  } else if (totalStock <= 5) {
    tags.push('few');
  }

  const hasOffer = productOptions.some(
    (option) => option.discountedPrice != null && option.discountedPrice < option.price,
  );
  if (hasOffer) tags.push('offer');

  if (isAgeRestricted) tags.push('ageRestricted');

  return tags;
};

export const TAG_CONFIG: Record<TagKind, { bg: string; color: string; label: string }> = {
  offer: { bg: Theme.colors.greenBlue[300], color: Theme.colors.darkBlue[900], label: 'Offer' },
  few: { bg: Theme.colors.orange[100], color: Theme.colors.darkBlue[900], label: 'Few left' },
  soldOut: { bg: Theme.colors.grey[700], color: Theme.colors.white, label: 'Sold out' },
  ageRestricted: { bg: Theme.colors.yellow[100], color: Theme.colors.darkBlue[900], label: '18+' },
};
