import { useAuthStore } from '@store';
import { City, User } from '@types';
import Config from 'react-native-config';

import { logEvent, formatApiErrorParams } from '../helpers/analyticsHelper';
import httpClient from './httpClient';

export const fetchUser = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }
  try {
    const response = await httpClient.get<User>(`${Config.BASE_URL_LOGIN}/api/Users`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return response.data;
  } catch (error: any) {
    logEvent('get_user_failed', formatApiErrorParams(error));
    console.error('[User API] Error fetching user:', error.response?.data || error.message);
    throw error;
  }
};

export const updateUser = async (user?: Partial<User>, imageUri?: string) => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }

  const payload = {
    update_FirstName: user?.firstName !== undefined,
    FirstName: user?.firstName ?? '',
    update_LastName: user?.lastName !== undefined,
    LastName: user?.lastName ?? '',
    update_Phonenumber: user?.phonenumber !== undefined,
    Phonenumber: user?.phonenumber ?? '',
    update_Email: user?.update_email === true,
    Email: user?.email ?? '',
    update_BirthDate: user?.birthDate !== undefined,
    BirthDate: user?.birthDate ?? '',
    update_Locale: user?.locale !== undefined,
    Locale: user?.locale ?? '',
    update_City: !!user?.city,
    ...(user?.city ? { City: user.city } : {}),
    profilePhoto: user?.profilePhoto ?? undefined,
    update_profilePhoto: user?.update_profilePhoto,
  };

  try {
    const response = await httpClient.put<User>(`${Config.BASE_URL_LOGIN}/api/Users`, payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    return response.data;
  } catch (error: any) {
    logEvent('update_user_failed', formatApiErrorParams(error, payload));
    console.error('[User API] Error updating user:', error.response?.data || error.message);
    throw new Error('Failed to update user');
  }
};

export const fetchCities = async (countryCode: string, lang: string = 'en'): Promise<City[]> => {
  try {
    const response = await httpClient.get<any[]>(
      `${Config.BASE_URL_HOME_API}/site/data/common/cities.ashx?countryCode=${countryCode}&lang=${lang}`,
    );
    return (response.data ?? []).map((item: any) => ({
      code: item.GeolocationId ?? item.geolocationId ?? '',
      name: item.name ?? item.Name ?? '',
    }));
  } catch (error: any) {
    console.error('[Cities API] Error fetching cities:', error);
    return [];
  }
};

export const deleteUser = async () => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;

  if (!accessToken) {
    return undefined;
  }
  try {
    const response = await httpClient.delete<User>(`${Config.BASE_URL_LOGIN}/api/Users`, undefined, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error: any) {
    logEvent('delete_user_failed', formatApiErrorParams(error));
    console.error('[User API] Error deleting user:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * The signed-in user as the Olympiacos site application sees it: login.more.com api/Users with
 * ?applicationId adds the Olympiacos consent flags (web: IdentityUser.GetCurrent on the Olympiacos
 * site). Null when no Olympiacos application id is configured or the user isn't signed in.
 */
export type OlympiacosUser = {
  locale?: string | null;
  city?: number | string | null;
  /** Null when no consent record exists (counts as not accepted) */
  olympiacosConsentTermsAndPrivacy?: boolean | null;
  olympiacosConsentEntryTerms?: boolean | null;
};

export const fetchOlympiacosUser = async (): Promise<OlympiacosUser | null> => {
  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const applicationId = Config.OLYMPIACOS_APPLICATION_ID;
  if (!accessToken || !applicationId) return null;

  const response = await httpClient.get<Record<string, unknown>>(`${Config.BASE_URL_LOGIN}/api/Users`, {
    params: { applicationId },
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  // Read case-insensitively like the website does (PropertyNameCaseInsensitive): a casing mismatch
  // would otherwise read as "terms not accepted" and send everyone to the terms page
  const field = <T>(name: string) =>
    Object.entries(response.data ?? {}).find(([key]) => key.toLowerCase() === name.toLowerCase())?.[1] as T | undefined;
  return {
    locale: field<string | null>('locale'),
    city: field<number | string | null>('city'),
    olympiacosConsentTermsAndPrivacy: field<boolean | null>('olympiacosConsentTermsAndPrivacy'),
    olympiacosConsentEntryTerms: field<boolean | null>('olympiacosConsentEntryTerms'),
  };
};
