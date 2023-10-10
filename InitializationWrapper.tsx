import { fetchUser } from '@api';
import Intercom from '@intercom/intercom-react-native';
import { useAuthStore } from '@store';
import { useQuery } from '@tanstack/react-query';
import { User } from '@types';
import { getUserLocale } from '@utils/localizationUtils';
import { PropsWithChildren, useCallback, useEffect } from 'react';

export default function InitializationWrapper({ children }: PropsWithChildren) {
  const { data } = useQuery<User | undefined, Error>(['user'], fetchUser);
  const { refresh } = useAuthStore();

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
      if (data) {
        try {
          await Intercom.loginUserWithUserAttributes({
            email: data.email,
            userId: data.id,
            name: data.firstName,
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
  }, [data, updateUserParameters]);

  return children;
}
