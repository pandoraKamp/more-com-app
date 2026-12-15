import React, { forwardRef, useRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';

import { useAuthStore } from '@store';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  /** Dismissed without signing in: the event isn't viewable, so the page should be left. */
  onDismiss: () => void;
};

/**
 * Olympiacos sports events: sign in to view (web SitePolicyPrompt, reason NotLoggedIn, view intent —
 * same icon and wording). Closable, but closing it leaves the event, like the web going back to /tickets/.
 */
const OlympiacosLoginPrompt = forwardRef<BottomSheetRef, Props>(({ onDismiss }, ref) => {
  const t = useT();
  const login = useAuthStore((state) => state.login);
  // Tapping "Sign in" also closes the sheet: that close must not count as leaving the event
  const signingIn = useRef(false);

  const handleSignIn = () => {
    signingIn.current = true;
    (ref as React.RefObject<BottomSheetRef>)?.current?.hide();
    login();
  };

  const handleClose = () => {
    if (signingIn.current) {
      signingIn.current = false;
      return;
    }
    onDismiss();
  };

  return (
    <BottomSheet
      ref={ref}
      titleAlign="center"
      image={require('../../../../assets/images/olympiacos_login.png')}
      imageSize={64}
      onClose={handleClose}
    >
      <Text style={styles.title}>{t('Sign in or create an account to view this event.')}</Text>
      <Spacer spacing={24} />
      <PrimaryButton primaryLabel={t('Sign in')} onPress={handleSignIn} />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  title: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
});

export default OlympiacosLoginPrompt;
