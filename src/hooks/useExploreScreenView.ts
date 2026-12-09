import { useEffect, useRef } from 'react';
import { useIsFocused } from '@react-navigation/native';

import useExploreTitle from './useExploreTitle';
import { logAnalyticsScreenView } from '../helpers/analyticsHelper';
import { SEARCH_ROUTES } from '../constants/routes';

// Route params (deeplinks) are applied to the store just after focus, so the header title can change
// in the first moments; wait for it to settle before logging.
const TITLE_SETTLE_MS = 500;

/**
 * GA4 screen_view for ExploreScreen with the header title as screen_title, so reports can count visits
 * per Explore page (e.g. the Vodafone page). navigationTracking skips this route to avoid a duplicate.
 * Logged once per visit per title: a new title during the same visit (e.g. a deeplink while on Explore)
 * is a new page and is logged again.
 */
const useExploreScreenView = (categoryId: string) => {
  const isFocused = useIsFocused();
  const title = useExploreTitle(categoryId);
  const loggedTitlesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isFocused) {
      loggedTitlesRef.current.clear();
      return;
    }
    if (!title || loggedTitlesRef.current.has(title)) return;

    const timer = setTimeout(() => {
      loggedTitlesRef.current.add(title);
      logAnalyticsScreenView(SEARCH_ROUTES.EXPLORE_SCREEN, { screen_title: title });
    }, TITLE_SETTLE_MS);
    return () => clearTimeout(timer);
  }, [isFocused, title]);
};

export default useExploreScreenView;
