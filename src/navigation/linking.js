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
              GeneralSettings: 'general-settings',
              HelpCenter: 'help',
              Terms: 'terms',
              PrivacyNotice: 'privacy',
              Notifications: 'notifications',
              NotificationDetailsScreen: {
                path: 'notification/:notificationId?',
                parse: {
                  notificationId: (notificationId) => notificationId,
                },
              },
            },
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
