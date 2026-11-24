import { HOME_ROUTES, ROOT_ROUTES, SHARE_ROUTES, TAB_ROUTES } from '../constants/routes';
import { isShareTicketsEnabled } from '../helpers/shareTicketsFlag';
import { useShareInviteStore } from '../store/useShareInviteStore';

// Share links: https://{host}[/{lang}]/share/{64 hex} and morecom://share/{64 hex}
const SHARE_PATH = /^\/?(?:[a-z]{2}(?:-[a-z]{2})?\/)?share\/([0-9a-f]{64})\/?(?:\?.*)?$/i;

const openInAppBrowser = (url: string) => {
  // Required lazily, as linking.js does: the native module must not load with this file.
  const InAppBrowser = require('react-native-inappbrowser-reborn').default;
  InAppBrowser.open(url, { showTitle: true, enableUrlBarHiding: true, enableDefaultShare: true }).catch(() => {
    // The share URL carries the invite token, so the failure is not logged.
  });
};

const homeState = (homeRoutes: { name: string }[]) => ({
  routes: [
    {
      name: ROOT_ROUTES.APP,
      state: { routes: [{ name: TAB_ROUTES.HOME_STACK, state: { routes: homeRoutes } }] },
    },
  ],
});

/**
 * Routes a share link to the invite screen over Home. The token goes to the in-memory store, never into params,
 * because route params reach Crashlytics and Clarity. With the flag off the link opens on the web instead.
 */
export const getShareInviteState = (
  path: string,
  isEnabled: () => boolean = isShareTicketsEnabled,
  openInBrowser: (url: string) => void = openInAppBrowser,
) => {
  const match = SHARE_PATH.exec(path);
  if (!match) {
    return undefined;
  }

  if (!isEnabled()) {
    openInBrowser(`https://www.more.com${path.startsWith('/') ? path : `/${path}`}`);
    return homeState([{ name: HOME_ROUTES.HOME }]);
  }

  useShareInviteStore.getState().setToken(match[1].toLowerCase());
  return homeState([{ name: HOME_ROUTES.HOME }, { name: SHARE_ROUTES.SHARE_INVITE }]);
};
