import { ILanguage, tx } from '@transifex/native';
import { findBestLanguageTag, getLocales } from 'react-native-localize';

export const configureLocale = async (setSelectedLanguage: (langCode: ILanguage) => void) => {
  const locales = await tx.getLocales();
  const locale = findBestLanguageTag(locales);
  const finalLocale = locale ? locale.languageTag.substring(0, 2) : 'en_US';
  tx.setCurrentLocale(finalLocale);
  setSelectedLanguage({ code: finalLocale, name: '', localized_name: '', rtl: false });
};

export const getUserLocale = (selectedLanguage: ILanguage) => {
  if (selectedLanguage.code !== '') {
    return selectedLanguage.code;
  }
  const deviceLocales = getLocales();

  return deviceLocales[0];
};
