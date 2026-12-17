import { useCallback } from 'react';
import { Platform, Share } from 'react-native';
import Config from 'react-native-config';

/**
 * Share action for a details page (event, artist, venue): its page path (from currentUrl /
 * deeplink) on the public site. Returns undefined when the path isn't known, which hides the
 * share button.
 */
export const useDetailsShare = (pagePath: string | null, title: string | undefined) => {
  const link = pagePath ? `${Config.BASE_URL_HOME_API}${pagePath}` : null;

  const share = useCallback(async () => {
    if (!link) return;
    // Android ignores `url`, so the link goes in the message. On iOS only the url is passed:
    // with a message too, "Copy" copies just the message (the title), and link previews already
    // show the page title.
    const content = Platform.OS === 'android' ? { message: title ? `${title}\n\n${link}` : link } : { url: link };
    try {
      await Share.share(content);
    } catch {
      // Dismissed or unavailable: nothing to do.
    }
  }, [link, title]);

  return link ? share : undefined;
};
