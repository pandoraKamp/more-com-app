import { IMemoryCache } from '@transifex/native';
import { MMKV } from 'react-native-mmkv';

const STALE_AFTER_MS = 3600000;

const timestampKey = (localeCode: string) => `timestamp:${localeCode}`;

export default class MemoryCache implements IMemoryCache {
  storage: MMKV;
  translationsByLocale: Record<string, Record<string, string>>;
  // Locales fetched from CDS during this app session. The persisted MMKV copy is only
  // a fallback for instant/offline rendering, so it is always refreshed once per launch.
  fetchedThisSession: Set<string>;

  constructor() {
    this.translationsByLocale = {};
    this.storage = new MMKV();
    this.fetchedThisSession = new Set();
  }

  /**
   * Store locale translations in cache
   *
   * @param {String} localeCode
   * @param {Object} translations - Object with translation key:value pairs
   * @param {String} translations[key] - Translation string
   */
  update(localeCode: string, translations: Record<string, string>) {
    const prevTranslations = this.storage.getString(localeCode);

    const newTranslations = prevTranslations
      ? { ...JSON.parse(prevTranslations), ...translations }
      : translations;

    this.storage.set(localeCode, JSON.stringify(newTranslations));
    this.storage.set(timestampKey(localeCode), Date.now());
    this.fetchedThisSession.add(localeCode);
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
   * Check if translations are stale and need refreshing: not yet fetched in this
   * app session, or last fetched more than an hour ago
   *
   * @param {String} localeCode
   * @returns {Boolean}
   */
  isStale(localeCode: string): boolean {
    if (!this.fetchedThisSession.has(localeCode) || !this.hasTranslations(localeCode)) {
      return true;
    }

    const lastUpdated = this.storage.getNumber(timestampKey(localeCode));

    if (!lastUpdated) {
      return true;
    }

    return Date.now() - lastUpdated > STALE_AFTER_MS;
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
