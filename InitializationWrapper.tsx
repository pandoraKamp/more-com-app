import { PropsWithChildren, useCallback, useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Intercom from '@intercom/intercom-react-native';
import { useAuthStore, useEventStore, useUserStore } from '@store';

import { getUserLocale } from '@utils/localizationUtils';
import { fetchUser } from '@api';
import { mapUserData } from './src/mappings/getUser';
import { mapCategoriesData, mapEventGroups, mapSubCategoriesData, mapVenueData } from './src/mappings/getEvents';
import { fetchEventGroups, fetchVenues } from './src/api/home';

import SplashScreen from '@screens/SplashScreen';

import { EventGroupResponse } from './src/types/events';

export default function InitializationWrapper({ children }: PropsWithChildren) {
  const { setUser, selectedLanguage } = useUserStore();
  const { refresh } = useAuthStore();
  const [isSplashDone, setIsSplashDone] = useState(false);
  const { venues, categories, setEventGroupData, setVenueData } = useEventStore();
  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: fetchUser,
    retry: 2,
    staleTime: 1000 * 60 * 5,
    onSuccess: (data) => {
      setUser(mapUserData(data));
    },
  });
  const { mutate: getEventGroups } = useMutation({
    mutationFn: fetchEventGroups,
    onSuccess: (result: EventGroupResponse) => {
      const mappedEvents = mapEventGroups(result);
      const mappedCategories = mapCategoriesData(result.categories, result.categoryRelations);
      const mappedSubCategories = mapSubCategoriesData(result.categoryRelations);
      setEventGroupData({
        events: mappedEvents,
        categories: mappedCategories,
        subCategories: mappedSubCategories,
        tags: result.tags,
      });
    },
    onError: (err) => {
      console.log({ err });
    },
  });
  const { mutate: getVenues } = useMutation({
    mutationFn: fetchVenues,
    onSuccess: (result) => {
      const { venueAreas, venueCities, venues } = mapVenueData(result);
      setVenueData({
        venues,
        venueCities,
        venueAreas,
      });
      console.log('venues success');
    },
    onError: (err) => {
      console.log({ err });
    },
  });

  useEffect(() => {
    if (venues.ids.length === 0) getVenues();
  }, [venues, selectedLanguage]);

  useEffect(() => {
    if (categories.ids.length === 0) getEventGroups();
  }, [categories, selectedLanguage]);

  // If we have the user's tokens we can log them in
  useEffect(() => {
    (async () => {
      await refresh();
    })();
  }, [refresh]);

  const updateUserParameters = useCallback(async () => {
    const userLocale = getUserLocale(selectedLanguage);
    try {
      await Intercom.updateUser({
        languageOverride: userLocale,
        customAttributes: {
          language_override: userLocale,
          selected_country: userLocale,
        },
      });
    } catch (error) {
      throw error;
    }
  }, [selectedLanguage]);

  // If we have an active user on launch set Intercom user
  useEffect(() => {
    (async () => {
      if (user) {
        try {
          await Intercom.logout();
          await Intercom.loginUserWithUserAttributes({
            email: user.email,
            userId: user.id,
            name: user.firstName,
          });

          await updateUserParameters();
        } catch (error) {
          await updateUserParameters();
        }
      } else {
        try {
          await Intercom.logout();
          await Intercom.loginUnidentifiedUser();
          await updateUserParameters();
        } catch (error) {
          console.log(error);
        }
      }
    })();
  }, [user, updateUserParameters]);

  return isSplashDone ? <>{children}</> : <SplashScreen onAnimationFinish={() => setIsSplashDone(true)} />;
}
