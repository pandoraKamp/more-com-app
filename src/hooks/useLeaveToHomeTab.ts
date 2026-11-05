import { useCallback } from 'react';
import { CommonActions, useRoute } from '@react-navigation/native';

import { navigationRef } from '../helpers/navigationTracking';
import { buildLeaveToHomeState } from '../navigation/leaveToHomeState';
import { TAB_ROUTES } from '../constants/routes';

/** Leaves the current screen for the Home tab without remounting the tab navigator. */
export const useLeaveToHomeTab = (homeRouteNames: string[]) => {
  const { key } = useRoute();

  return useCallback(() => {
    if (!navigationRef.isReady()) return;
    navigationRef.dispatch(CommonActions.navigate({ name: TAB_ROUTES.HOME_STACK }));
    navigationRef.dispatch(
      CommonActions.reset(buildLeaveToHomeState(navigationRef.getRootState(), key, homeRouteNames)),
    );
  }, [key, homeRouteNames]);
};
