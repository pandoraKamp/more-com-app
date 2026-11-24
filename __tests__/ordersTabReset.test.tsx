import React, { useEffect, useRef } from 'react';
import { create, act } from 'react-test-renderer';
import type { ReactTestRenderer } from 'react-test-renderer';
import {
  NavigationContainer,
  StackRouter,
  TabRouter,
  createNavigationContainerRef,
  createNavigatorFactory,
  getActionFromState,
  useNavigationBuilder,
} from '@react-navigation/native';
import type { NavigationProp, NavigationState, ParamListBase, PartialState } from '@react-navigation/native';

import { linking } from '../src/navigation/linking';
import { resetOrdersTab } from '../src/navigation/ordersTabReset';
import {
  COMMON_ROUTES,
  HOME_ROUTES,
  ONBOARDING_ROUTES,
  ORDERS_ROUTES,
  ROOT_ROUTES,
  SHARE_ROUTES,
  TAB_ROUTES,
} from '../src/constants/routes';

jest.mock('../src/helpers/shareTicketsFlag', () => ({
  SHARE_TICKETS_FLAG: 'share_tickets_enabled',
  isShareTicketsEnabled: jest.fn(() => true),
}));
jest.mock('react-native-inappbrowser-reborn', () => ({
  __esModule: true,
  default: { open: jest.fn(() => Promise.resolve()) },
}));
jest.mock('../src/store/useAuthStore', () => ({ useAuthStore: { getState: () => ({ isAuthenticated: true }) } }));

const SHARE_LINK = `share/${'0123456789abcdef'.repeat(4)}`;
const ORDER_DETAILS_LINK = 'search/event/order-details/fadb1d3f-7244-420f-b551-0cc04e886ca6';

type AnyRoute = (NavigationState | PartialState<NavigationState>)['routes'][number];
const childRoutes = (route: AnyRoute | undefined): readonly AnyRoute[] => route?.state?.routes ?? [];

type NavigatorProps = { children: React.ReactNode; initialRouteName?: string };

// A stack that renders every route in its state.
const StackNavigator = ({ children, initialRouteName }: NavigatorProps) => {
  const { state, descriptors, NavigationContent } = useNavigationBuilder(StackRouter, { children, initialRouteName });
  return (
    <NavigationContent>
      {state.routes.map((route) => (
        <React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>
      ))}
    </NavigationContent>
  );
};

// A tab that renders a route once it has been focused and keeps it mounted, as lazy bottom tabs do.
const TabNavigator = ({ children, initialRouteName }: NavigatorProps) => {
  const { state, descriptors, NavigationContent } = useNavigationBuilder(TabRouter, { children, initialRouteName });
  const visited = useRef(new Set<string>());
  visited.current.add(state.routes[state.index].key);
  return (
    <NavigationContent>
      {state.routes
        .filter((route) => visited.current.has(route.key))
        .map((route) => (
          <React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>
        ))}
    </NavigationContent>
  );
};

const Stack = createNavigatorFactory(StackNavigator)();
const Tabs = createNavigatorFactory(TabNavigator)();

const mounts = { share: 0, details: 0 };
let tabNavigation: NavigationProp<ParamListBase> | undefined;

type ScreenProps = { navigation: NavigationProp<ParamListBase> };

const HomeScreen = ({ navigation }: ScreenProps) => {
  useEffect(() => {
    tabNavigation = navigation.getParent();
  }, [navigation]);
  return null;
};
const ShareInviteScreen = () => {
  useEffect(() => {
    mounts.share += 1;
  }, []);
  return null;
};
const OrderDetailsScreen = () => {
  useEffect(() => {
    mounts.details += 1;
  }, []);
  return null;
};
const Blank = () => null;

const HomeStack = () => (
  <Stack.Navigator initialRouteName={HOME_ROUTES.HOME}>
    <Stack.Screen name={HOME_ROUTES.HOME} component={HomeScreen} />
    <Stack.Screen name={SHARE_ROUTES.SHARE_INVITE} component={ShareInviteScreen} />
  </Stack.Navigator>
);
const OrdersStack = () => (
  <Stack.Navigator initialRouteName={ORDERS_ROUTES.ORDERS}>
    <Stack.Screen name={ORDERS_ROUTES.ORDERS} component={Blank} />
    <Stack.Screen name={COMMON_ROUTES.ORDER_DETAILS} component={OrderDetailsScreen} />
    <Stack.Screen name={ONBOARDING_ROUTES.LOGIN} component={Blank} />
  </Stack.Navigator>
);
const AppTabs = () => (
  <Tabs.Navigator>
    <Tabs.Screen name={TAB_ROUTES.HOME_STACK} component={HomeStack} />
    <Tabs.Screen name={TAB_ROUTES.ORDERS_STACK} component={OrdersStack} />
  </Tabs.Navigator>
);

