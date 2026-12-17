import { useCallback, useEffect, useRef, useState } from 'react';
import Config from 'react-native-config';
import { useQuery } from '@tanstack/react-query';

import { useAuthStore, useUserStore } from '@store';
import { BottomSheetRef } from '@components/BottomSheet';

import { fetchOlympiacosUser } from '../../../api/user';
import { evaluateOlympiacosAccess, getOlympiacosTermsUrl } from '../../../helpers/olympiacosAccess';
import { PRODUCER_ID_OLYMPIACOS } from '../../../types/reservation';
import type { MappedEventContent, MappedEventDate } from '../../../types/eventDetails';

/**
 * Olympiacos sports events require a signed-in, onboarded user, like the website's OlympiacosAccess
 * policy (EventV2 / MoreAppEventV2 masters): any play by the Olympiacos producer with play type Sports.
 * Same producer + 'sports' check the reservation flow uses (ReservationLoginPrompt).
 */
export const isOlympiacosSportsEvent = (content: MappedEventContent | null, dates: MappedEventDate[]): boolean =>
  content?.category?.toLowerCase() === 'sports' && dates.some((d) => Number(d.producerId) === PRODUCER_ID_OLYMPIACOS);

type Options = {
  content: MappedEventContent | null;
  dates: MappedEventDate[];
  /** The page has finished loading (content + dates are this event's). */
  ready: boolean;
  /** This event's page path (e.g. /gr-el/tickets/sports/<slug>/), the terms page's return target */
  eventPath: string | null;
};

/**
 * Olympiacos access gate, mirroring the website:
 * - signed out → sign-in prompt (web SitePolicyPrompt, NotLoggedIn)
 * - signed in, but terms / country / city missing → Olympiacos onboarding page
 *   (web OlympiacosAccess.RedirectToTermsAcceptance), shown in OlympiacosTermsModal
 * Both open as soon as the event has loaded and again on every buy attempt (`requireAccess`).
 * The signed-in check needs OLYMPIACOS_APPLICATION_ID; without it, payment is still blocked
 * server-side (70001 → ReservationOlympiacosAccessSheet).
 */
export const useOlympiacosAccess = ({ content, dates, ready, eventPath }: Options) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useUserStore((state) => state.user?.id);
  const promptRef = useRef<BottomSheetRef>(null);
  const [termsUrl, setTermsUrl] = useState<string | null>(null);

  const isOlympiacos = ready && isOlympiacosSportsEvent(content, dates);
  const canCheckTerms = isOlympiacos && isAuthenticated && !!userId && !!Config.OLYMPIACOS_APPLICATION_ID;

  const { data: olympiacosUser, refetch } = useQuery({
    queryKey: ['olympiacosUser', userId],
    queryFn: fetchOlympiacosUser,
    enabled: canCheckTerms,
    // Always re-check on a new event page: the terms may have been accepted elsewhere
    staleTime: 0,
  });

  const needsSignIn = isOlympiacos && !isAuthenticated;
  // undefined while loading / not checkable: don't block (the server still guards payment)
  const needsTerms = canCheckTerms && olympiacosUser !== undefined && evaluateOlympiacosAccess(olympiacosUser) !== null;

  const openTerms = useCallback(() => {
    if (!userId) return;
    const returnUrl = `${Config.MINI_SITE_URL}${eventPath ?? '/'}`;
    setTermsUrl(getOlympiacosTermsUrl(userId, returnUrl));
  }, [userId, eventPath]);

  // Once per page each, like the web prompt's autoOpen / the server redirect on load
  const signInShown = useRef(false);
  useEffect(() => {
    if (!needsSignIn || signInShown.current) return;
    signInShown.current = true;
    promptRef.current?.show();
  }, [needsSignIn]);

  const termsShown = useRef(false);
  useEffect(() => {
    if (!needsTerms || termsShown.current) return;
    termsShown.current = true;
    openTerms();
  }, [needsTerms, openTerms]);

  // Signed in meanwhile (e.g. from the prompt): the sign-in prompt has nothing left to block
  useEffect(() => {
    if (isAuthenticated) promptRef.current?.hide();
  }, [isAuthenticated]);

  /** True if the user may continue; otherwise shows the sign-in prompt or the terms page. */
  const requireAccess = useCallback(() => {
    if (needsSignIn) {
      promptRef.current?.show();
      return false;
    }
    if (needsTerms) {
      openTerms();
      return false;
    }
    return true;
  }, [needsSignIn, needsTerms, openTerms]);

  /** The onboarding page returned to the mini site: close it and re-check the user. */
  const onTermsComplete = useCallback(() => {
    setTermsUrl(null);
    refetch();
  }, [refetch]);

  return { promptRef, requireAccess, termsUrl, onTermsComplete };
};
