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

export const updateUser = async (user?: Partial<User>, imageUri?: string) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }

  const payload = 
     {
        update_FirstName: user?.firstName !== undefined,
        FirstName: user?.firstName ?? '',
        update_LastName: user?.lastName !== undefined,
        LastName: user?.lastName ?? '',
        update_Phonenumber: user?.phonenumber !== undefined,
        Phonenumber: user?.phonenumber ?? '',
        update_BirthDate: user?.birthDate !== undefined,
        BirthDate: user?.birthDate ?? '',
        update_Locale: user?.country !== undefined,
        Locale: user?.country ?? '',
        profilePhoto: user?.profilePhoto ?? null,
        update_profilePhoto: user?.profilePhoto !== undefined
      };

  try {
    const response = await axios.put<User>('https://login.more.com/api/Users', payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data;
  } catch (error) {
    throw new Error('Failed to update user');
  }
};
