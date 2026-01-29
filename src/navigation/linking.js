export const linking = {
  prefixes: ['morecom://', 'https://www.more.com', 'https://more.com'],

  // Custom getStateFromPath to handle dynamic deep links with unknown number of segments
  getStateFromPath: (path, config) => {
    // Handle order-details deep links: search/event/order-details/{contentId}
    // Redirects to OrderDetailsScreen in OrdersStack
    const orderDetailsMatch = path.match(/^\/?search\/event\/order-details\/([^/?]+)/);
    if (orderDetailsMatch) {
      const contentId = orderDetailsMatch[1];
      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: 'OrdersStack',
                  state: {
                    routes: [
                      {
                        name: 'OrderDetailsScreen',
                        params: {
                          contentId,
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      };
    }

    // Generic handler for event deep links with any number of path segments
    // Matches: search/event/{any number of segments} (with or without leading slash)
    // Example: /search/event/happenings/children/christmas/paramythoxora-powered-by-unboxholics
    // or: search/event/happenings/children/christmas/paramythoxora-powered-by-unboxholics
    const eventMatch = path.match(/^\/?search\/event\/(.+?)(?:\?.*)?$/);

    if (eventMatch) {
      const fullPath = eventMatch[1]; // Get everything after "event/"
      const segments = fullPath.split('/').filter(Boolean); // Split into array and remove empty strings

      if (segments.length >= 2) {
        // First segment is category, rest is eventGroupId
        const category = segments[0];
        const eventGroupId = segments.slice(1).join('/');

        return {
          routes: [
            {
              name: 'App',
              state: {
                routes: [
                  {
                    name: 'SearchStack',
                    state: {
                      routes: [
                        {
                          name: 'EventDetails',
                          params: {
                            category,
                            eventGroupId,
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        };
      } else if (segments.length === 1) {
        // Only one segment - treat entire thing as eventGroupId with empty category
        return {
          routes: [
            {
              name: 'App',
              state: {
                routes: [
                  {
                    name: 'SearchStack',
                    state: {
                      routes: [
                        {
                          name: 'EventDetails',
                          params: {
                            category: '',
                            eventGroupId: segments[0],
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        };
      } else {
        console.warn('🔗 Event deep link has no segments');
      }
    }

    // Use default behavior from React Navigation for other paths
    const { getStateFromPath } = require('@react-navigation/native');
    const state = getStateFromPath(path, config);
    console.log('🔗 Default parsed state:', JSON.stringify(state, null, 2));
    return state;
  },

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
                // This path is now handled by custom getStateFromPath above
                // But kept here for reverse navigation (getPathFromState)
                path: 'event/:category/:eventGroupId',
                parse: {
                  category: (category) => {
                    console.log('📍 Parsing category:', category);
                    return category;
                  },
                  eventGroupId: (eventGroupId) => {
                    console.log('📍 Parsing eventGroupId:', eventGroupId);
                    return eventGroupId;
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
      console.log('🎯 Deep link URL received in subscribe:', url);
      listener(url);
    };

    // Add event listener for deep links
    const subscription = require('react-native').Linking.addEventListener('url', onReceiveURL);

    // Also check for initial URL on app launch
    require('react-native').Linking.getInitialURL().then((url) => {
      if (url) {
        console.log('🎯 Initial URL on app launch:', url);
      }
    });

    return () => {
      subscription?.remove();
    };
  },
};
