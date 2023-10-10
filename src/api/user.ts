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
