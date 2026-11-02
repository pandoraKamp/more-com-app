import { LINK_ORDER_ROUTES, ROOT_ROUTES, TAB_ROUTES } from '../constants/routes';

const GUID = '([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})';

// Vending-machine link forms: https://{host}/_api/orders/{contentId}/link-order and morecom://link-order/{contentId}
const HTTPS_PATH = new RegExp(`^/?_api/orders/${GUID}/link-order/?(?:\\?.*)?$`, 'i');
const SCHEME_PATH = new RegExp(`^/?link-order/${GUID}/?(?:\\?.*)?$`, 'i');

export const getLinkOrderState = (path: string) => {
  const match = HTTPS_PATH.exec(path) ?? SCHEME_PATH.exec(path);
  if (!match) {
    return undefined;
  }

  return {
    routes: [
      {
        name: ROOT_ROUTES.APP,
        state: {
          routes: [
            {
              name: TAB_ROUTES.SEARCH_STACK,
              state: {
                routes: [{ name: LINK_ORDER_ROUTES.LINK_ORDER, params: { contentId: match[1] } }],
              },
            },
          ],
        },
      },
    ],
  };
};
