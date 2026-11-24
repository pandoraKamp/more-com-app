import { CommonActions } from '@react-navigation/native';
import type { NavigationProp, ParamListBase } from '@react-navigation/native';

import { TAB_ROUTES } from '../constants/routes';

/**
 * Resets the Orders tab's stack to `[rootScreen]` and focuses the Orders tab.
 *
 * The navigate comes first so the tab router focuses Orders and records it in its history (with the default
 * `backBehavior: 'firstRoute'`, Back from Orders lands on Home) and drops the Orders route's own deep-link params,
 * whose `params.state` would otherwise win over the reset. The reset then spreads the full tab state, `stale: false`
 * included: a partial state makes React Navigation rehydrate the tabs from the App route's params, which replays the
 * last warm deep link (for example a closed share invite) in its tab.
 */
export const resetOrdersTab = (navigation: NavigationProp<ParamListBase>, rootScreen: string): void => {
  navigation.navigate(TAB_ROUTES.ORDERS_STACK);
  const tabState = navigation.getState();
  navigation.dispatch(
    CommonActions.reset({
      ...tabState,
      routes: tabState.routes.map((route) =>
        route.name === TAB_ROUTES.ORDERS_STACK
          ? { ...route, state: { index: 0, routes: [{ name: rootScreen }] } }
          : route,
      ),
    }),
  );
};
