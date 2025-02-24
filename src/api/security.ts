import { useAuthStore } from '@store';
import axios from 'axios';

export const otpIssue = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }

  const payload = {
    country: 'gr',
    culture: 'el',
    siteApp: 'more',
    type: 5,
  };

  const response = await axios.post('https://login.more.com/api/Otp/Issue', payload, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  return response.data;
};

export const renewPassword = async ({ newPassword, otp }: { newPassword: string; otp: string }) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }
  const payload = {
    NewPassword: newPassword,
    Otp: otp,
  };
  const response = await axios.post('https://login.more.com/api/Users/Password', payload, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  return response.data;
};
