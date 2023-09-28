import { getLocales } from 'react-native-localize';

// Needs to be language first, country second
export const chooseLocale = (translations: string[]): string => {
  const deviceLocales = getLocales().map((l) => l.languageTag.replace('-', '_'));

  // Absolute match
  let locale = translations.find((t) => deviceLocales.includes(t));

  // Language match
  if (!locale) {
    const deviceLanguages = getLocales().map((l) => l.languageCode);

    locale = translations.find((t) => deviceLanguages.includes(t.slice(0, 2)));
  }

  // Country match
  if (!locale) {
    const deviceCountries = getLocales().map((l) => l.countryCode);

    locale = translations.find((t) => deviceCountries.includes(t.slice(3, 5)));
  }

  return locale ?? translations[0];
};

export const getUserLocale = () => {
  const deviceLocales = getLocales();

  return deviceLocales[0];
};