const ref = createNavigationContainerRef<ParamListBase>();
let renderer: ReactTestRenderer | undefined;

const getTabNavigation = (): NavigationProp<ParamListBase> => {
  if (!tabNavigation) {
    throw new Error('Home has not mounted');
  }
  return tabNavigation;
};

const openWarmLink = (path: string) => {
  const state = linking.getStateFromPath(path, linking.config);
  const action = getActionFromState(state, linking.config);
  if (action) {
    act(() => ref.dispatch(action));
  }
};

const currentRouteName = () => ref.getCurrentRoute()?.name;

const ordersStackRouteNames = () => {
  const appRoute = ref.getRootState().routes.find((r) => r.name === ROOT_ROUTES.APP);
  const ordersRoute = childRoutes(appRoute).find((r) => r.name === TAB_ROUTES.ORDERS_STACK);
  return childRoutes(ordersRoute).map((r) => r.name);
};

const openOrderDetails = () => {
  act(() => ref.navigate(TAB_ROUTES.ORDERS_STACK));
  act(() => ref.navigate(COMMON_ROUTES.ORDER_DETAILS));
  expect(currentRouteName()).toBe(COMMON_ROUTES.ORDER_DETAILS);
  expect(ordersStackRouteNames()).toEqual([ORDERS_ROUTES.ORDERS, COMMON_ROUTES.ORDER_DETAILS]);
};

beforeEach(() => {
  mounts.share = 0;
  mounts.details = 0;
  tabNavigation = undefined;
  act(() => {
    renderer = create(
      <NavigationContainer ref={ref}>
        <Stack.Navigator>
          <Stack.Screen name={ROOT_ROUTES.APP} component={AppTabs} />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
});

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
});

describe('resetOrdersTab', () => {
  it('(a) does not mount a closed warm share link again', () => {
    openWarmLink(SHARE_LINK);
    expect(currentRouteName()).toBe(SHARE_ROUTES.SHARE_INVITE);
    act(() => ref.goBack());

    act(() => resetOrdersTab(getTabNavigation(), ORDERS_ROUTES.ORDERS));

    expect(mounts.share).toBe(1);
    expect(currentRouteName()).toBe(ORDERS_ROUTES.ORDERS);
  });

  it('(b) Back from Orders lands on Home after a closed share link', () => {
    openWarmLink(SHARE_LINK);
    act(() => ref.goBack());
    act(() => resetOrdersTab(getTabNavigation(), ORDERS_ROUTES.ORDERS));

    act(() => ref.goBack());

    expect(currentRouteName()).toBe(HOME_ROUTES.HOME);
    expect(mounts.share).toBe(1);
  });

  it('(c) resets a stacked Orders tab to the Orders list', () => {
    openOrderDetails();

    act(() => resetOrdersTab(getTabNavigation(), ORDERS_ROUTES.ORDERS));

    expect(ordersStackRouteNames()).toEqual([ORDERS_ROUTES.ORDERS]);
  });

  it('(d) resets a stacked Orders tab to the given root screen', () => {
    openOrderDetails();

    act(() => resetOrdersTab(getTabNavigation(), ONBOARDING_ROUTES.LOGIN));

    expect(ordersStackRouteNames()).toEqual([ONBOARDING_ROUTES.LOGIN]);
  });

  it('(e) does not mount a warm order-details link again', () => {
    openWarmLink(ORDER_DETAILS_LINK);
    expect(currentRouteName()).toBe(COMMON_ROUTES.ORDER_DETAILS);
    act(() => getTabNavigation().navigate(TAB_ROUTES.HOME_STACK));

    act(() => resetOrdersTab(getTabNavigation(), ORDERS_ROUTES.ORDERS));

    expect(ordersStackRouteNames()).toEqual([ORDERS_ROUTES.ORDERS]);
    expect(currentRouteName()).toBe(ORDERS_ROUTES.ORDERS);
    expect(mounts.details).toBe(1);
  });
});
