import { getLocales } from 'react-native-localize';

// Needs to be language first, country second
export const chooseLocale = (translations: string[]): string => {
  const deviceLocales = getLocales().map((l) => l.languageTag.replace('-', '_'));

  // Absolute match
  let locale = translations.find((t) => deviceLocales.includes(t));

  // Language match
  if (!locale) {
    locale = translations.find((t) => deviceLocales.includes(t.slice(0, 2)));
  }

  // Country match
  if (!locale) {
    locale = translations.find((t) => deviceLocales.includes(t.slice(3, 5)));
  }

  return locale ?? translations[0];
};
