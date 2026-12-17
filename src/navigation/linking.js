const {
  TAB_ROUTES,
  HOME_ROUTES,
  ORDERS_ROUTES,
  SEARCH_ROUTES,
  COMMON_ROUTES,
  RESERVATION_ROUTES,
} = require('../constants/routes');
const { getLinkOrderState } = require('./linkOrderDeepLink');
const { getInitialURLWithTimeout } = require('./initialUrl');

/**
 * Normalizes a tag deeplink param into a comma-joined string.
 * Accepts a string ("a,b"), URL-encoded string ("a%2Cb") or array (repeated query params).
 * Returns undefined when no tags are present.
 */
const normalizeTagsParam = (value) => {
  if (value === undefined || value === null) {
    return undefined;
  }
  const values = Array.isArray(value) ? value : [value];
  const tags = values
    .flatMap((v) => {
      let decoded = String(v);
      try {
        decoded = decodeURIComponent(decoded);
      } catch {
        // keep raw value if it isn't valid URI encoding
      }
      return decoded.split(',');
    })
    .map((tag) => tag.trim())
    .filter(Boolean);
  return tags.length > 0 ? [...new Set(tags)].join(',') : undefined;
};

// The launch-URL lookup of the current NavigationContainer, shared so callers don't repeat it
// (a second Linking.getInitialURL() during cold start took ~1.7 s).
let launchUrlPromise = null;
// React Navigation's URL listener, set while the NavigationContainer is subscribed
let urlListener = null;

/** The launch URL the linking config already looked up, or a fresh lookup if it hasn't run yet. */
export const getLaunchURL = () => launchUrlPromise ?? getInitialURLWithTimeout();

/**
 * Open an app deeplink (morecom://) directly in React Navigation, skipping the Linking.openURL round trip
 * through the OS (an Android intent back into MainActivity), which on cold start took several seconds.
 * Returns false when it can't (not subscribed yet, or not an app-scheme link) so the caller falls back.
 */
export const openLinkInApp = (url) => {
  if (!urlListener || typeof url !== 'string' || !url.startsWith('morecom://')) return false;
  urlListener(url);
  return true;
};

// Event links carry their own event: drop the code a previously opened event left in the store,
// so EventDetails resolves this one from the URL (getcode) instead of showing the old event.
const clearSelectedEventGroupCode = () => {
  const useEventStore = require('../store/useEventsStore').default;
  useEventStore.getState().setSelectedEventGroupCode(null);
};

