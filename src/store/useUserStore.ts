import { create } from 'zustand';

import { User, StatusType } from '@types';

type UserStore = {
  user?: User;
  fetchUserStatus: typeof StatusType;
  updateUserStatus: typeof StatusType;
  setUser: (user: User | undefined) => void;
  setFetchUserStatus: (status: typeof StatusType) => void;
  setUpdateUserStatus: (status: typeof StatusType) => void;
};

export const useUserStore = create<UserStore>((set) => ({
  user: undefined,
  fetchUserStatus: StatusType.IDLE,
  updateUserStatus: StatusType.IDLE,

  setUser: (user) => set({ user }),
  setFetchUserStatus: (status) => set({ fetchUserStatus: status }),
  setUpdateUserStatus: (status) => set({ updateUserStatus: status }),
}));
