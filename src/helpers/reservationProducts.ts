import type { StoreProduct, ProductOption } from '../types/reservation';

// ─── Option-level primitives ──────────────────────────────────────────────────

/** Per-order ceiling: min(maximumOrder, stock). Keep this for per-order products only. */
export function getMaxAllowedQty(option: ProductOption | undefined): number {
  if (!option) return 0;
  return option.maximumOrder > 0 ? Math.min(option.maximumOrder, option.quantity) : option.quantity;
}

/** minimumOrder if > 0, else 1. */
export function getMinQty(option: ProductOption | undefined): number {
  return (option?.minimumOrder ?? 0) > 0 ? option!.minimumOrder : 1;
}

/** Per-ticket per-option ceiling. Unbounded when maximumOrder == 0. */
export function getTicketCeiling(option: ProductOption): number {
  return option.maximumOrder > 0 ? option.maximumOrder : Infinity;
}

// ─── Cart quantity readers ────────────────────────────────────────────────────

/** Total units of an option across ALL tickets (or order-wide for per-order products). */
export function getOrderWideOptionQty(product: StoreProduct, optionId: number): number {
  if (!product.isPerTicket) {
    return product.optionQuantities.find((q) => q.optionId === optionId)?.quantity ?? 0;
  }
  return Object.values(product.ticketOptionQuantities).reduce(
    (sum, qtys) => sum + (qtys.find((q) => q.optionId === optionId)?.quantity ?? 0),
    0,
  );
}

/** Stock remaining after the cart (shared pool for both product kinds). */
export function getStockHeadroom(product: StoreProduct, option: ProductOption): number {
  return option.quantity - getOrderWideOptionQty(product, option.id);
}

/** Units in cart for a given scope (ticket or order). */
export function getScopedQty(product: StoreProduct, optionId: number, ticketId?: string): number {
  if (ticketId) {
    return product.ticketOptionQuantities[ticketId]?.find((q) => q.optionId === optionId)?.quantity ?? 0;
  }
  return product.optionQuantities.find((q) => q.optionId === optionId)?.quantity ?? 0;
}

/** Total units across ALL options for one ticket. */
export function getTicketProductQty(product: StoreProduct, ticketId: string): number {
  return (product.ticketOptionQuantities[ticketId] ?? []).reduce((sum, q) => sum + q.quantity, 0);
}

// ─── Spinner bounds ───────────────────────────────────────────────────────────

/**
 * Spinner floor for a given scope.
 * Per-ticket: flat getMinQty (Rule 4 — no partial-hold state allowed).
 * Per-order: "last scope holds all units" quirk unchanged.
 */
export function getScopedMinQty(
  product: StoreProduct,
  option: ProductOption | undefined,
  ticketId?: string,
): number {
  if (!option) return 1;
  const min = getMinQty(option);
  if (product.isPerTicket) return min;
  if (!ticketId) return min;
  const scopedQty = getScopedQty(product, option.id, ticketId);
  const orderWideQty = getOrderWideOptionQty(product, option.id);
  return scopedQty === orderWideQty ? min : 1;
}

/**
 * How many units this ticket is allowed to add, accounting for stock reservation
 * for other tickets that still need to reach the product minimum (Rule 5 / D2).
 * Returns Infinity when the product has no compulsory minimum.
 */
export function getTicketAddAllowance(
  product: StoreProduct,
  ticketId: string,
  orderedTicketIds: string[],
): number {
  const required = product.minimumQuantity ?? 0;
  if (required <= 0) return Infinity;

  const pool = product.productOptions.reduce((sum, o) => sum + getStockHeadroom(product, o), 0);
  const ownNeed = Math.max(0, required - getTicketProductQty(product, ticketId));
  let left = Math.max(0, pool - ownNeed);

  // Reserve for other tickets, smallest need first (maximises tickets served)
  const otherNeeds = orderedTicketIds
    .filter((id) => id !== ticketId)
    .map((id) => Math.max(0, required - getTicketProductQty(product, id)))
    .filter((n) => n > 0)
    .sort((a, b) => a - b);

  let reserved = 0;
  for (const need of otherNeeds) {
    if (need > left) break; // sorted → everything after is also too large
    reserved += need;
    left -= need;
  }

  return ownNeed + Math.max(0, left - reserved);
}

/**
 * Spinner ceiling for a given scope.
 * UI call sites pass all four args; the excusal logic (canAddMoreOfOption) passes three.
 */
