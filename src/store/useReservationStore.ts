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
            const reconciled = freshProducts.map((fresh) => {
              const prev = prevMap.get(fresh.id);
              if (!prev) return { ...fresh, optionQuantities: [] };
              const freshOptionMap = new Map(fresh.productOptions.map((o) => [o.id, o]));
              const newOptionQuantities = [];
              for (const { optionId, quantity: qty } of prev.optionQuantities) {
                if (qty === 0) continue;
                const freshOption = freshOptionMap.get(optionId);
                if (!freshOption) continue;
                const maxQty =
                  freshOption.maximumOrder > 0
                    ? Math.min(freshOption.maximumOrder, freshOption.quantity)
                    : freshOption.quantity;
                if (maxQty === 0) continue;
                newOptionQuantities.push({ optionId, quantity: Math.min(qty, maxQty) });
              }
              return { ...fresh, optionQuantities: newOptionQuantities };
            });
            return { reservationData: data, products: reconciled };
          }),

        reconcileProducts: (freshProducts) =>
          set((state) => {
            const prevMap = new Map<number, StoreProduct>(state.products.map((p) => [p.id, p]));

            const reconciled: StoreProduct[] = freshProducts.map((fresh) => {
              const prev = prevMap.get(fresh.id);
              if (!prev) return { ...fresh, optionQuantities: [] };

              const freshOptionMap = new Map<number, ProductOption>(fresh.productOptions.map((o) => [o.id, o]));
              const newOptionQuantities: { optionId: number; quantity: number }[] = [];

              for (const { optionId, quantity: qty } of prev.optionQuantities) {
                if (qty === 0) continue;
                const freshOption = freshOptionMap.get(optionId);
                if (!freshOption) continue;
                const maxQty =
                  freshOption.maximumOrder > 0
                    ? Math.min(freshOption.maximumOrder, freshOption.quantity)
                    : freshOption.quantity;
                if (maxQty === 0) continue;
                newOptionQuantities.push({ optionId, quantity: Math.min(qty, maxQty) });
              }

              return { ...fresh, optionQuantities: newOptionQuantities };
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
