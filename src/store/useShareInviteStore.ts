import { create } from 'zustand';

interface ShareInviteState {
  token: string | null;
  setToken: (token: string) => void;
  clearToken: () => void;
}

// In memory only: no persist and no Reactotron, so the invite token never reaches MMKV or a debug tool.
export const useShareInviteStore = create<ShareInviteState>()((set) => ({
  token: null,
  setToken: (token) => set({ token }),
  clearToken: () => set({ token: null }),
}));
