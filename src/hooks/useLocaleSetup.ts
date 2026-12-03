import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import * as RNLocalize from 'react-native-localize';
import { tx } from '@transifex/native';
import NetInfo from '@react-native-community/netinfo';

import { useUserStore } from '@store';
import { configureLocale, configureLocaleSync } from '@utils/localizationUtils';
import { countries } from '../constants/home';
import { AvailableCountries } from '../store/useUserStore';

export default function useLocaleSetup() {
  const { selectedCountry, selectedLanguage, setSelectedCountry, setSelectedLanguage } = useUserStore();
  const initialized = useRef(false);
  const translationsFetched = useRef(false);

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
      configureLocale(setSelectedLanguage)
        .then(() => { translationsFetched.current = true; })
        .catch(() => { /* will retry on reconnect */ });
    } else {
      translationsFetched.current = true;
    }
  }, []);

  // Retry fetching translations when connectivity is restored after a failed cold start
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected && !translationsFetched.current) {
        configureLocale(setSelectedLanguage)
          .then(() => { translationsFetched.current = true; })
          .catch(() => { /* will retry on next reconnect */ });
      }
    });
    return () => unsubscribe();
  }, [setSelectedLanguage]);

  // Pick up Transifex changes while the app stays alive in the background.
  // fetchTranslations is a no-op unless the cache is stale (see MemoryCache.isStale).
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const locale = tx.getCurrentLocale();
      if (nextAppState === 'active' && locale) {
        tx.fetchTranslations(locale).catch(() => { /* keep cached translations */ });
      }
    });
    return () => subscription.remove();
  }, []);

  // Sync locale whenever the user changes language
  useEffect(() => {
    if (selectedLanguage.code) {
      tx.setCurrentLocale(selectedLanguage.code);
    }
  }, [selectedLanguage.code]);
}