export const linking = {
  prefixes: [
    'morecom://',
    'https://www.more.com',
    'https://more.com',
    'https://preview.more.com',
    'https://preview-moreapp.more.com',
  ],

  getInitialURL: () => {
    launchUrlPromise = getInitialURLWithTimeout();
    return launchUrlPromise;
  },

  // Custom getStateFromPath to handle dynamic deep links with unknown number of segments
  getStateFromPath: (path, config) => {
    // Vending-machine link-order deep links (https _api/orders/{id}/link-order, morecom://link-order/{id})
    const linkOrderState = getLinkOrderState(path);
    if (linkOrderState) {
      return linkOrderState;
    }

    // Handle order-details deep links: search/event/order-details/{contentId}
    // Redirects to OrderDetailsScreen in OrdersStack
    const orderDetailsMatch = path.match(/^\/?search\/event\/order-details\/([^/?]+)/);
    if (orderDetailsMatch) {
      const contentId = orderDetailsMatch[1];

      // Use the correct back-stack route based on auth state.
      // Authenticated stack has 'Orders'; unauthenticated stack has 'Login'.
      // Both are registered in AuthenticatedNavigator so index:1 lands on OrderDetailsScreen.
      const { useAuthStore } = require('../store/useAuthStore');
      const isAuthenticated = useAuthStore.getState().isAuthenticated;
      const backRoute = isAuthenticated ? { name: ORDERS_ROUTES.ORDERS } : { name: 'Login' };

      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.ORDERS_STACK,
                  state: {
                    index: 1,
                    routes: [
                      backRoute,
                      {
                        name: COMMON_ROUTES.ORDER_DETAILS,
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
              routes: [{ name: TAB_ROUTES.HOME_STACK, state: { routes: [{ name: HOME_ROUTES.HOME }] } }],
            },
          },
        ],
      };
    }

    // Handle user/account URLs: /{locale}/user/account/ OR /user/account/
    // Example: /gr-el/user/account/ or /user/account/
    const userAccountMatch = path.match(/^\/?([a-z]{2}-[a-z]{2}\/)?user\/account\/?(?:\?.*)?$/i);
    if (userAccountMatch) {
      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.PROFILE_STACK,
                  state: {
                    routes: [
                      {
                        name: 'Profile',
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

    // Handle artist URLs: /{locale}/artists/{artist-slug} OR /artists/{artist-slug}
    // Example: /gr-el/artists/nalyssa-green/ or /artists/nalyssa-green/
    const localizedArtistMatch = path.match(/^\/?[a-z]{2}-[a-z]{2}\/artists\/(.+?)(?:\?.*)?$/i);
    const nonLocalizedArtistMatch = path.match(/^\/?artists\/(.+?)(?:\?.*)?$/i);
    const artistMatch = localizedArtistMatch || nonLocalizedArtistMatch;

    if (artistMatch) {
      const artistSlug = artistMatch[1].replace(/\/$/, ''); // Remove trailing slash

      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.SEARCH_STACK,
                  state: {
                    routes: [
                      {
                        name: COMMON_ROUTES.EVENT_DETAILS,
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

    // Handle order-details URLs: /{locale}/order-details/{orderId} OR /order-details/{orderId}
    // Example: /gr-el/order-details/fadb1d3f-7244-420f-b551-0cc04e886ca6 or /order-details/fadb1d3f-7244-420f-b551-0cc04e886ca6
    const localizedOrderMatch = path.match(/^\/?[a-z]{2}-[a-z]{2}\/order-details\/([^/?]+)\/?(?:\?.*)?$/i);
    const nonLocalizedOrderMatch = path.match(/^\/?order-details\/([^/?]+)\/?(?:\?.*)?$/i);
    const orderMatch = localizedOrderMatch || nonLocalizedOrderMatch;

    if (orderMatch) {
      const orderId = orderMatch[1].replace(/\/$/, ''); // Remove trailing slash

      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.SEARCH_STACK,
                  state: {
                    routes: [
                      {
                        name: COMMON_ROUTES.EVENT_DETAILS,
                        params: {
                          category: 'order-details',
                          eventGroupId: orderId,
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

      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.SEARCH_STACK,
                  state: {
                    routes: [
                      {
                        name: COMMON_ROUTES.EVENT_DETAILS,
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

    // Handle city URLs: /{locale}/tickets/city/{cityName}/ OR /tickets/city/{cityName}/
    // Example: /gr-el/tickets/city/Thessaloniki/ or /tickets/city/Thessaloniki/
    // Maps to ExploreScreen with selectedKeyWord (city name lowercase)
    // Note: selectedCity ID mapping would need to be handled by the ExploreScreen or a lookup
    const localizedCityMatch = path.match(/^\/?[a-z]{2}-[a-z]{2}\/tickets\/city\/([^/?]+)\/?(?:\?.*)?$/i);
    const nonLocalizedCityMatch = path.match(/^\/?tickets\/city\/([^/?]+)\/?(?:\?.*)?$/i);
    const cityMatch = localizedCityMatch || nonLocalizedCityMatch;

    if (cityMatch) {
      const cityName = cityMatch[1].replace(/\/$/, ''); // Remove trailing slash

      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.SEARCH_STACK,
                  state: {
                    routes: [
                      {
                        name: SEARCH_ROUTES.EXPLORE_SCREEN,
                        params: {
                          categoryId: 'all',
                          selectedKeyWord: cityName.toLowerCase(),
                          // Note: selectedCity ID needs to be resolved by ExploreScreen or passed if known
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

    // Handle tags URLs: /{locale}/tickets/?tags={tagName} OR /tickets/?tags={tagName}
    // Example: /gr-el/tickets/?tags=valentinesday or /tickets/?tags=valentinesday
    // Maps to ExploreScreen with selectedTag and selectedKeyWord
    // Multiple tags are supported: ?tags=a,b or ?tags=a&tags=b
    const isTagsUrl = /^\/?(?:[a-z]{2}-[a-z]{2}\/)?tickets\/?\?(?:.*&)?tags=[^&]+/i.test(path);

    if (isTagsUrl) {
      const tagValues = [...path.matchAll(/[?&]tags=([^&#]+)/gi)].map((m) => m[1]);
      const tagName = normalizeTagsParam(tagValues);

      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.SEARCH_STACK,
                  state: {
                    routes: [
                      {
                        name: SEARCH_ROUTES.EXPLORE_SCREEN,
                        params: {
                          categoryId: 'all',
                          selectedTag: tagName,
                          // Keyword can only hold one value — use the first tag
                          selectedKeyWord: tagName?.split(',')[0],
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

    // Allwyn «Νιώθω» landing page: /{locale}/tickets/feel-it-all/ with an optional #feel-{feeling} section, also
    // %23-encoded or missing, as push tools may send it → WebPageScreen on that page, in the user's locale.
    // The generic handler below would treat feel-it-all as an Explore category, and reached the web page only
    // by accident, when the #feel-… part counted as a second segment.
    if (/^\/?(?:[a-z]{2}-[a-z]{2}\/)?tickets\/feel-it-all(?:[/?#%]|$)/i.test(path)) {
      const feeling = path.match(/(?:#|%23)feel-([a-z]+)/i)?.[1]?.toLowerCase();
      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.SEARCH_STACK,
                  state: {
                    routes: [
                      {
                        name: COMMON_ROUTES.WEB_PAGE,
                        params: { category: 'feel-it-all', eventGroupId: feeling ? `#feel-${feeling}` : '' },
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

    // Handle special category/landing pages that need custom mappings to ExploreScreen
    // These must be checked BEFORE the generic webUrlMatch handler
    const specialCategoryMappings = [
      {
        // /tickets/child/ → explore/all with children tag
        pattern: /^\/?(?:[a-z]{2}-[a-z]{2}\/)?tickets\/child\/?(?:\?.*)?$/i,
        params: { categoryId: 'all', selectedTag: 'children', selectedKeyWord: 'kids' },
      },
      {
        // /tickets/stand-up-comedy/ → explore/standupcomedy
        pattern: /^\/?(?:[a-z]{2}-[a-z]{2}\/)?tickets\/stand-up-comedy\/?(?:\?.*)?$/i,
        params: { categoryId: 'standupcomedy', selectedKeyWord: 'standupcomedy' },
      },
      {
        // /tickets/offers/ → explore/all with offer tag
        pattern: /^\/?(?:[a-z]{2}-[a-z]{2}\/)?tickets\/offers\/?(?:\?.*)?$/i,
        params: { categoryId: 'all', selectedTag: 'offer', selectedKeyWord: 'offers' },
      },
      {
        // /tickets/music/techno-house-parties/ → explore/music with techno subcategories
        pattern: /^\/?(?:[a-z]{2}-[a-z]{2}\/)?tickets\/music\/techno-house-parties\/?(?:\?.*)?$/i,
        params: {
          categoryId: 'music',
          selectedKeyWord: 'techno',
          subCategoryIds: ['musictechno', 'musicindustrial', 'musichouse', 'musictrance'],
        },
      },
    ];

    for (const mapping of specialCategoryMappings) {
      if (mapping.pattern.test(path)) {
        return {
          routes: [
            {
              name: 'App',
              state: {
                routes: [
                  {
                    name: TAB_ROUTES.SEARCH_STACK,
                    state: {
                      routes: [
                        {
                          name: SEARCH_ROUTES.EXPLORE_SCREEN,
                          params: mapping.params,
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

    // Handle web URLs: /{locale}/tickets/{category}/... OR /tickets/{category}/...
    // Matches both localized (e.g., /gr-el/tickets/music/...) and non-localized (e.g., /tickets/music/...)
    // Also matches /tickets/ with no category (zero or more characters after tickets/)
    // Example: /gr-el/tickets/music/festival/release-athens-2026/megadeth/sepultura/
    // Example: /tickets/music/festival/release-athens-2026/megadeth/sepultura/
    // Example: /gr-el/tickets/ or /tickets/
    const localizedWebUrlMatch = path.match(/^\/?[a-z]{2}-[a-z]{2}\/tickets\/(.*?)(?:\?.*)?$/i);
    const nonLocalizedWebUrlMatch = path.match(/^\/?tickets\/(.*?)(?:\?.*)?$/i);
    const webUrlMatch = localizedWebUrlMatch || nonLocalizedWebUrlMatch;

    if (webUrlMatch) {
      const fullPath = webUrlMatch[1]; // everything after "tickets/"
      const segments = fullPath.split('/').filter(Boolean);

      // Normalize category spelling variants (British → American)
      // Apply this normalization early so it works for all segment lengths
      const categoryNormalization = {
        'theatre': 'theater',
      };

      if (segments.length >= 2) {
        // EventDetails resolves this link's event via getcode only without a selected code.
        clearSelectedEventGroupCode();
        const rawCategory = segments[0];
        const category = categoryNormalization[rawCategory] || rawCategory; // e.g., "music"
        const eventGroupId = segments.slice(1).join('/'); // e.g., "festival/release-athens-2026/megadeth/sepultura"

        return {
          routes: [
            {
              name: 'App',
              state: {
                routes: [
                  {
                    name: TAB_ROUTES.SEARCH_STACK,
                    state: {
                      routes: [
                        {
                          name: COMMON_ROUTES.EVENT_DETAILS,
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
        const rawCategory = segments[0];
        const category = categoryNormalization[rawCategory] || rawCategory;

        return {
          routes: [
            {
              name: 'App',
              state: {
                routes: [
                  {
                    name: TAB_ROUTES.SEARCH_STACK,
                    state: {
                      routes: [
                        {
                          name: SEARCH_ROUTES.EXPLORE_SCREEN,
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
      } else if (segments.length === 0) {
        // No segments - just /tickets/ - go to explore with "all" category

        return {
          routes: [
            {
              name: 'App',
              state: {
                routes: [
                  {
                    name: TAB_ROUTES.SEARCH_STACK,
                    state: {
                      routes: [
                        {
                          name: SEARCH_ROUTES.EXPLORE_SCREEN,
                          params: { categoryId: 'all' },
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

    // Handle reservation deep links: search/reservation/{reservationId}
    const reservationMatch = path.match(/^\/?search\/reservation\/([^/?]+)\/?(?:\?.*)?$/);
    if (reservationMatch) {
      const reservationId = reservationMatch[1];
      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.SEARCH_STACK,
                  state: {
                    routes: [
                      {
                        name: RESERVATION_ROUTES.RESERVATION,
                        params: { reservationId },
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
        // EventDetails resolves this link's event via getcode only without a selected code.
        clearSelectedEventGroupCode();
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
                    name: TAB_ROUTES.SEARCH_STACK,
                    state: {
                      routes: [
                        {
                          name: COMMON_ROUTES.EVENT_DETAILS,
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
        // EventDetails resolves this link's event via getcode only without a selected code.
        clearSelectedEventGroupCode();
        // Only one segment - treat entire thing as eventGroupId with empty category
        return {
          routes: [
            {
              name: 'App',
              state: {
                routes: [
                  {
                    name: TAB_ROUTES.SEARCH_STACK,
                    state: {
                      routes: [
                        {
                          name: COMMON_ROUTES.EVENT_DETAILS,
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
      return {
        routes: [
          {
            name: 'App',
            state: {
              routes: [
                {
                  name: TAB_ROUTES.HOME_STACK,
                  state: {
                    routes: [
                      {
                        name: HOME_ROUTES.HOME,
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
                  // Supports multiple tags: ?selectedTag=a,b or ?selectedTag=a&selectedTag=b
                  // Normalized to a comma-joined string; ExploreScreen splits it into selectedTags
                  selectedTag: (selectedTag) => normalizeTagsParam(selectedTag),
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
                    return category;
                  },
                  eventGroupId: (eventGroupId) => {
                    return eventGroupId;
                  },
                },
              },
              ReservationScreen: {
                path: 'reservation/:reservationId',
                parse: {
                  reservationId: (reservationId) => reservationId,
                },
              }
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
    urlListener = listener;

    return () => {
      subscription?.remove();
      if (urlListener === listener) urlListener = null;
    };
  },
};
