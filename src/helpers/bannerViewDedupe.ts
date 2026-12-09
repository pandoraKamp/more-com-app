import { AppState, AppStateStatus } from 'react-native';

// Same as the GA4 session timeout: coming back after this long starts a new session, and banners count again
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

const loggedBannerViews = new Set<string>();
let backgroundedAt: number | null = null;

AppState.addEventListener('change', (state: AppStateStatus) => {
  if (state === 'background') {
    backgroundedAt = Date.now();
  } else if (state === 'active') {
    if (backgroundedAt !== null && Date.now() - backgroundedAt >= SESSION_TIMEOUT_MS) {
      loggedBannerViews.clear();
    }
    backgroundedAt = null;
  }
});

/**
 * True the first time a banner is seen in a section during the current session, false after that.
 * Components keep their own "already logged" set only while mounted, but Home sections unmount when scrolled
 * away (SectionList windowing) or refreshed, so without this the same banner was logged again and again
 * (up to 20× per session), which pushed the BigQuery export over its daily limit.
 */
export const shouldLogBannerView = (sectionName: string, bannerName: string): boolean => {
  const key = `${sectionName}|${bannerName}`;
  if (loggedBannerViews.has(key)) return false;
  loggedBannerViews.add(key);
  return true;
};

// Tests only
export const resetBannerViewDedupe = () => loggedBannerViews.clear();
