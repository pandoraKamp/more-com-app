import { useAuthStore } from '@store';
import { User } from '@types';
import axios from 'axios';

export const fetchUser = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }

  const response = await axios.get<User>('https://login.more.com/api/Users', {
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

  const payload = {
    update_FirstName: true,
    FirstName: user.firstName ?? '',
    update_LastName: true,
    LastName: user.lastName ?? '',
    update_Phonenumber: true,
    Phonenumber: user.phonenumber ?? '',
    update_BirthDate: true,
    BirthDate: user.birthDate ?? '',
    update_Locale: true,
    Locale: user.country ?? '',
  };

  try {
    const response = await axios.put<User>('https://login.more.com/api/Users', payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return response.data;  
  } catch (error) {
    throw new Error('Failed to update user');
  }
};
