import { Dispatch, MutableRefObject, SetStateAction, useCallback, useEffect, useRef, useState } from 'react';
import CookieManager from '@react-native-cookies/cookies';
import { useQueryClient } from '@tanstack/react-query';

import { deleteFcmToken } from '@api';
import { useAuthStore, useEventStore, useNotificationsStore, useOrdersStore, useUserStore } from '@store';
import { ShareApiError, acceptInvite, getInvite } from '../../api/ticketShares';
import { acceptFailureAction } from '../../helpers/ticketShareRules';
import { useShareInviteStore } from '../../store/useShareInviteStore';
import type { ShareInvite } from '../../types/ticketShares';

export type InvitePhase = 'loading' | 'ready' | 'error';

type Setter<T> = Dispatch<SetStateAction<T>>;

const INACTIVE_INVITE: ShareInvite = {
  state: 'inactive',
  senderName: '',
  event: null,
  ticketCount: 0,
  inviteKey: null,
  me: null,
  maskedEmail: null,
};

const failureAction = (error: unknown) =>
  error instanceof ShareApiError ? acceptFailureAction(error.status, error.code) : 'error';

/**
 * Loads the invite for the stored token. It reloads when the token or the sign-in state changes, and when `loadCount`
 * moves. A token the hook froze on (after an accept) is left alone until a different token arrives.
 */
const useInviteLoad = (
  token: string | null,
  loadCount: number,
  frozenTokenRef: MutableRefObject<string | null>,
  setPhase: Setter<InvitePhase>,
  setInvite: Setter<ShareInvite | null>,
  setAcceptError: Setter<boolean>,
) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    const frozenToken = frozenTokenRef.current;
    if (frozenToken !== null && (token === null || token === frozenToken)) return undefined;
    frozenTokenRef.current = null;
    setAcceptError(false);
    if (!token) {
      setInvite(INACTIVE_INVITE);
      setPhase('ready');
      return undefined;
    }
    let cancelled = false;
    setPhase('loading');
    getInvite(token)
      .then((next) => {
        if (cancelled) return;
        setInvite(next);
        setPhase('ready');
      })
      .catch(() => {
        if (!cancelled) setPhase('error');
      });
    return () => {
      cancelled = true;
    };
  }, [token, isAuthenticated, loadCount, frozenTokenRef, setPhase, setInvite, setAcceptError]);
};

/** Reacts to a failed accept: the invite turns inactive, reloads, or raises `acceptError`. */
const useAcceptFailure = (
  reload: () => void,
  setPhase: Setter<InvitePhase>,
  setInvite: Setter<ShareInvite | null>,
  setAcceptError: Setter<boolean>,
) =>
  useCallback(
    (error: unknown) => {
      const action = failureAction(error);
      if (action === 'inactive') {
        setInvite(INACTIVE_INVITE);
        setPhase('ready');
      } else if (action === 'reload') {
        reload();
      } else {
        setAcceptError(true);
      }
    },
    [reload, setInvite, setPhase, setAcceptError],
  );

/** Accepts the invite; a failed accept goes through `useAcceptFailure`. */
const useInviteAccept = (
  token: string | null,
  invite: ShareInvite | null,
  reload: () => void,
  frozenTokenRef: MutableRefObject<string | null>,
  setPhase: Setter<InvitePhase>,
  setInvite: Setter<ShareInvite | null>,
  setAcceptError: Setter<boolean>,
) => {
  const [accepting, setAccepting] = useState(false);

  const handleFailure = useAcceptFailure(reload, setPhase, setInvite, setAcceptError);

  /** Resolves to the shareId once accepted, or null when the answer no longer applies or the accept failed. */
  const accept = useCallback(async (): Promise<string | null> => {
    const startToken = token;
    const inviteKey = invite?.inviteKey ?? null;
    if (!startToken || !inviteKey) {
      reload();
      return null;
    }
    const isCurrent = () => useShareInviteStore.getState().token === startToken;
    setAccepting(true);
    setAcceptError(false);
    try {
      const shareId = await acceptInvite(startToken, inviteKey);
      if (!isCurrent()) return null;
      frozenTokenRef.current = startToken;
      return shareId;
    } catch (error) {
      if (isCurrent()) handleFailure(error);
      return null;
    } finally {
      setAccepting(false);
    }
  }, [token, invite, reload, handleFailure, frozenTokenRef, setAcceptError]);

  return { accepting, accept };
};

/**
 * Loads the invite for the stored token and accepts it. After a successful accept the hook freezes on that token, so
 * clearing the token does not turn the leaving screen into the inactive notice; a different token unfreezes it.
 */
export const useShareInvite = () => {
  const token = useShareInviteStore((s) => s.token);
  const [phase, setPhase] = useState<InvitePhase>('loading');
  const [invite, setInvite] = useState<ShareInvite | null>(null);
  const [acceptError, setAcceptError] = useState(false);
  const [loadCount, setLoadCount] = useState(0);
  const frozenTokenRef = useRef<string | null>(null);

  const reload = useCallback(() => setLoadCount((count) => count + 1), []);

  useInviteLoad(token, loadCount, frozenTokenRef, setPhase, setInvite, setAcceptError);
  const { accepting, accept } = useInviteAccept(
    token,
    invite,
    reload,
    frozenTokenRef,
    setPhase,
    setInvite,
    setAcceptError,
  );

  return { phase, invite, accepting, acceptError, reload, accept };
};

/** The Profile sign-out sequence (`SignOutButton`) without its confirm step. */
export const useShareSignOut = () => {
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = useCallback(async () => {
    setSigningOut(true);
    const userId = useUserStore.getState().user?.id;
    const { fcmToken, setNotificationId } = useNotificationsStore.getState();
    if (userId && fcmToken) {
      try {
        await deleteFcmToken({ userId, fcmToken });
      } catch (_) {
        // As in SignOutButton: a stale FCM token must not block the sign-out.
      }
    }
    await useAuthStore.getState().logout();
    try {
      await CookieManager.clearAll(true);
    } catch (_) {
      // As in SignOutButton: cookies that fail to clear must not block the sign-out.
    }
    queryClient.clear();
    useUserStore.getState().resetUserStore();
    // The store types notificationId as string, yet it starts as null and SignOutButton clears it with undefined.
    setNotificationId(undefined as unknown as string);
    useEventStore.getState().resetFavourites();
    useOrdersStore.getState().clearUserData();
    setSigningOut(false);
  }, [queryClient]);

  return { signingOut, signOut };
};
