import { useMemo } from 'react';

import { useSectionPickerStore } from '@store';
import type { SharedCart } from './useSectionPickerState';

/**
 * The cart shared by a floorplan venue's screens (SectionPickerScreen and every
 * TwoLevelSeatScreen), read from useSectionPickerStore. `sharedCart` is what
 * SectionPicker takes; undefined when `enabled` is false (venues without a floorplan
 * keep their cart on the screen).
 */
export function useSharedCart(enabled: boolean) {
  const cartSeatIds = useSectionPickerStore((s) => s.cartSeatIds);
  const setCartSeatIds = useSectionPickerStore((s) => s.setCartSeatIds);
  const cartEntries = useSectionPickerStore((s) => s.cartEntries);
  const cartDiscountOverrides = useSectionPickerStore((s) => s.cartDiscountOverrides);
  const setCartDiscountOverride = useSectionPickerStore((s) => s.setCartDiscountOverride);
  const registerCartEntries = useSectionPickerStore((s) => s.registerCartEntries);
  const clearCart = useSectionPickerStore((s) => s.clearCart);

  const sharedCart = useMemo<SharedCart | undefined>(
    () =>
      enabled
        ? { entries: cartEntries, discountOverrides: cartDiscountOverrides, onDiscountChange: setCartDiscountOverride }
        : undefined,
    [enabled, cartEntries, cartDiscountOverrides, setCartDiscountOverride],
  );

  return {
    sharedCart,
    cartSeatIds,
    setCartSeatIds,
    cartEntries,
    cartDiscountOverrides,
    registerCartEntries,
    clearCart,
  };
}
