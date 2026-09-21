import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import { reactotronZustand } from '../config/ReactotronZustand';
import type {
  ReservationData,
  ReservationProduct,
  StoreProduct,
  ProductOption,
  ReservationTicket,
  CountryCode,
} from '../types/reservation';
import { PRODUCER_ID_KOK } from '../types/reservation';

const reservationStorage = new MMKV({ id: 'reservation-store' });

const mmkvStorage = createJSONStorage(() => ({
  getItem: (key: string) => reservationStorage.getString(key) ?? null,
  setItem: (key: string, value: string) => reservationStorage.set(key, value),
  removeItem: (key: string) => reservationStorage.delete(key),
}));

type ReservationStore = {
  reservationId: string | null;
  reservationData: ReservationData | null;
  products: StoreProduct[];
  tickets: ReservationTicket[];
  currency: string;
  donationAmount: number;
  shippingFee: number;
  ticketPersonData: Record<string, Record<string, string | boolean>>;
  countryCodes: CountryCode[];
  isExpired: boolean;
  isAgeVerified: boolean;
  isKokEvent: boolean;
  paymentUrl: string | null;
  acceptedTerms: Record<number, boolean>;
  acceptedToS: boolean;
  acceptedReceiveUpdates: boolean;
  shouldUpdateUserMobile: boolean;
  totalAmount: number;
  setTotalAmount: (total: number) => void;
  setPaymentUrl: (url: string) => void;
  setShouldUpdateUserMobile: (shouldUpdate: boolean) => void;
  setShippingFee: (fee: number) => void;
  setReservationId: (id: string) => void;
  setIsExpired: (expired: boolean) => void;
  setIsAgeVerified: (verified: boolean) => void;
  toggleTerm: (id: number) => void;
  toggleToS: () => void;
  toggleReceiveUpdates: () => void;
  setReservationData: (
    data: ReservationData,
    products: StoreProduct[],
    tickets: ReservationTicket[],
    ticketPersonData: Record<string, Record<string, string | boolean>>,
  ) => void;
  setCountryCodes: (codes: CountryCode[]) => void;
  setOptionQuantity: (productId: number, optionId: number, quantity: number) => void;
  setTicketOptionQuantity: (productId: number, optionId: number, ticketId: string, quantity: number) => void;
  setTicketPersonField: (ticketId: string, attributeId: string, value: string | boolean) => void;
  setDonationAmount: (amount: number) => void;
  reconcileProducts: (freshProducts: ReservationProduct[]) => void;
  refreshReservationData: (data: ReservationData, freshProducts: ReservationProduct[]) => void;
  resetReservationStore: () => void;
};

const initialState = {
  reservationId: null as string | null,
  reservationData: null as ReservationData | null,
  products: [] as StoreProduct[],
  tickets: [] as ReservationTicket[],
  currency: '',
  donationAmount: 0,
  shippingFee: 0,
  totalAmount: 0,
  ticketPersonData: {} as Record<string, Record<string, string | boolean>>,
  countryCodes: [] as CountryCode[],
  isExpired: false,
  isAgeVerified: false,
  isKokEvent: false,
  paymentUrl: null,
  acceptedTerms: {} as Record<number, boolean>,
  acceptedToS: false,
  acceptedReceiveUpdates: false,
  shouldUpdateUserMobile: true,
};

