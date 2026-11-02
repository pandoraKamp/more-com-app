import { Linking } from 'react-native';

export const INITIAL_URL_TIMEOUT_MS = 2000;

// React Navigation's default getInitialURL gives up after 150 ms, which drops launch URLs on a signed-in Android
// cold start (measured at 284 ms). The timeout still guards facebook/react-native#25675, where the call never
// resolves. See docs/knowledge/concerns/signed-in-cold-start-drops-deep-links.md.
export const getInitialURLWithTimeout = (timeoutMs = INITIAL_URL_TIMEOUT_MS): Promise<string | null | undefined> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), timeoutMs);
  });
  const initialUrl = Linking.getInitialURL().catch(() => undefined);

  return Promise.race([initialUrl, timeout]).finally(() => clearTimeout(timer));
};
