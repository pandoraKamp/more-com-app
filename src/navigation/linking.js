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
                path: 'event/:category/:slug+',
                parse: {
                  category: (category) => category,
                  slug: (slug) => slug, // slug+ captures remaining segments as array
                },
                stringify: {
                  eventId: (eventId) => {
                    // When navigating TO this screen, split eventId into category/slug
                    const parts = eventId.split('/');
                    return { category: parts[0], slug: parts.slice(1).join('/') };
                  },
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
