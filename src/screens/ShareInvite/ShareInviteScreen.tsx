import React, { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { Host } from 'react-native-portalize';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';

import { useAuthStore } from '@store';
import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import ErrorScreen from '@components/errorHandling/ErrorScreen';
import LoaderOverlay from '@components/LoaderOverlay';
import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import LinkOrderBackground from '../LinkOrder/LinkOrderBackground';
import ShareInviteCard from './ShareInviteCard';
import ShareInviteNotice from './ShareInviteNotice';
import { useShareInvite, useShareSignOut } from './useShareInvite';

import { navigationRef } from '../../helpers/navigationTracking';
import { buildOpenSharedOrderState } from '../../navigation/sharedOrderState';
import { useShareInviteStore } from '../../store/useShareInviteStore';
import { ORDERS_ROUTES, TAB_ROUTES } from '../../constants/routes';
import { Theme } from '@theme';
import type { InviteState, ShareInvite } from '../../types/ticketShares';

const signInImage = require('../../../assets/images/login_3d.png');
const ticketsImage = require('../../../assets/images/orders_3d.png');
const loaderAnimation = require('../../../assets/animations/loader.json');

// The prototype's accept page starts 153 below the status bar (`.a-accept` padding-top).
const PAGE_TOP = 153;

type ScreenView = InviteState | 'loading' | 'error';
type PageView = 'loading' | 'canAccept' | 'guest' | 'otherAccount';
type NoticeKind = 'owner' | 'inactive';

const isNoticeView = (view: ScreenView): view is NoticeKind => view === 'owner' || view === 'inactive';
const isPageView = (view: ScreenView): view is PageView => view !== 'error' && !isNoticeView(view);

const SignInSheet = forwardRef<BottomSheetRef, { onSignIn: () => void }>(({ onSignIn }, ref) => {
  const t = useT();
  return (
    <BottomSheet ref={ref} titleAlign="center" enableDynamicSizing>
      <Image source={signInImage} resizeMode="contain" style={styles.signInImage} />
      <Spacer spacing={16} />
      <Text style={styles.signInTitle}>{t('Sign in or create an account to accept the tickets.')}</Text>
      <Spacer spacing={16} />
      <PrimaryButton primaryLabel={t('Sign in')} onPress={onSignIn} />
    </BottomSheet>
  );
});

type AlmostThereProps = { invite: ShareInvite | null; onSignOut: () => void };

const AlmostThereSheet = forwardRef<BottomSheetRef, AlmostThereProps>(({ invite, onSignOut }, ref) => {
  const t = useT();
  const text = t(
    'You’re signed in as {me}. {name} sent these tickets to {masked}. Sign out, then sign in with that email to accept them.',
    { me: invite?.me ?? '', name: invite?.senderName ?? '', masked: invite?.maskedEmail ?? '' },
  );
  return (
    <ShareInviteNotice
      ref={ref}
      title={t('Almost there')}
      text={text}
      buttonLabel={t('Sign out')}
      onPress={onSignOut}
    />
  );
});

type InvitePageProps = {
  view: PageView;
  invite: ShareInvite | null;
  accepting: boolean;
  acceptError: boolean;
  onPrimary: () => void;
  onHome: () => void;
};

const InvitePage = ({ view, invite, accepting, acceptError, onPrimary, onHome }: InvitePageProps) => {
  const t = useT();
  const { top, bottom } = useSafeAreaInsets();
  const name = invite?.senderName ?? '';
  const primaryLabel = view === 'guest' ? t('Sign in to accept') : t('Accept');

  return (
    <View style={styles.root}>
      <LinkOrderBackground />
      <View style={[styles.page, { paddingTop: top + PAGE_TOP, paddingBottom: bottom }]}>
        {view === 'loading' || !invite ? (
          <LottieView source={loaderAnimation} autoPlay loop style={styles.lottie} />
        ) : (
          <>
            <Image source={ticketsImage} resizeMode="contain" style={styles.ticketsImage} />
            <Spacer spacing={8} />
            <Text style={styles.title}>{t('Tickets shared with you')}</Text>
            <Spacer spacing={8} />
            <Text style={styles.subtitle}>
              {view === 'guest'
                ? t('{name} shared these tickets with you. Sign in or create an account to accept them.', { name })
                : t('{name} shared these tickets with you. Once you accept, you’ll find them in your orders.', {
                    name,
                  })}
            </Text>
            <Spacer spacing={24} />
            <ShareInviteCard event={invite.event} ticketCount={invite.ticketCount} />
            <Spacer spacing={27} />
            <PrimaryButton
              primaryLabel={primaryLabel}
              onPress={onPrimary}
              isLoading={accepting}
              isDisabled={accepting}
            />
            {acceptError ? <Text style={styles.errorText}>{t('Something went wrong. Please try again.')}</Text> : null}
          </>
        )}
        <Spacer spacing={16} />
        <SecondaryButton label={t('Back to homepage')} onPress={onHome} outline isDisabled={accepting} />
      </View>
    </View>
  );
};

// The route has no back gesture or tab bar, so the error state needs its own way out, as LinkOrderError has.
const InviteError = ({ onTryAgain, onHome }: { onTryAgain: () => void; onHome: () => void }) => {
  const t = useT();
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <ErrorScreen
        onPressTryAgain={onTryAgain}
        label={t('Try again')}
        title={t('Oops! Something went wrong.')}
        subtitle={t('Try again in a few seconds or check your connection.')}
        background={<LinkOrderBackground />}
      />
      <View style={[styles.homeButton, { bottom: bottom + 16 }]}>
        <SecondaryButton label={t('Back to homepage')} onPress={onHome} outline />
      </View>
    </View>
  );
};

