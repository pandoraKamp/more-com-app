import axios from 'axios';
import Config from 'react-native-config';

import { useAuthStore } from '@store';
import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';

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

  try {
    const response = await axios.post(`${Config.BASE_URL_LOGIN}/api/Otp/Issue`, payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return response.data;
  } catch (error: any) {
    logEvent('otp_issue_failed', formatApiErrorParams(error));
    throw error;
  }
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
  try {
    const response = await axios.post(`${Config.BASE_URL_LOGIN}/api/Users/Password`, payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('change_password_failed', formatApiErrorParams(error));
    throw error;
  }
};
