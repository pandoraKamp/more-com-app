import { ILanguage, tx } from '@transifex/native';
import { findBestLanguageTag, getLocales, getCountry } from 'react-native-localize';

export const configureLocale = async (
  setSelectedLanguage: (langCode: ILanguage) => void,
  selectedCountry?: string
) => {
  const locales = await tx.getLocales();
  const userCountry = getCountry();

  // Check if user is in Greece (either by device country or selected country in app) and set Greek as default
  let finalLocale: string;
  if (userCountry === 'GR' || selectedCountry === 'GR') {
    finalLocale = 'el';
  } else {
    const locale = findBestLanguageTag(locales);
    finalLocale = locale ? locale.languageTag.substring(0, 2) : 'en';
  }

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
