import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { CommonActions, RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { logScreenView } from '../../helpers/breadcrumbs';
import ErrorScreen from '@components/errorHandling/ErrorScreen';
import LoaderOverlay from '@components/LoaderOverlay';
import SecondaryButton from '@components/buttons/SecondaryButton';
import LinkOrderContent from './LinkOrderContent';
import LinkOrderLoginPrompt from './LinkOrderLoginPrompt';
import { useLinkOrder } from './useLinkOrder';
import { useLinkOrderLogin } from './useLinkOrderLogin';

import { HOME_ROUTES, ROOT_ROUTES, TAB_ROUTES } from '../../constants/routes';

type LinkOrderParamList = { LinkOrderScreen: { contentId: string } };

const RESET_TO_HOME = CommonActions.reset({
  index: 0,
  routes: [
    {
      name: ROOT_ROUTES.APP,
      state: {
        index: 0,
        routes: [{ name: TAB_ROUTES.HOME_STACK, state: { index: 0, routes: [{ name: HOME_ROUTES.HOME }] } }],
      },
    },
  ],
});

// The route has no header, back gesture or tab bar, so the error state needs its own way out.
const LinkOrderError = ({ onTryAgain, onHome }: { onTryAgain: () => void; onHome: () => void }) => {
  const t = useT();
  const { bottom } = useSafeAreaInsets();

  return (
    <View style={styles.error}>
      <ErrorScreen
        onPressTryAgain={onTryAgain}
        label={t('Try again')}
        title={t('Oops! Something went wrong.')}
        subtitle={t('Try again in a few seconds or check your connection.')}
      />
      <View style={[styles.homeButton, { bottom: bottom + 16 }]}>
        <SecondaryButton label={t('Home')} onPress={onHome} outline />
      </View>
    </View>
  );
};

const LinkOrderScreen = () => {
  const navigation = useNavigation();
  const { contentId } = useRoute<RouteProp<LinkOrderParamList, 'LinkOrderScreen'>>().params;
  const order = useLinkOrder();
  const { summary, isOrderError, fetchOrder, linkOrder, resetLink } = order;
  const { loginRef, isAuthenticated, isLoggingIn, handleLogin, showLogin } = useLinkOrderLogin(order.hasOrderSettled);

  useEffect(() => {
    logScreenView('LinkOrderScreen', { content_id: contentId });
    resetLink();
  }, [contentId, resetLink]);

  // Reloads the order after sign-in, since the order details need the user's token.
  useEffect(() => {
    fetchOrder(contentId);
  }, [contentId, isAuthenticated, fetchOrder]);

  const goHome = () => navigation.dispatch(RESET_TO_HOME);

  const handleConfirm = () => {
    if (isAuthenticated) {
      linkOrder(contentId);
    } else {
      showLogin();
    }
  };

  return (
    <>
      {isOrderError ? (
        <LinkOrderError onTryAgain={() => fetchOrder(contentId)} onHome={goHome} />
      ) : (
        <LinkOrderContent
          summary={summary}
          isLinked={order.isLinked}
          isLinking={order.isLinking}
          onConfirm={handleConfirm}
          onNotMine={goHome}
          onDone={goHome}
        />
      )}
      <LinkOrderLoginPrompt ref={loginRef} onSignIn={handleLogin} />
      <LoaderOverlay visible={order.isLoadingOrder || isLoggingIn} />
    </>
  );
};

const styles = StyleSheet.create({
  error: {
    flex: 1,
  },
  homeButton: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
});

export default LinkOrderScreen;
