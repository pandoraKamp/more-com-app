import { useT } from '@transifex/react';

import { useEventStore } from '@store';
import { CATEGORY_TILE_TITLES, KEYWORD_TITLES } from '../constants/search';

/**
 * The title shown in the ExploreScreen header: the selected keyword (search tile / hashtag / deeplink keyword)
 * or else the category name. Shared by ExploreHeader and the ExploreScreen screen_view, so analytics always
 * reports exactly what the user saw.
 */
const useExploreTitle = (categoryId: string): string => {
  const t = useT();
  const selectedKeyWord = useEventStore((state) => state.selectedKeyWord);
  const categoryName = useEventStore((state) => state.categories.byId[categoryId]?.name);

  return selectedKeyWord
    ? t(KEYWORD_TITLES[selectedKeyWord as keyof typeof KEYWORD_TITLES]) || t(selectedKeyWord)
    : t(CATEGORY_TILE_TITLES[categoryId as keyof typeof CATEGORY_TILE_TITLES]) || t(categoryName);
};

export default useExploreTitle;
