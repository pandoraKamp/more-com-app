import { useAuthStore } from '@store';
import { User } from '@types';
import axios from 'axios';

export const fetchUser = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }

  const response = await axios.get<User>('https://preview-login.more.com/api/Users', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

export const updateUser = async (user: Partial<User>) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }

  const response = await axios.patch<User>('https://preview-login.more.com/api/Users', user, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
};