/**
 * Leaving the screen, once. `doneRef` is set by the first exit and by `beforeRemove` (Android Back), because a sheet's
 * `onClose` also fires when the sheet unmounts with the screen, and a `goBack()` from a removed screen pops whatever
 * route is now on top. Only the notice's `onClose` leaves after a notice button, so the screen goes back once.
 */
const useInviteExit = () => {
  const navigation = useNavigation();
  const doneRef = useRef(false);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', () => {
        doneRef.current = true;
      }),
    [navigation],
  );

  const leave = useCallback((): boolean => {
    if (doneRef.current) return false;
    doneRef.current = true;
    navigation.goBack();
    return true;
  }, [navigation]);

  const openSharedOrder = useCallback(
    (shareId: string) => {
      if (!leave()) return;
      if (navigationRef.isReady()) {
        navigationRef.dispatch(CommonActions.navigate({ name: TAB_ROUTES.ORDERS_STACK }));
        navigationRef.dispatch(CommonActions.reset(buildOpenSharedOrderState(navigationRef.getRootState(), shareId)));
      }
      useShareInviteStore.getState().clearToken();
    },
    [leave],
  );

  const goToOrders = useCallback(() => {
    if (!leave() || !navigationRef.isReady()) return;
    navigationRef.dispatch(
      CommonActions.navigate({ name: TAB_ROUTES.ORDERS_STACK, params: { screen: ORDERS_ROUTES.ORDERS } }),
    );
  }, [leave]);

  return { doneRef, leave, openSharedOrder, goToOrders };
};

type InviteExit = ReturnType<typeof useInviteExit>;

/** Drives the notice: a button records its intent and hides the sheet; the sheet's `onClose` then leaves. */
const useInviteNotice = (view: ScreenView, exit: InviteExit) => {
  const noticeRef = useRef<BottomSheetRef>(null);
  const shownRef = useRef(false);
  const quietCloseRef = useRef(false);
  const intentRef = useRef<'orders' | null>(null);
  const [kind, setKind] = useState<NoticeKind>('inactive');
  const { doneRef, leave, goToOrders } = exit;

  useEffect(() => {
    if (isNoticeView(view)) {
      if (doneRef.current) return;
      setKind(view);
      shownRef.current = true;
      noticeRef.current?.show();
    } else if (shownRef.current) {
      // A new token while the notice shows: hide it without leaving the screen.
      quietCloseRef.current = true;
      intentRef.current = null;
      noticeRef.current?.hide();
    }
  }, [view, doneRef]);

  const onPress = useCallback(() => {
    intentRef.current = kind === 'owner' ? 'orders' : null;
    noticeRef.current?.hide();
  }, [kind]);

  const onClose = useCallback(() => {
    shownRef.current = false;
    const intent = intentRef.current;
    intentRef.current = null;
    if (quietCloseRef.current) {
      quietCloseRef.current = false;
      return;
    }
    if (intent === 'orders') goToOrders();
    else leave();
  }, [goToOrders, leave]);

  return { noticeRef, kind, onPress, onClose };
};

