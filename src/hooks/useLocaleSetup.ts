import { useEffect, useRef } from 'react';
import * as RNLocalize from 'react-native-localize';
import { tx } from '@transifex/native';

import { useUserStore } from '@store';
import { configureLocale, configureLocaleSync } from '@utils/localizationUtils';
import { countries } from '../constants/home';
import { AvailableCountries } from '../store/useUserStore';

export default function useLocaleSetup() {
  const { selectedCountry, selectedLanguage, setSelectedCountry, setSelectedLanguage } = useUserStore();
  const initialized = useRef(false);

  // One-time: detect country and initialize locale
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    let country: AvailableCountries = selectedCountry;
    if (!country || country === 'GR') {
      const userCountry = RNLocalize.getCountry();
      const detected = countries.find((c) => c.countryCode === userCountry);
      country = (detected?.countryCode as AvailableCountries) || 'GR';
      if (country !== selectedCountry) setSelectedCountry(country);
    }

    if (!selectedLanguage.code || selectedLanguage.code === '') {
      // Set locale synchronously first to prevent English flash
      const locale = configureLocaleSync();
      tx.setCurrentLocale(locale);
      setSelectedLanguage({ code: locale, name: '', localized_name: '', rtl: false });
      // Then fetch full locale data asynchronously
      configureLocale(setSelectedLanguage);
    }
  }, []);

  // Sync locale whenever the user changes language
  useEffect(() => {
    if (selectedLanguage.code) {
      tx.setCurrentLocale(selectedLanguage.code);
    }
  }, [selectedLanguage.code]);
}
