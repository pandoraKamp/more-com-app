/**
 * Shared sorting logic for orders by event date
 * Used in both mapping (getOrderHistory) and UI (OrderHistory)
 */

/**
 * Sort order IDs by event date
 * @param orderIds - Array of order IDs to sort
 * @param ordersById - Object mapping order IDs to order objects (must have eventDate property)
 * @param isPast - Whether these are past orders (true = latest first, false = earliest first)
 * @returns Sorted array of order IDs
 */
export const sortOrdersByEventDate = (
  orderIds: string[],
  ordersById: Record<string, any>,
  isPast: boolean,
): string[] => {
  return orderIds.sort((a, b) => {
    const orderA = ordersById[a];
    const orderB = ordersById[b];

    if (!orderA?.eventDate || !orderB?.eventDate) {
      return 0;
    }

    const dateA = new Date(orderA.eventDate).getTime();
    const dateB = new Date(orderB.eventDate).getTime();

    // For past orders: latest first (dateB - dateA)
    // For active orders: earliest first (dateA - dateB)
    return isPast ? dateB - dateA : dateA - dateB;
  });
};
