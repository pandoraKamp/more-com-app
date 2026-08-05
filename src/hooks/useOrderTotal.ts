import { useEffect, useMemo } from 'react';

import { useReservationStore } from '@store';

export const useOrderTotal = (ticketsTotal: number, shippingFee?: number) => {
  const products = useReservationStore((state) => state.products);
  const donationAmount = useReservationStore((state) => state.donationAmount);
  const setTotalAmount = useReservationStore((state) => state.setTotalAmount);

  const total = useMemo(() => {
    const productsTotal = products.reduce((sum, product) => {
      return (
        sum +
        product.optionQuantities.reduce((productSum, { optionId, quantity }) => {
          if (quantity <= 0) return productSum;
          const option = product.productOptions.find((o) => o.id === optionId);
          const price = option?.discountedPrice ?? option?.price ?? 0;
          return productSum + price * quantity;
        }, 0)
      );
    }, 0);
    return ticketsTotal + productsTotal + donationAmount + (shippingFee ?? 0);
  }, [ticketsTotal, products, donationAmount, shippingFee]);

  useEffect(() => {
    setTotalAmount(total);
  }, [total]);

  return total;
};
