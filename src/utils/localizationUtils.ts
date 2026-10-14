import { ILanguage, tx } from '@transifex/native';
import { findBestLanguageTag, getLocales } from 'react-native-localize';

export const configureLocale = async (setSelectedLanguage: (langCode: ILanguage) => void) => {
  const locales = await tx.getLocales();

  let finalLocale: string;
  const locale = findBestLanguageTag(locales);
  finalLocale = locale ? locale.languageTag.substring(0, 2) : 'en';

  tx.setCurrentLocale(finalLocale);
  setSelectedLanguage({ code: finalLocale, name: '', localized_name: '', rtl: false });
};

export const configureLocaleSync = (): string => {
  const availableLocales = ['en', 'el', 'nl', 'bg', 'hr', 'pt', 'ro'];
  const locale = findBestLanguageTag(availableLocales.map((l) => l));
  return locale ? locale.languageTag.substring(0, 2) : 'en';
};

export const getUserLocale = (selectedLanguage: ILanguage) => {
  if (selectedLanguage.code !== '') {
    return selectedLanguage.code;
  }
  const deviceLocales = getLocales();

  return deviceLocales[0];
};