const InviteNotice = ({ notice }: { notice: ReturnType<typeof useInviteNotice> }) => {
  const t = useT();
  const isOwner = notice.kind === 'owner';

  return (
    <ShareInviteNotice
      ref={notice.noticeRef}
      title={isOwner ? t('This link is for someone else') : t('This link is no longer active')}
      text={
        isOwner
          ? t('You shared these tickets with someone else. You can manage the share from your order.')
          : t(
              'The tickets may have already been accepted, the share may have been cancelled, or the event may have ended.',
            )
      }
      buttonLabel={isOwner ? t('Go to my orders') : t('Browse events')}
      onPress={notice.onPress}
      onClose={notice.onClose}
    />
  );
};

const usePromptSheets = (view: ScreenView, doneRef: InviteExit['doneRef']) => {
  const signInRef = useRef<BottomSheetRef>(null);
  const almostRef = useRef<BottomSheetRef>(null);
  const login = useAuthStore((s) => s.login);
  const [signingIn, setSigningIn] = useState(false);
  const { signingOut, signOut } = useShareSignOut();

  useEffect(() => {
    const canShow = !doneRef.current;
    if (view === 'guest' && canShow) signInRef.current?.show();
    else signInRef.current?.hide();
    if (view === 'otherAccount' && canShow) almostRef.current?.show();
    else almostRef.current?.hide();
  }, [view, doneRef]);

  const handleSignIn = useCallback(async () => {
    signInRef.current?.hide();
    setSigningIn(true);
    const result = await login();
    setSigningIn(false);
    if (!result && !doneRef.current) signInRef.current?.show();
  }, [login, doneRef]);

  // Hide "Almost there" first: gorhom would restore a minimized sheet, with the old address, after the next one closes.
  const handleSignOut = useCallback(() => {
    almostRef.current?.hide();
    signOut();
  }, [signOut]);

  const showPrompt = useCallback(() => {
    (view === 'guest' ? signInRef : almostRef).current?.show();
  }, [view]);

  return { signInRef, almostRef, busy: signingIn || signingOut, handleSignIn, handleSignOut, showPrompt };
};

const ShareInviteContent = () => {
  const { phase, invite, accepting, acceptError, reload, accept } = useShareInvite();
  const view: ScreenView = phase === 'ready' ? invite?.state ?? 'loading' : phase;
  const exit = useInviteExit();
  const notice = useInviteNotice(view, exit);
  const prompts = usePromptSheets(view, exit.doneRef);
  const { openSharedOrder } = exit;

  const handleAccept = useCallback(async () => {
    const shareId = await accept();
    if (shareId) openSharedOrder(shareId);
  }, [accept, openSharedOrder]);

  const onPrimary = view === 'canAccept' ? handleAccept : prompts.showPrompt;

  return (
    <>
      {view === 'error' ? <InviteError onTryAgain={reload} onHome={exit.leave} /> : null}
      {isPageView(view) ? (
        <InvitePage
          view={view}
          invite={invite}
          accepting={accepting}
          acceptError={acceptError}
          onPrimary={onPrimary}
          onHome={exit.leave}
        />
      ) : null}
      <SignInSheet ref={prompts.signInRef} onSignIn={prompts.handleSignIn} />
      <AlmostThereSheet ref={prompts.almostRef} invite={invite} onSignOut={prompts.handleSignOut} />
      <InviteNotice notice={notice} />
      <LoaderOverlay visible={prompts.busy} />
    </>
  );
};

// Its own sheet host: the app's pair sits above the navigator, under this transparent modal on iOS.
const ShareInviteScreen = () => (
  <BottomSheetModalProvider>
    <Host>
      <ShareInviteContent />
    </Host>
  </BottomSheetModalProvider>
);

const styles = StyleSheet.create({
  // Opaque, as the SVG's own white base is: Android's gesture handler passes taps through a ViewGroup with no
  // background, and this page sits in a transparent modal over Home's pressables.
  root: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
  page: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  ticketsImage: { width: 84, height: 84 },
  lottie: {
    width: 40,
    height: 40,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
  errorText: {
    marginTop: 8,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.red[500],
    textAlign: 'center',
  },
  signInImage: { width: 96, height: 96 },
  signInTitle: {
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
    lineHeight: 22,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
  homeButton: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
});

export default ShareInviteScreen;
