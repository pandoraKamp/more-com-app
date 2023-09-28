import { IMemoryCache } from '@transifex/native';
import { MMKV } from 'react-native-mmkv';

export default class MemoryCache implements IMemoryCache {
  storage: MMKV;
  translationsByLocale: Record<string, Record<string, string>>;

  constructor() {
    this.translationsByLocale = {};
    this.storage = new MMKV();
  }

  /**
   * Store locale translations in cache
   *
   * @param {String} localeCode
   * @param {Object} translations - Object with translation key:value pairs
   * @param {String} translations[key] - Translation string
   */
  update(localeCode: string, translations: Record<string, string>) {
    const timestamp = Date.now();
    const prevTranslations = this.storage.getString(localeCode);

    if (!prevTranslations) {
      this.storage.set('timestamp', timestamp);
      this.storage.set(localeCode, JSON.stringify(translations));
      return;
    }

    const newTranslations = {
      ...JSON.parse(prevTranslations),
      ...translations,
    };

    this.storage.set('timestamp', timestamp);
    this.storage.set(localeCode, JSON.stringify(newTranslations));
  }

  /**
   * Get translations by locale from cache
   *
   * @param {String} localeCode
   * @returns {Object} translations
   * @returns {String} translations[key]
   */
  getTranslations(localeCode: string) {
    const prevTranslations = this.storage.getString(localeCode);

    if (!prevTranslations) {
      return '';
    }

    const translations = JSON.parse(prevTranslations);

    return translations;
  }

  /**
   * Check if locale has translations in cache
   *
   * @param {String} localeCode
   * @returns {Boolean}
   */
  hasTranslations(localeCode: string) {
    const prevTranslations = this.storage.getString(localeCode);

    if (!prevTranslations) {
      return false;
    }

    return true;
  }

  /**
   * Check if translations are stale and need refreshing
   *
   * @param {String} localeCode
   * @returns {Boolean}
   */
  isStale(localeCode: string): boolean {
    const timestamp = Date.now();
    const lastUpdated = this.storage.getNumber('timestamp');

    if (!lastUpdated || !this.hasTranslations(localeCode)) {
      return true;
    }

    const age = timestamp - lastUpdated;

    if (age > 3600000) {
      return true;
    }

    return false;
  }

  /**
   * Get translation by key. If key does not exist in cache,
   * return empty string
   *
   * @param {String} key
   * @param {String} localeCode
   * @returns {String} - translation or empty string
   */
  get(key: string, localeCode: string) {
    return this.getTranslations(localeCode)[key] || '';
  }
}
