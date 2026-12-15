import Config from 'react-native-config';

import type { OlympiacosUser } from '../api/user';

/** Why the Olympiacos access policy isn't satisfied (web: Olympiacos/PolicyFailureReason.vb). */
export type OlympiacosPolicyFailure = 'NotLoggedIn' | 'TermsNotAccepted' | 'MissingCountry' | 'MissingCity';

/**
 * Port of the website's OlympiacosAccess.Evaluate(), same checks in the same order:
 * both Olympiacos consents accepted, then a country (locale), then a city. Null = satisfied.
 */
export const evaluateOlympiacosAccess = (user: OlympiacosUser | null | undefined): OlympiacosPolicyFailure | null => {
  if (!user) return 'NotLoggedIn';
  if (!user.olympiacosConsentTermsAndPrivacy || !user.olympiacosConsentEntryTerms) return 'TermsNotAccepted';
  if (!user.locale) return 'MissingCountry';
  if (user.city == null || user.city === '') return 'MissingCity';
  return null;
};

/**
 * Olympiacos onboarding page (terms, country, city), as the website's RedirectToTermsAcceptance builds it.
 * `returnUrl` is where the page sends the user afterwards; OlympiacosTermsModal treats arriving back
 * on the mini site as done.
 */
export const getOlympiacosTermsUrl = (userId: string, returnUrl: string): string =>
  `${Config.AUTH_ISSUER}/Account/OlympiacosTerms` +
  `?returnUrl=${encodeURIComponent(returnUrl)}` +
  `&userId=${encodeURIComponent(userId)}` +
  `&applicationId=${Config.OLYMPIACOS_APPLICATION_ID ?? ''}` +
  '&mandatory=true&siteapp=Olympiacos';
