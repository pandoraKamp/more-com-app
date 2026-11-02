import { linking } from '../src/navigation/linking';

const GUID = 'fadb1d3f-7244-420f-b551-0cc04e886ca6';

const leafRoute = (state) => {
  let route = state?.routes?.[state.routes.length - 1];
  while (route?.state) {
    route = route.state.routes[route.state.routes.length - 1];
  }
  return route;
};

const resolve = (path) => leafRoute(linking.getStateFromPath(path, linking.config));

describe('linking getStateFromPath', () => {
  it('resolves the https link-order path to LinkOrderScreen', () => {
    const state = linking.getStateFromPath(`/_api/orders/${GUID}/link-order`, linking.config);
    expect(state.routes[0].name).toBe('App');
    expect(state.routes[0].state.routes[0].name).toBe('SearchStack');
    expect(leafRoute(state)).toEqual({ name: 'LinkOrderScreen', params: { contentId: GUID } });
  });

  it('resolves the morecom link-order/{contentId} path', () => {
    expect(resolve(`link-order/${GUID}`)).toEqual({ name: 'LinkOrderScreen', params: { contentId: GUID } });
  });

  it('accepts a trailing slash and a query string', () => {
    const expected = { name: 'LinkOrderScreen', params: { contentId: GUID } };
    expect(resolve(`/_api/orders/${GUID}/link-order/?utm_source=vending`)).toEqual(expected);
    expect(resolve(`link-order/${GUID}/?utm_source=vending`)).toEqual(expected);
  });

  it('does not route a non-GUID contentId to LinkOrderScreen', () => {
    ['/_api/orders/not-a-guid/link-order', 'link-order/not-a-guid', 'link-order/..'].forEach((path) => {
      expect(resolve(path)?.name).not.toBe('LinkOrderScreen');
    });
  });

  it('keeps order-details links on EventDetails', () => {
    expect(resolve(`/order-details/${GUID}`)).toEqual({
      name: 'EventDetails',
      params: { category: 'order-details', eventGroupId: GUID },
    });
  });

  it('keeps reservation links on ReservationScreen', () => {
    expect(resolve('search/reservation/12345')).toEqual({
      name: 'ReservationScreen',
      params: { reservationId: '12345' },
    });
  });
});