export function getScopedMaxQty(
  product: StoreProduct,
  option: ProductOption,
  ticketId?: string,
  orderedTicketIds?: string[],
): number {
  if (!product.isPerTicket) {
    const orderWideQty = getOrderWideOptionQty(product, option.id);
    return getMaxAllowedQty(option) - orderWideQty + getScopedQty(product, option.id, ticketId);
  }

  const scopedQty = getScopedQty(product, option.id, ticketId);
  const stockCeiling = Math.min(scopedQty + getStockHeadroom(product, option), getTicketCeiling(option));

  if (!ticketId || !orderedTicketIds) return stockCeiling;

  const allowance = getTicketAddAllowance(product, ticketId, orderedTicketIds);
  return Math.min(stockCeiling, scopedQty + allowance);
}

// ─── Availability helpers ─────────────────────────────────────────────────────

/**
 * "Can one more unit land legally on this ticket for this option?"
 * Uses 3-arg form (no orderedTicketIds) — avoids self-referential stock reservation.
 */
export function canAddMoreOfOption(product: StoreProduct, option: ProductOption, ticketId: string): boolean {
  const scopedMax = getScopedMaxQty(product, option, ticketId); // 3-arg
  return scopedMax >= Math.max(getMinQty(option), getScopedQty(product, option.id, ticketId) + 1);
}

// ─── Rule 5 / D2 helpers ──────────────────────────────────────────────────────

/**
 * Cheapest legal spend that satisfies one ticket (min over options with stock of
 * max(minimumQuantity, option.minimumOrder)).
 */
export function getTicketSatisfactionCost(product: StoreProduct): number {
  const required = product.minimumQuantity ?? 0;
  if (required <= 0) return 0;
  const costs = product.productOptions
    .filter((o) => o.quantity > 0)
    .map((o) => Math.max(required, getMinQty(o)));
  if (costs.length === 0) return required;
  return Math.min(...costs);
}

/**
 * How many tickets the raw stock can serve (uses option.quantity, NOT headroom —
 * this is a fixed property of the order; the cart cannot change it).
 */
export function getMaxSatisfiableTickets(product: StoreProduct, ticketCount: number): number {
  const required = product.minimumQuantity ?? 0;
  if (required <= 0) return ticketCount;
  const totalStock = product.productOptions.reduce((sum, o) => sum + o.quantity, 0);
  const cost = getTicketSatisfactionCost(product);
  if (cost <= 0) return ticketCount;
  return Math.min(ticketCount, Math.floor(totalStock / cost));
}

// ─── Submit-time guard ────────────────────────────────────────────────────────

export type MinimumViolation = {
  product: StoreProduct;
  violatingTicketIds: string[];
  isProductMinimum: boolean; // true = Rule 5, false = Rule 2 (option minimum)
};

/**
 * Returns all minimum-quantity violations across all per-ticket products.
 * Rule 5 is checked first; when it fires for a product, Rule 2 is skipped for that product.
 * An empty array means the cart is valid and may proceed to finalize.
 */
export function getMinimumViolations(
  products: StoreProduct[],
  orderedTicketIds: string[],
): MinimumViolation[] {
  const violations: MinimumViolation[] = [];
  const ticketCount = orderedTicketIds.length;

  for (const product of products) {
    if (!product.isPerTicket) continue;

    const required = product.minimumQuantity ?? 0;

    // Rule 5: compulsory product-level minimum
    if (required > 0) {
      const maxSatisfiable = getMaxSatisfiableTickets(product, ticketCount);
      const satisfiedCount = orderedTicketIds.filter(
        (tid) => getTicketProductQty(product, tid) >= required,
      ).length;

      if (satisfiedCount < maxSatisfiable) {
        const violatingTicketIds = orderedTicketIds.filter((tid) => {
          const qty = getTicketProductQty(product, tid);
          return qty > 0 && qty < required;
        });
        violations.push({ product, violatingTicketIds, isProductMinimum: true });
        continue; // don't double-report with Rule 2
      }
    }

    // Rule 2: conditional option minimum, checked per option
    for (const option of product.productOptions) {
      const minQty = getMinQty(option);
      if (minQty <= 1) continue;

      const violatingTicketIds: string[] = [];
      for (const ticketId of orderedTicketIds) {
        const scopedQty = getScopedQty(product, option.id, ticketId);
        if (scopedQty === 0 || scopedQty >= minQty) continue;
        if (!canAddMoreOfOption(product, option, ticketId)) continue; // excused by scarcity
        violatingTicketIds.push(ticketId);
      }

      if (violatingTicketIds.length > 0) {
        violations.push({ product, violatingTicketIds, isProductMinimum: false });
      }
    }
  }

  return violations;
}
