export const linking = {
  prefixes: ['morecom://', 'https://www.more.com', 'https://more.com'],
  config: {
    screens: {
      App: {
        screens: {
          HomeStack: {
            path: 'home',
            screens: {
              Home: '',
            },
          },
          FavouritesStack: {
            path: 'favourites',
            screens: {
              Favourites: '',
            },
          },
          SearchStack: {
            path: 'search',
            screens: {
              Search: '',
              SearchScreen: 'keyword',
              ExploreScreen: {
                path: 'explore/:categoryId?',
                parse: {
                  categoryId: (categoryId) => categoryId || 'all',
                  selectedTag: (selectedTag) => selectedTag,
                  selectedCity: (selectedCity) => selectedCity,
                  selectedKeyWord: (selectedKeyWord) => {
                    // Decode URL-encoded characters (e.g., %23 -> #)
                    return selectedKeyWord ? decodeURIComponent(selectedKeyWord) : selectedKeyWord;
                  },
                  subCategoryIds: (subCategoryIds) => {
                    // Parse comma-separated string into array
                    if (typeof subCategoryIds === 'string') {
                      return subCategoryIds.split(',').filter(Boolean);
                    }
                    return subCategoryIds || [];
                  },
                },
              },
              MapScreen: 'map',
              EventDetails: {
                path: 'event/:category/:eventGroupId',
                parse: {
                  category: (category) => category,
                  eventGroupId: (eventGroupId) => eventGroupId,
                },
              },
            },
          },
          OrdersStack: {
            path: 'orders',
            screens: {
              Orders: '',
              OrderDetails: ':orderId',
            },
          },
          ProfileStack: {
            path: 'profile',
            screens: {
              Profile: '',
              MyProfile: 'my-profile',
              AccountSettings: 'account-settings',
              Notifications: 'notifications',
              NotificationDetailsScreen: {
                path: 'notification/:notificationId?',
                parse: {
                  notificationId: (notificationId) => notificationId,
                },
              },
            },
            initialRouteName: 'Profile',
          },
        },
      },
      Onboarding: 'onboarding',
    },
  },
  subscribe(listener) {
    // Listen for deep link events
    const onReceiveURL = ({ url }) => {
      listener(url);
    };

    // Add event listener for deep links
    const subscription = require('react-native').Linking.addEventListener('url', onReceiveURL);

    return () => {
      subscription?.remove();
    };
  },
};
