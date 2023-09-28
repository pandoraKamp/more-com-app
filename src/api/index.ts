import { useAuthStore } from '@store';
import { AuthUser } from '@types';
import axios, { AxiosError } from 'axios';

export const fetchAuthUser = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }

  try {
    const user = await axios.get<AuthUser>('https://preview-login.more.com/connect/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return user.data;
  } catch (error) {
    return error as AxiosError;
  }
};
