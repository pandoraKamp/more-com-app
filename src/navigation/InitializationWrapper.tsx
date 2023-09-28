import { fetchAuthUser } from '@api';
import Intercom from '@intercom/intercom-react-native';
import { useAuthStore } from '@store';
import { getUserLocale } from '@utils/localizationUtils';
import { isAxiosError } from 'axios';
import { PropsWithChildren, useCallback, useEffect } from 'react';

export default function InitializationWrapper({ children }: PropsWithChildren) {
  const { setUser, setIsAuthenticated, user } = useAuthStore();

  // If we have the user's tokens we can log them in
  useEffect(() => {
    (async () => {
      const authUser = await fetchAuthUser();
      if (!isAxiosError(authUser) && authUser) {
        setUser(authUser);
        setIsAuthenticated(true);
      }
    })();
  }, [setIsAuthenticated, setUser]);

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
            email: user.preferred_username,
            userId: user.sub,
            name: user.name,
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
  }, [updateUserParameters, user]);

  return children;
}
