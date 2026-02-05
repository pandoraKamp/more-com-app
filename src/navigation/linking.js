export const linking = {
  prefixes: [
    'morecom://',
    'https://www.more.com',
    'https://more.com',
    'https://preview.more.com',
    'https://preview-moreapp.more.com',
  ],

  // Custom getStateFromPath to handle dynamic deep links with unknown number of segments
  getStateFromPath: (path, config) => {
    // Handle order-details deep links: search/event/order-details/{contentId}
    // Redirects to OrderDetailsScreen in OrdersStack
    const orderDetailsMatch = path.match(/^\/?search\/event\/order-details\/([^/?]+)/);
    if (orderDetailsMatch) {
      const contentId = orderDetailsMatch[1];
      console.log('🔗 Order details deep link → contentId:', contentId);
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

    console.log('🔗 Incoming path:', path);

    // Android "Bouncer" - exclude paths that should open in browser
    // iOS handles this via AASA, but Android's assetlinks.json doesn't support exclusions
    const excludedPatterns = [
      '/tickets/basket',
      '/tickets/bilete',
      '/tickets/tickets',
      '/tickets/bilhetes',
      '/tickets/bileti',
      '/tickets/entradas',
      '/tickets/ulaznice',
      '/tickets/feed',
      '/tickets/bolivar',
      '/tickets/sports/basket',
      '/tickets/sports/football',
      '/tickets/city/thessaloniki',
      '/tickets/new-feature',
      '/mainnavigation',
      '/feed/',
      '/tickets/news',
      '/tickets/not-attending-statement',
      '/tickets/order',
      '/tickets/reservation',
      '/tickets/subscription',
      '/tickets/streaming',
      '/tickets/find-reservation',
      '/tickets/venue',
      '/tickets/user',
      '/tickets/test',
      '/tickets/demo',
      '/tickets/ticketing-platform',
      '/tickets/physical-spots',
    ];

    const normalizedPath = path.toLowerCase();
    const isExcluded = excludedPatterns.some((pattern) => normalizedPath.includes(pattern.toLowerCase()));

    if (isExcluded) {
      console.log('🚫 Path excluded, opening in browser:', path);
      const { Platform } = require('react-native');
      if (Platform.OS === 'android') {
        // Use Chrome Custom Tabs - stays in-app, no deep link loop
        const fullUrl = `https://www.more.com${path}`;
        const InAppBrowser = require('react-native-inappbrowser-reborn').default;
        InAppBrowser.open(fullUrl, {
          showTitle: true,
          enableUrlBarHiding: true,
          enableDefaultShare: true,
        }).catch((err) => {
          console.error('Failed to open URL in browser:', err);
        });
      }
      // Return home screen state so user sees something if they switch back
      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [{ name: 'HomeStack', state: { routes: [{ name: 'Home' }] } }],
            },
          },
        ],
      };
    }

    // Handle artist URLs: /{locale}/artists/{artist-slug} OR /artists/{artist-slug}
    // Example: /gr-el/artists/nalyssa-green/ or /artists/nalyssa-green/
    const localizedArtistMatch = path.match(/^\/?[a-z]{2}-[a-z]{2}\/artists\/(.+?)(?:\?.*)?$/i);
    const nonLocalizedArtistMatch = path.match(/^\/?artists\/(.+?)(?:\?.*)?$/i);
    const artistMatch = localizedArtistMatch || nonLocalizedArtistMatch;

    if (artistMatch) {
      const artistSlug = artistMatch[1].replace(/\/$/, ''); // Remove trailing slash
      console.log('🔗 Artist URL → navigating to EventDetails with artist:', artistSlug);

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
                          artist: artistSlug,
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

    // Handle venue URLs: /{locale}/venues/{venue-slug} OR /venues/{venue-slug}
    // Example: /gr-el/venues/gagarin-205/ or /venues/gagarin-205/
    const localizedVenueMatch = path.match(/^\/?[a-z]{2}-[a-z]{2}\/venues\/(.+?)(?:\?.*)?$/i);
    const nonLocalizedVenueMatch = path.match(/^\/?venues\/(.+?)(?:\?.*)?$/i);
    const venueMatch = localizedVenueMatch || nonLocalizedVenueMatch;

    if (venueMatch) {
      const venueSlug = venueMatch[1].replace(/\/$/, ''); // Remove trailing slash
      console.log('🔗 Venue URL → navigating to EventDetails with venue:', venueSlug);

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
                          venue: venueSlug,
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

    // Handle web URLs: /{locale}/tickets/{category}/... OR /tickets/{category}/...
    // Matches both localized (e.g., /gr-el/tickets/music/...) and non-localized (e.g., /tickets/music/...)
    // Example: /gr-el/tickets/music/festival/release-athens-2026/megadeth/sepultura/
    // Example: /tickets/music/festival/release-athens-2026/megadeth/sepultura/
    const localizedWebUrlMatch = path.match(/^\/?[a-z]{2}-[a-z]{2}\/tickets\/(.+?)(?:\?.*)?$/i);
    const nonLocalizedWebUrlMatch = path.match(/^\/?tickets\/(.+?)(?:\?.*)?$/i);
    const webUrlMatch = localizedWebUrlMatch || nonLocalizedWebUrlMatch;

    if (webUrlMatch) {
      const fullPath = webUrlMatch[1]; // everything after "tickets/"
      const segments = fullPath.split('/').filter(Boolean);

      if (segments.length >= 2) {
        const category = segments[0]; // e.g., "music"
        const eventGroupId = segments.slice(1).join('/'); // e.g., "festival/release-athens-2026/megadeth/sepultura"

        console.log('🔗 Web URL transformed → category:', category, 'eventGroupId:', eventGroupId);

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
                          params: { category, eventGroupId },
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
        // Only category, no event - go to explore with that category
        const category = segments[0];
        console.log('🔗 Web URL (category only) → category:', category);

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
                          name: 'ExploreScreen',
                          params: { categoryId: category },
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

    // Handle root path or locale-only paths (e.g., /, /gr-el/, /gr-en/)
    // These should open the homescreen
    const rootOrLocaleMatch = path.match(/^\/?([a-z]{2}-[a-z]{2})?\/?$/i);
    if (rootOrLocaleMatch) {
      console.log('🔗 Root or locale-only path → navigating to Home');
      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: 'HomeStack',
                  state: {
                    routes: [
                      {
                        name: 'Home',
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
