import { useState } from 'react';

import { useUserStore } from '@store';
import { getUrlPath } from '../../../utils/eventUrlHelpers';

/**
 * Path of the URL the caller set (currentUrl) when this details screen opened, e.g.
 * /gr-el/artists/<slug>/. Read once on mount, since screens opened later overwrite it.
 */
export const useEntryUrlPath = () => {
  const [path] = useState(() => getUrlPath(useUserStore.getState().currentUrl));
  return path;
};