export const useReservationStore = create<ReservationStore>()(
  persist(
    reactotronZustand(
      (set) => ({
        ...initialState,
        setReservationId: (id) => set({ reservationId: id }),

        setIsExpired: (expired) => set({ isExpired: expired }),

        setShouldUpdateUserMobile: (shouldUpdate) => set({ shouldUpdateUserMobile: shouldUpdate }),

        setShippingFee: (fee) => set({ shippingFee: fee }),
        setPaymentUrl: (url) => set({ paymentUrl: url }),

        setIsAgeVerified: (verified) => set({ isAgeVerified: verified }),

        toggleTerm: (id) =>
          set((state) => ({
            acceptedTerms: { ...state.acceptedTerms, [id]: !state.acceptedTerms[id] },
          })),

        toggleToS: () => set((state) => ({ acceptedToS: !state.acceptedToS })),

        toggleReceiveUpdates: () => set((state) => ({ acceptedReceiveUpdates: !state.acceptedReceiveUpdates })),

        setReservationData: (data, products, tickets, ticketPersonData) =>
          set({
            reservationData: data,
            products,
            tickets,
            currency: data.currency,
            ticketPersonData,
            isKokEvent:
              data.producer?.id === PRODUCER_ID_KOK &&
              data.ticketPersonFormFields.some((f) => f.ticketPersonMap === 'Age'),
          }),

        setCountryCodes: (codes) => set({ countryCodes: codes }),

        setOptionQuantity: (productId, optionId, quantity) =>
          set((state) => ({
            products: state.products.map((p) => {
              if (p.id !== productId) return p;
              const exists = p.optionQuantities.some((q) => q.optionId === optionId);
              const updated = exists
                ? p.optionQuantities.map((q) => (q.optionId === optionId ? { ...q, quantity } : q))
                : [...p.optionQuantities, { optionId, quantity }];
              return { ...p, optionQuantities: updated };
            }),
          })),

        setTicketOptionQuantity: (productId, optionId, ticketId, quantity) =>
          set((state) => ({
            products: state.products.map((p) => {
              if (p.id !== productId) return p;

              // Apply the requested change
              const ticketQtys = p.ticketOptionQuantities[ticketId] ?? [];
              let newTicketQtys: { optionId: number; quantity: number }[];
              if (quantity === 0) {
                newTicketQtys = ticketQtys.filter((q) => q.optionId !== optionId);
              } else {
                const exists = ticketQtys.some((q) => q.optionId === optionId);
                newTicketQtys = exists
                  ? ticketQtys.map((q) => (q.optionId === optionId ? { ...q, quantity } : q))
                  : [...ticketQtys, { optionId, quantity }];
              }
              let newTicketOptionQuantities = { ...p.ticketOptionQuantities };
              if (newTicketQtys.length === 0) {
                delete newTicketOptionQuantities[ticketId];
              } else {
                newTicketOptionQuantities[ticketId] = newTicketQtys;
              }

              // After a deletion, fix any partial holds that are now below minimumOrder
              // because freed-up stock allows them to reach the minimum.
              if (quantity === 0) {
                const option = p.productOptions.find((o) => o.id === optionId);
                const minQty = (option?.minimumOrder ?? 0) > 0 ? option!.minimumOrder : 1;
                const ticketCeiling = (option?.maximumOrder ?? 0) > 0 ? option!.maximumOrder : Infinity;

                // Re-compute order-wide qty from the already-updated map
                const orderWideQty = Object.values(newTicketOptionQuantities).reduce(
                  (sum, qtys) => sum + (qtys.find((q) => q.optionId === optionId)?.quantity ?? 0),
                  0,
                );
                const headroom = (option?.quantity ?? 0) - orderWideQty;

                // Bump any ticket that holds a partial (0 < qty < minQty) up to the minimum
                newTicketOptionQuantities = Object.fromEntries(
                  Object.entries(newTicketOptionQuantities).map(([tid, qtys]) => {
                    const entry = qtys.find((q) => q.optionId === optionId);
                    if (!entry || entry.quantity === 0 || entry.quantity >= minQty) return [tid, qtys];
                    const bumped = Math.min(minQty, Math.min(entry.quantity + headroom, ticketCeiling));
                    if (bumped < minQty) return [tid, qtys]; // still not enough stock — leave as-is
                    return [
                      tid,
                      qtys.map((q) => (q.optionId === optionId ? { ...q, quantity: bumped } : q)),
                    ];
                  }),
                );
              }

              return { ...p, ticketOptionQuantities: newTicketOptionQuantities };
            }),
          })),

        setTicketPersonField: (ticketId, attributeId, value) =>
          set((state) => ({
            ticketPersonData: {
              ...state.ticketPersonData,
              [ticketId]: { ...state.ticketPersonData[ticketId], [attributeId]: value },
            },
          })),

        setDonationAmount: (amount) => set({ donationAmount: amount }),
        setTotalAmount: (total)=>set({totalAmount: total}),
        refreshReservationData: (data, freshProducts) =>
          set((state) => {
            const prevMap = new Map(state.products.map((p) => [p.id, p]));
            const orderedTicketIds = (data.tickets ?? state.tickets).map((t) => String(t.id));
            const validTicketIds = new Set(orderedTicketIds);

            const reconciled = freshProducts.map((fresh) => {
              const prev = prevMap.get(fresh.id);
              if (!prev) return { ...fresh, optionQuantities: [], ticketOptionQuantities: {} };
              const freshOptionMap = new Map(fresh.productOptions.map((o) => [o.id, o]));

              if (!fresh.isPerTicket) {
                const newOptionQuantities = [];
                for (const { optionId, quantity: qty } of prev.optionQuantities) {
                  if (qty === 0) continue;
                  const freshOption = freshOptionMap.get(optionId);
                  if (!freshOption) continue;
                  const maxQty = freshOption.maximumOrder > 0
                    ? Math.min(freshOption.maximumOrder, freshOption.quantity)
                    : freshOption.quantity;
                  if (maxQty === 0) continue;
                  newOptionQuantities.push({ optionId, quantity: Math.min(qty, maxQty) });
                }
                return { ...fresh, optionQuantities: newOptionQuantities, ticketOptionQuantities: {} };
              } else {
                const prevTicketQtys = prev.ticketOptionQuantities ?? {};
                const newTicketOptionQuantities: Record<string, { optionId: number; quantity: number }[]> = {};
                for (const option of fresh.productOptions) {
                  // Budget = raw stock only (maximumOrder is now per-ticket, not order-wide)
                  if (option.quantity === 0) continue;
                  const minQty = option.minimumOrder > 0 ? option.minimumOrder : 1;
                  const ticketMax = option.maximumOrder > 0 ? option.maximumOrder : Infinity;
                  let remaining = option.quantity;
                  for (const ticketId of orderedTicketIds) {
                    if (!validTicketIds.has(ticketId)) continue;
                    const ticketQtys = prevTicketQtys[ticketId] ?? [];
                    const prevQty = ticketQtys.find((q) => q.optionId === option.id)?.quantity ?? 0;
                    const take = Math.min(prevQty, remaining, ticketMax);
                    if (take < minQty) continue; // partial hold is illegal — skip, pass units to next ticket
                    if (!newTicketOptionQuantities[ticketId]) newTicketOptionQuantities[ticketId] = [];
                    newTicketOptionQuantities[ticketId].push({ optionId: option.id, quantity: take });
                    remaining -= take;
                  }
                }
                return { ...fresh, optionQuantities: [], ticketOptionQuantities: newTicketOptionQuantities };
              }
            });
            return { reservationData: data, products: reconciled };
          }),

        reconcileProducts: (freshProducts) =>
          set((state) => {
            const prevMap = new Map<number, StoreProduct>(state.products.map((p) => [p.id, p]));
            const validTicketIds = new Set(state.tickets.map((t) => String(t.id)));
            const orderedTicketIds = state.tickets.map((t) => String(t.id));

            const reconciled: StoreProduct[] = freshProducts.map((fresh) => {
              const prev = prevMap.get(fresh.id);
              if (!prev) return { ...fresh, optionQuantities: [], ticketOptionQuantities: {} };

              const freshOptionMap = new Map<number, ProductOption>(fresh.productOptions.map((o) => [o.id, o]));

              if (!fresh.isPerTicket) {
                const newOptionQuantities: { optionId: number; quantity: number }[] = [];
                for (const { optionId, quantity: qty } of prev.optionQuantities) {
                  if (qty === 0) continue;
                  const freshOption = freshOptionMap.get(optionId);
                  if (!freshOption) continue;
                  const maxQty = freshOption.maximumOrder > 0
                    ? Math.min(freshOption.maximumOrder, freshOption.quantity)
                    : freshOption.quantity;
                  if (maxQty === 0) continue;
                  newOptionQuantities.push({ optionId, quantity: Math.min(qty, maxQty) });
                }
                return { ...fresh, optionQuantities: newOptionQuantities, ticketOptionQuantities: {} };
              } else {
                const prevTicketQtys = prev.ticketOptionQuantities ?? {};
                const newTicketOptionQuantities: Record<string, { optionId: number; quantity: number }[]> = {};

                for (const option of fresh.productOptions) {
                  if (!freshOptionMap.has(option.id) || option.quantity === 0) continue;
                  // Budget = raw stock only (maximumOrder is now per-ticket, not order-wide)
                  const minQty = option.minimumOrder > 0 ? option.minimumOrder : 1;
                  const ticketMax = option.maximumOrder > 0 ? option.maximumOrder : Infinity;
                  let remaining = option.quantity;
                  for (const ticketId of orderedTicketIds) {
                    if (!validTicketIds.has(ticketId)) continue;
                    const ticketQtys = prevTicketQtys[ticketId] ?? [];
                    const prevQty = ticketQtys.find((q) => q.optionId === option.id)?.quantity ?? 0;
                    const take = Math.min(prevQty, remaining, ticketMax);
                    if (take < minQty) continue; // partial hold is illegal — skip, pass units to next ticket
                    if (!newTicketOptionQuantities[ticketId]) newTicketOptionQuantities[ticketId] = [];
                    newTicketOptionQuantities[ticketId].push({ optionId: option.id, quantity: take });
                    remaining -= take;
                  }
                }

                return { ...fresh, optionQuantities: [], ticketOptionQuantities: newTicketOptionQuantities };
              }
            });

            return { products: reconciled };
          }),

        resetReservationStore: () => set((state) => ({ ...initialState, countryCodes: state.countryCodes })),
      }),
      'Reservation Store',
    ),
    {
      name: 'reservation-store',
      storage: mmkvStorage,
      partialize: (state) => ({ countryCodes: state.countryCodes }),
    },
  ),
);
