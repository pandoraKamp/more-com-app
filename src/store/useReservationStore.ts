import { create } from 'zustand';
import { reactotronZustand } from '../config/ReactotronZustand';



type ReservationStore = {
  reservationId: string | null;
  // Actions
  setReservationId: (id: string) => void;
  resetReservationStore: () => void;
};

const initialState = {
  reservationId: null,
};

export const useReservationStore = create<ReservationStore>()(
  reactotronZustand(
    (set) => ({
      ...initialState,
      setReservationId: (id) => set({ reservationId: id }),
      resetReservationStore: () => set(initialState),
    }),
    'Reservation Store',
  ),
);
