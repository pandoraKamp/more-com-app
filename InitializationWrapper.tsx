import { PropsWithChildren, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import Intercom from '@intercom/intercom-react-native';
import { useAuthStore, useUserStore } from '@store';

import { getUserLocale } from '@utils/localizationUtils';
import { fetchUser } from '@api';

import { mapUserData } from './src/mappings/getUser';

export default function InitializationWrapper({ children }: PropsWithChildren) {
  const { setUser } = useUserStore();
  const { refresh } = useAuthStore();

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    staleTime: 1000 * 60 * 5,
    onSuccess: (data) => {
      setUser(mapUserData(data));
    },
  });

  // If we have the user's tokens we can log them in
  useEffect(() => {
    (async () => {
      await refresh();
    })();
  }, [refresh]);

  const updateUserParameters = useCallback(async () => {
    const userLocale = getUserLocale();
    try {
      await Intercom.updateUser({
        languageOverride: userLocale.languageCode,
        customAttributes: {
          language_override: userLocale.languageCode,
          selected_country: userLocale.countryCode,
        },
      });
    } catch (error) {
      throw error;
    }
  }, []);

  // If we have an active user on launch set Intercom user
  useEffect(() => {
    (async () => {
      if (user) {
        try {
          await Intercom.loginUserWithUserAttributes({
            email: user.email,
            userId: user.id,
            name: user.firstName,
          });

          await updateUserParameters();
        } catch (error) {
          console.log(error);
        }
      } else {
        try {
          await Intercom.loginUnidentifiedUser();

          await updateUserParameters();
        } catch (error) {
          console.log(error);
        }
      }
    })();
  }, [user, updateUserParameters]);

  return children;
}
