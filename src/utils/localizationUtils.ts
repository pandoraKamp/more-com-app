import { ILanguage, tx } from '@transifex/native';
import { findBestLanguageTag, getLocales, getCountry } from 'react-native-localize';

export const configureLocale = async (setSelectedLanguage: (langCode: ILanguage) => void) => {
  const locales = await tx.getLocales();
  const userCountry = getCountry();

  // Check if user is in Greece and set Greek as default
  let finalLocale: string;
  if (userCountry === 'GR') {
    finalLocale = 'el'; 
  } else {
    const locale = findBestLanguageTag(locales);
    finalLocale = locale ? locale.languageTag.substring(0, 2) : 'en';
  }

  await tx.setCurrentLocale(finalLocale);

  // Fetch the full language object with localized_name
  const languages = await tx.getLanguages();
  const selectedLang = languages.find((lang) => lang.code === finalLocale);

  if (selectedLang) {
    setSelectedLanguage(selectedLang);
  } else {
    // Fallback if language not found
    setSelectedLanguage({ code: finalLocale, name: '', localized_name: '', rtl: false });
  }
};

export const getUserLocale = (selectedLanguage: ILanguage) => {
  if (selectedLanguage.code !== '') {
    return selectedLanguage.code;
  }
  const deviceLocales = getLocales();

  return deviceLocales[0];
};
